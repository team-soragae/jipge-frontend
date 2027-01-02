import type { PolicyCardProps, RegionCardProps } from '@/components/cards/cardProps';

/**
 * 탭 결과 원본(GET /api/v1/results/{id}의 output)을 결과 카드 props로 바꾼다.
 *
 * output은 Tool 결과(ToolResult, snake_case)다. 채팅은 ai가 만든 카드를 받지만, 탭과 결과 다시 보기는
 * 원본만 받으므로 여기서 카드로 바꾼다. 규칙은 jipge-ai app/agent/cards.py(build_region_card,
 * build_policy_card)와 같다. 카드에 넣는 필드는 하나씩 적고(허용 목록), 값은 바꾸지 않는다(NFR-014).
 * 형식이 맞지 않으면 null을 돌려주고, 부르는 쪽이 원본을 그대로 넘긴다(그러면 카드가 안내 문구만 보여 준다).
 */

type Obj = Record<string, unknown>;

const isObject = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const objects = (v: unknown): Obj[] => list(v).filter(isObject);
/** Python dict.get처럼 없으면 null */
const get = (o: Obj, key: string): unknown => (key in o ? o[key] : null);

/** output이 ToolResult({ data: {...} })면 그 둘을, 아니면 null */
function toolResult(output: unknown): { result: Obj; data: Obj } | null {
  if (!isObject(output) || !isObject(output.data)) return null;
  return { result: output, data: output.data };
}

const evaluationDate = (result: Obj): unknown =>
  isObject(result.basis) ? get(result.basis, 'evaluation_date') : null;

// ---------------------------------------------------------------------------
// 지역추천 (docs/tools/housing_recommend_regions.md 7절)

function estimateRange(estimate: unknown) {
  if (!isObject(estimate)) return null; // 동 시세면 null
  return {
    depositP25Krw: get(estimate, 'deposit_p25_krw'),
    depositP75Krw: get(estimate, 'deposit_p75_krw'),
    monthlyRentP25Krw: get(estimate, 'monthly_rent_p25_krw'),
    monthlyRentP75Krw: get(estimate, 'monthly_rent_p75_krw'),
  };
}

function regionProps(region: Obj) {
  const advice = isObject(region.type_advice) ? region.type_advice : {};
  return {
    rank: get(region, 'rank'),
    bjdCode: get(region, 'bjd_code'),
    sigunguCode: get(region, 'sigungu_code'),
    sigunguName: get(region, 'sigungu_name'),
    dongName: get(region, 'dong_name'),
    commuteMinutes: get(region, 'commute_minutes'),
    marketPrices: objects(region.market_prices).map((price) => ({
      rentType: get(price, 'rent_type'),
      depositKrw: get(price, 'deposit_krw'),
      monthlyRentKrw: get(price, 'monthly_rent_krw'),
      priceBasis: get(price, 'price_basis'),
      sampleCount: get(price, 'sample_count'),
      estimateRange: estimateRange(price.estimate_range),
    })),
    // 전환율·금리는 실제로 비교했을 때(MARKET_*, SIMILAR)만 값이 있다(D-27)
    typeAdvice: {
      recommendedType: get(advice, 'recommended_type'),
      reasonCode: get(advice, 'reason_code'),
      conversionRate: get(advice, 'conversion_rate'),
      baseRate: get(advice, 'base_rate'),
      baseMonth: get(advice, 'base_month'),
    },
    strengthFactors: list(region.strength_factors),
  };
}

/** housing_recommend_regions 결과 → RegionRecommendationCard props */
export function regionPropsFromOutput(output: unknown): RegionCardProps | null {
  const parsed = toolResult(output);
  if (!parsed || !Array.isArray(parsed.data.regions)) return null;
  const { result, data } = parsed;
  // 통근 기준 이름표("강남역"). 사용자가 말한 원문이 아니라 찾은 역·동 이름이다
  const location = isObject(data.work_location)
    ? { kind: get(data.work_location, 'kind'), label: get(data.work_location, 'label') }
    : null;
  const props = {
    regions: objects(data.regions).map(regionProps),
    relaxSuggestions: objects(data.relax_suggestions).map((s) => ({
      path: get(s, 'path'),
      value: get(s, 'value'),
      regionCount: get(s, 'region_count'),
    })),
    workLocation: location,
    evaluationDate: evaluationDate(result),
  };
  return props as unknown as RegionCardProps;
}

// ---------------------------------------------------------------------------
// 지원정책 판정 (docs/tools/policy_judge_eligibility.md 7절)

/** 더 물어볼 조건의 한국어 이름. jipge-ai cards.py FIELD_LABELS와 같게 유지한다. */
export const POLICY_FIELD_LABELS: Record<string, string> = {
  'conditions.person.birthDate': '생년월일',
  'conditions.person.livesWithParents': '부모님과 함께 사는지',
  'conditions.person.maritalStatus': '혼인 상태',
  'conditions.person.hasChildren': '자녀가 있는지',
  'conditions.person.spouseBirthDate': '배우자 생년월일',
  'conditions.person.militaryServiceMonths': '군 복무 기간',
  'conditions.household.size': '가구원 수(부모 제외)',
  'conditions.income.householdMonthlyKrw': '월 소득(세전)',
  'conditions.income.healthInsuranceDependent': '건강보험 피부양자인지',
  'conditions.income.insuredHouseholdSize': '건강보험 기준 가구원 수',
  'conditions.income.insuredHouseholdMonthlyKrw': '건강보험 기준 월 소득',
  'conditions.asset.generalKrw': '재산(보증금 포함, 자동차 제외)',
  'conditions.asset.carValueKrw': '자동차 가액',
  'conditions.asset.depositLoanKrw': '보증금 대출 잔액',
  'conditions.asset.ownsHome': '주택을 가지고 있는지',
  'conditions.asset.ownsResidentialOfficetel': '주거용 오피스텔을 가지고 있는지',
  'conditions.lease.sigunguCode': '지금 사는 구',
  'conditions.lease.tenureType': '지금 집이 전세인지 월세인지',
  'conditions.lease.isPublicRental': '공공임대에 사는지',
  'conditions.lease.depositKrw': '지금 집 보증금',
  'conditions.lease.monthlyRentKrw': '지금 집 월세(관리비 제외)',
  'conditions.lease.maintenanceFeeKrw': '지금 집 관리비',
  'conditions.lease.coTenantCount': '공동임차인 수',
  'conditions.lease.landlordRelation': '집주인과의 관계',
  'conditions.lease.contractHolder': '계약서의 임차인',
  'conditions.benefit.basicLivelihoodRecipient': '기초생활수급자인지',
  'conditions.benefit.housingBenefitRentKrw': '주거급여 월세 지원액',
  'conditions.benefit.seoulHousingVoucherKrw': '서울형 주택바우처 금액',
  'conditions.benefit.currentPrograms': '지금 받는 월세 지원',
  'conditions.benefit.pastPrograms': '예전에 받은 월세 지원',
  'conditions.originHousehold.size': '부모 포함 가구원 수',
  'conditions.originHousehold.monthlyIncomeKrw': '부모 포함 가구 월소득',
  'conditions.originHousehold.totalAssetsKrw': '부모 포함 가구 재산',
};

/** 같은 조건은 한 번만 묻는다. Tool은 정책마다 이유가 다르면 같은 경로를 두 번 준다. */
function mergeMissingFields(missing: Obj[]): { path: string; requiredBy: string[] }[] {
  const merged = new Map<string, string[]>();
  for (const field of missing) {
    if (typeof field.path !== 'string') continue;
    const owners = merged.get(field.path) ?? [];
    for (const policyId of list(field.required_by)) {
      if (typeof policyId === 'string' && !owners.includes(policyId)) owners.push(policyId);
    }
    merged.set(field.path, owners);
  }
  return [...merged].map(([path, requiredBy]) => ({ path, requiredBy }));
}

/** 정책 하나. 소득·재산 원값과 required_paths는 넣지 않는다. */
function policyProps(policy: Obj, costComparisons: Obj[]) {
  const benefit = isObject(policy.benefit) ? policy.benefit : null;
  // 주거비 비교는 정책마다 하나. 같은 policy_id를 찾고 없으면 null
  const comparison = costComparisons.find((c) => c.policy_id === policy.policy_id) ?? null;
  const apply = isObject(policy.apply) ? policy.apply : {};
  return {
    policyId: get(policy, 'policy_id'),
    policyName: get(policy, 'policy_name'),
    status: get(policy, 'eligibility_status'),
    conditions: objects(policy.conditions).map((condition) => {
      const source = isObject(condition.source) ? condition.source : {};
      return {
        conditionId: get(condition, 'condition_id'),
        result: get(condition, 'result'),
        reasonCode: get(condition, 'reason_code'),
        criterionText: get(condition, 'criterion_text'),
        safeActual: get(condition, 'safe_actual'),
        source: { title: get(source, 'title'), page: get(source, 'page') },
      };
    }),
    benefit: benefit && {
      monthlyAmountKrw: get(benefit, 'monthly_amount_krw'),
      maxMonths: get(benefit, 'max_months'),
      totalMaxKrw: get(benefit, 'total_max_krw'),
    },
    costComparison: comparison && {
      beforeMonthlyKrw: get(comparison, 'before_monthly_krw'),
      afterMonthlyKrw: get(comparison, 'after_monthly_krw'),
      monthlySupportKrw: get(comparison, 'monthly_support_krw'),
    },
    notices: objects(policy.notices).map((notice) => ({
      code: get(notice, 'code'),
      severity: get(notice, 'severity'),
      message: get(notice, 'safe_message'),
    })),
    apply: {
      url: get(apply, 'apply_url'),
      applicationStatus: get(apply, 'application_status'),
      periodText: get(apply, 'period_text'),
    },
  };
}

/** policy_judge_eligibility 결과 → PolicyResultCard props */
export function policyPropsFromOutput(output: unknown): PolicyCardProps | null {
  const parsed = toolResult(output);
  if (!parsed || !Array.isArray(parsed.data.policies)) return null;
  const { result, data } = parsed;
  const costComparisons = objects(data.cost_comparisons);
  const props = {
    policies: objects(data.policies).map((policy) => policyProps(policy, costComparisons)),
    missingFields: mergeMissingFields(objects(result.missing_fields)).map((field) => ({
      path: field.path,
      label: POLICY_FIELD_LABELS[field.path] ?? field.path,
      requiredBy: field.requiredBy,
    })),
    ruleVersion: get(result, 'rule_version'),
    evaluationDate: evaluationDate(result),
  };
  return props as unknown as PolicyCardProps;
}
