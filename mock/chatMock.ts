import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * 채팅 목업(`npm run dev:mock`에서만 켜짐). 유료 LLM 없이 채팅 화면(소라게 반응·카드·자동 스크롤·
 * 스트리밍 커서·후속 질문)을 확인하려고 만든다. 형식은 API 명세서 v2.1·Agent 인터페이스 명세를 따른다.
 *
 * - POST /api/v1/conversations: 새 대화는 모두 목업이 만든다(id가 conv_MOCK으로 시작).
 * - GET /api/v1/conversations/{목업 id}(·/messages): 목업 대화의 상세·기록
 * - POST /ai/v1/conversations/{목업 id}/turns → GET /ai/v1/turns/{turnId}/events (턴 SSE)
 * 목업이 만들지 않은 대화(실제 서버 기록)는 그대로 실제 서버로 넘긴다.
 *
 * 질문에 들어간 말로 카드를 고른다(아래 pickScenario). 데이터는 모두 합성 값이다(common.md 6절).
 */

type Json = Record<string, unknown>;

interface MockMessage {
  id: string;
  seq: number;
  role: 'USER' | 'ASSISTANT';
  content: string;
  status: 'COMPLETE' | 'PARTIAL';
  components: Json[];
}

interface MockConversation {
  id: string;
  title: string | null;
  lastMessageAt: string;
  stateVersion: number;
  messages: MockMessage[];
}

interface Scenario {
  /** 생각하는 동안 보여 줄 SSE status 문구 */
  steps: string[];
  card: Json | null;
  answer: string;
  /** true면 답변 중간에 error 이벤트로 끝난다 */
  fails?: boolean;
}

interface PendingTurn {
  conversationId: string;
  scenario: Scenario;
}

const conversations = new Map<string, MockConversation>();
const turns = new Map<string, PendingTurn>();
let seq = 0;
const nextId = (prefix: string) =>
  `${prefix}_MOCK${Date.now().toString(36)}${(++seq).toString(36)}`;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const TODAY = '2026-12-31';

// ── 카드 합성 데이터(src/components/cards/cardProps.ts 형식). 탭 실행 목업(devApiMock)도 같이 쓴다 ──

const card = (type: string, props: Json, hasResult = true): Json => ({
  componentId: nextId('cmp'),
  type,
  resultId: hasResult ? nextId('res') : null,
  schemaVersion: 1,
  props,
  fallbackText: '결과 카드를 받았어요.',
});

const region = (
  rank: number,
  sigunguName: string,
  dongName: string,
  commuteMinutes: number,
  monthly: [number, number],
  jeonse: number,
) => ({
  rank,
  bjdCode: `11${rank}00000000`,
  sigunguCode: `11${rank}00`,
  sigunguName,
  dongName,
  commuteMinutes,
  marketPrices: [
    {
      rentType: 'MONTHLY',
      depositKrw: monthly[0],
      monthlyRentKrw: monthly[1],
      priceBasis: 'DONG',
      sampleCount: 30 + rank * 7,
      estimateRange: null,
    },
    {
      rentType: 'JEONSE',
      depositKrw: jeonse,
      monthlyRentKrw: null,
      priceBasis: 'DONG',
      sampleCount: 12 + rank * 3,
      estimateRange: null,
    },
  ],
  typeAdvice: { recommendedType: rank === 3 ? 'JEONSE' : 'MONTHLY', reasonCode: 'BUDGET_FIT' },
  strengthFactors: rank === 1 ? ['COMMUTE', 'COST'] : ['CONVENIENCE'],
});

export const REGION_PROPS: Json = {
  regions: [
    region(1, '동대문구', '청량리동', 31, [10000000, 550000], 180000000),
    region(2, '성북구', '정릉동', 38, [10000000, 480000], 160000000),
    region(3, '관악구', '신림동', 35, [5000000, 520000], 150000000),
  ],
  relaxSuggestions: [],
  evaluationDate: TODAY,
  workLocation: { kind: 'STATION', label: '강남역' },
};

export const POLICY_PROPS: Json = {
  policies: [
    {
      policyId: 'SEOUL_YOUTH_RENT',
      policyName: '서울시 청년월세 지원',
      status: 'ELIGIBLE',
      conditions: [
        {
          conditionId: 'AGE',
          result: 'PASS',
          reasonCode: 'AGE_IN_RANGE',
          criterionText: '만 19~39세',
          safeActual: '만 27세',
          source: { title: '서울시 청년월세 지원 공고(합성)', page: 3 },
        },
      ],
      benefit: { monthlyAmountKrw: 200000, maxMonths: 12, totalMaxKrw: 2400000 },
      costComparison: {
        beforeMonthlyKrw: 550000,
        afterMonthlyKrw: 350000,
        monthlySupportKrw: 200000,
      },
      notices: [],
      apply: { url: null, applicationStatus: 'UPCOMING', periodText: '2027년 1월 중' },
    },
    {
      policyId: 'MOLIT_YOUTH_RENT',
      policyName: '국토부 청년월세 지원',
      status: 'NEED_MORE_INFO',
      conditions: [
        ...(
          [
            ['AGE', '만 19~34세', '만 27세'],
            ['SEPARATE_HOUSEHOLD', '부모와 따로 사는 무주택 청년', '따로 거주'],
            ['NO_HOUSE', '무주택자', '무주택'],
            ['DEPOSIT', '임차보증금 5천만 원 이하', '1,000만 원'],
            ['RENT', '월세 70만 원 이하', '55만 원'],
          ] as const
        ).map(([conditionId, criterionText, safeActual]) => ({
          conditionId,
          result: 'PASS',
          reasonCode: `${conditionId}_OK`,
          criterionText,
          safeActual,
          source: { title: '국토부 청년월세 지원 공고(합성)', page: 2 },
        })),
        ...(
          [
            ['YOUTH_ASSETS', '청년가구 재산 1억 2,200만 원 이하'],
            ['LANDLORD_RELATION', '임대인이 부모 등 2촌 이내 혈족이 아님'],
            ['CONTRACT_NAME', '본인 명의 계약'],
            ['YOUTH_INCOME', '청년가구 소득 기준 중위소득 60% 이하'],
            ['PARENT_INCOME', '원가구 소득 기준 중위소득 100% 이하'],
            ['PARENT_ASSETS', '원가구 재산 4억 7천만 원 이하'],
          ] as const
        ).map(([conditionId, criterionText]) => ({
          conditionId,
          result: 'UNKNOWN',
          reasonCode: `MISSING_${conditionId}`,
          criterionText,
          safeActual: null,
          source: { title: '국토부 청년월세 지원 공고(합성)', page: 3 },
        })),
      ],
      benefit: { monthlyAmountKrw: 200000, maxMonths: 12, totalMaxKrw: 2400000 },
      costComparison: null,
      notices: [
        {
          code: 'OTHER_SUPPORT_EXCLUDED',
          severity: 'WARN',
          message: '다른 월세 지원을 받고 있으면 중복으로 받을 수 없어요.',
        },
      ],
      apply: {
        url: 'https://www.bokjiro.go.kr',
        applicationStatus: 'CLOSED',
        periodText: '2026.3.30~5.29 (마감)',
      },
    },
    {
      policyId: 'SH_YOUTH_RENTAL',
      policyName: 'SH 청년 매입임대',
      status: 'INELIGIBLE',
      conditions: [
        {
          conditionId: 'NO_HOUSE',
          result: 'PASS',
          reasonCode: 'NO_HOUSE_OK',
          criterionText: '무주택자',
          safeActual: '무주택',
          source: { title: 'SH 청년 매입임대 공고(합성)', page: 1 },
        },
        {
          conditionId: 'CAR',
          result: 'FAIL',
          reasonCode: 'CAR_VALUE_OVER',
          criterionText: '자동차가액 3,708만 원 이하',
          safeActual: '4,200만 원',
          source: { title: 'SH 청년 매입임대 공고(합성)', page: 4 },
        },
        {
          conditionId: 'YOUTH_INCOME',
          result: 'UNKNOWN',
          reasonCode: 'MISSING_YOUTH_INCOME',
          criterionText: '소득 기준 중위소득 100% 이하',
          safeActual: null,
          source: { title: 'SH 청년 매입임대 공고(합성)', page: 4 },
        },
      ],
      benefit: null,
      costComparison: null,
      notices: [],
      apply: { url: null, applicationStatus: 'OPEN', periodText: '2027.1.10~1.20' },
    },
  ],
  missingFields: [{ path: 'profile.income', label: '월 소득', requiredBy: ['MOLIT_YOUTH_RENT'] }],
  ruleVersion: 'policy-2026.1-mock',
  evaluationDate: TODAY,
};

const NOTICE_PROPS: Json = {
  notices: [
    {
      noticeId: 'NOTICE_MOCK_1',
      policyId: 'SH_YOUTH_RENTAL',
      title: '2027년 1차 청년 매입임대주택 입주자 모집(합성)',
      sigunguCode: '11230',
      applyStartDate: '2027-01-10',
      applyEndDate: '2027-01-20',
      status: 'UPCOMING',
      isPrevious: false,
      nextExpectedText: null,
      url: null,
    },
    {
      noticeId: 'NOTICE_MOCK_2',
      policyId: 'LH_HAPPY_HOUSE',
      title: '2026년 행복주택 입주자 모집(합성)',
      sigunguCode: '11290',
      applyStartDate: '2026-10-01',
      applyEndDate: '2026-10-10',
      status: 'CLOSED',
      isPrevious: true,
      nextExpectedText: '2027년 상반기 예상',
      url: null,
    },
  ],
};

export const HOUSING_COST_PROPS: Json = {
  comparisons: [
    {
      policyId: 'SEOUL_YOUTH_RENT',
      policyName: '서울시 청년월세 지원',
      beforeMonthlyKrw: 550000,
      afterMonthlyKrw: 350000,
      monthlySupportKrw: 200000,
      supportMonths: 12,
    },
  ],
  missingFields: [],
  evaluationDate: TODAY,
};

const WHAT_IF_PROPS: Json = {
  ...POLICY_PROPS,
  assumptions: [{ path: 'conditions.lease.monthlyRentKrw', label: '월세', valueText: '45만 원' }],
};

export const riskProps = (overallLevel: 'SIGNAL' | 'CHECK_NEEDED' | 'NO_SIGNAL'): Json => {
  const findings =
    overallLevel === 'NO_SIGNAL'
      ? []
      : [
          {
            code: overallLevel === 'SIGNAL' ? 'SEIZURE' : 'MORTGAGE_RATIO',
            level: overallLevel,
            reasonCode: overallLevel === 'SIGNAL' ? 'SEIZURE_PRESENT' : 'MORTGAGE_PRESENT',
            evidence: [
              {
                section: overallLevel === 'SIGNAL' ? 'GAPGU' : 'EULGU',
                rankNo: '1',
                registeredAt: '2025-03-02',
                holderMasked: overallLevel === 'SIGNAL' ? '○○구청' : '○○은행',
              },
            ],
            values: null,
            actionKey: null,
          },
        ];
  return {
    overallLevel,
    counts: {
      signal: overallLevel === 'SIGNAL' ? 1 : 0,
      checkNeeded: overallLevel === 'CHECK_NEEDED' ? 1 : 0,
      unknown: 0,
    },
    addressMasked: '서울 마포구 가상로 10, 2**호',
    depositKrw: 150000000,
    issuedDate: '2026-12-28',
    issuedDateWarning: false,
    salePrice: { amountKrw: 420000000, basis: 'MOLIT_TRADE' },
    findings,
    uncheckedItems: [],
    notices: [],
    analyzedAt: '2026-12-31T05:00:00Z',
  };
};

/** 질문에 들어간 말로 상황을 고른다. 위에서부터 먼저 맞는 것 하나. */
function pickScenario(text: string): Scenario {
  const has = (...words: string[]) => words.some((w) => text.includes(w));
  if (has('오류', '에러'))
    return {
      steps: ['질문을 읽고 있어요'],
      card: null,
      answer: '답변을 만들다가 ',
      fails: true,
    };
  if (has('위험 신호', '압류'))
    return {
      steps: ['등기부 분석 결과를 찾고 있어요', '위험 신호를 확인하고 있어요'],
      card: card('RiskReportCard', riskProps('SIGNAL')),
      answer:
        '분석 결과를 카드로 정리했어요. 계약 전에 꼭 확인할 항목이 있어요. 카드의 근거를 보고, 필요하면 전문가와 함께 확인해 주세요.',
    };
  if (has('위험 없', '신호 없', '깨끗'))
    return {
      steps: ['등기부 분석 결과를 찾고 있어요'],
      card: card('RiskReportCard', riskProps('NO_SIGNAL')),
      answer:
        '등기부에서 확인한 범위 안에서는 위험 신호가 보이지 않았어요. 등기부로 알 수 없는 항목도 있으니 카드의 안내를 함께 봐 주세요.',
    };
  if (has('위험', '보고서'))
    return {
      steps: ['등기부 분석 결과를 찾고 있어요'],
      card: card('RiskReportCard', riskProps('CHECK_NEEDED')),
      answer: '확인이 필요한 항목이 있어서 카드로 정리했어요. 항목마다 근거를 같이 적어 뒀어요.',
    };
  if (has('등기부', '서류'))
    return {
      steps: ['등기부 확인 카드를 준비하고 있어요'],
      card: card('RiskReviewCard', {}, false),
      answer:
        '등기부등본 PDF를 올려 주시면 읽은 값을 먼저 보여 드릴게요. 값을 확인한 뒤에 분석해요.',
    };
  if (has('만약', '바뀌면', '낮추면', '올리면', '되면', '이면', '살면'))
    return {
      steps: ['조건을 바꿔서 다시 따져 보고 있어요'],
      card: card('WhatIfResultCard', WHAT_IF_PROPS),
      answer:
        '월세를 45만 원으로 바꿔서 다시 따져 봤어요. 실제 조건 카드는 그대로 두고, 바꾼 조건으로만 계산했어요.',
    };
  if (has('비교', '주거비'))
    return {
      steps: ['지원 전후 주거비를 계산하고 있어요'],
      card: card('HousingCostCompareCard', HOUSING_COST_PROPS),
      answer: '지원을 받기 전과 후의 한 달 주거비를 비교했어요.',
    };
  if (has('자격', '신청 방법', '원문'))
    return {
      steps: ['공고 원문에서 찾고 있어요'],
      card: null,
      answer: [
        '공고 원문에서 찾은 문단이에요. 찾으시는 내용이 아니라면 공고 자료에 없는 내용일 수 있어요.',
        '■ 2027년 1차 청년 매입임대주택 입주자 모집 공고(합성), 20쪽, 신청 자격\n공고일 기준 무주택자이고 만 19세 이상 39세 이하인 사람(합성 문단).\n원문: https://example.com/notices/youth-rental-2027-1.pdf',
        '■ 청년 매입임대 안내(합성), 3쪽\n소득·자산 기준은 공고마다 달라요(합성 문단).\n원문: https://example.com/guides/youth-rental.pdf).',
      ].join('\n\n'),
    };
  if (has('공고', '모집', '임대'))
    return {
      steps: ['공고를 찾고 있어요'],
      card: card('NoticeListCard', NOTICE_PROPS),
      answer: '조건에 맞는 공고를 찾아 왔어요. 지난 공고는 다음 예상 시기를 같이 적어 뒀어요.',
    };
  if (has('정책', '지원', '받을 수'))
    return {
      steps: ['조건에 맞는 정책을 찾고 있어요', '자격 조건을 하나씩 확인하고 있어요'],
      card: card('PolicyResultCard', POLICY_PROPS),
      answer:
        '지원정책 판정 결과를 카드로 정리했어요. 정보가 더 있으면 판정할 수 있는 정책도 있어서, 필요한 정보를 같이 적어 뒀어요.',
    };
  if (has('동네', '지역', '추천', '출퇴근', '역'))
    return {
      steps: ['조건을 정리하고 있어요', '동네별 통근 시간과 시세를 보고 있어요'],
      card: card('RegionRecommendationCard', REGION_PROPS),
      answer:
        '강남역 기준으로 통근이 편하고 예산에 맞는 동네 세 곳을 골랐어요. 동네마다 전세·월세 시세와 추천 거래 유형을 같이 적어 뒀어요.',
    };
  return {
    steps: ['질문을 읽고 있어요'],
    card: null,
    answer:
      '안녕하세요, 집게예요. 이건 목업 답변이에요.\n\n질문에 "동네", "정책", "공고", "비교", "만약", "등기부", "위험", "위험 신호", "위험 없음", "오류"를 넣으면 그에 맞는 카드나 상황을 보여 드려요.',
  };
}

// ── 요청 처리 ──

function sendJson(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status;
  if (body === undefined) return res.end();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<Json> {
  let raw = '';
  for await (const chunk of req) raw += String(chunk);
  try {
    return raw ? (JSON.parse(raw) as Json) : {};
  } catch {
    return {};
  }
}

const isMockId = (id: string) => id.startsWith('conv_MOCK');

async function streamTurn(res: ServerResponse, turnId: string, turn: PendingTurn) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  let eventId = 0;
  const send = (event: string, data: unknown) =>
    res.write(`id: ${turnId}-${++eventId}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  const { scenario } = turn;
  const conversation = conversations.get(turn.conversationId);

  send('status', { phase: 'STARTED', message: '질문을 받았어요' });
  await wait(500);
  for (const step of scenario.steps) {
    send('status', { phase: scenario.card ? 'TOOL_RUNNING' : 'PLANNING', message: step });
    await wait(900);
  }
  send('status', { phase: 'WRITING', message: '답변을 쓰고 있어요' });
  await wait(300);

  // 글자를 2~3자씩 나눠 보낸다(타자 치듯).
  let written = '';
  for (let i = 0; i < scenario.answer.length;) {
    const size = 2 + (i % 2);
    const piece = scenario.answer.slice(i, i + size);
    i += size;
    written += piece;
    send('token', { text: piece });
    await wait(45);
  }
  // 서버처럼 글을 다 보낸 뒤 카드를 보낸다(화면도 글 아래에 그린다)
  if (scenario.card) send('card', scenario.card);

  const assistant: MockMessage = {
    id: nextId('msg'),
    seq: 0,
    role: 'ASSISTANT',
    content: written,
    status: scenario.fails ? 'PARTIAL' : 'COMPLETE',
    components: scenario.card ? [scenario.card] : [],
  };
  if (conversation) {
    assistant.seq = conversation.messages.length + 1;
    conversation.messages.push(assistant);
    conversation.lastMessageAt = new Date().toISOString();
  }

  if (scenario.fails) {
    send('error', {
      code: 'AGENT_FAILED',
      detail: '답변을 만들지 못했어요. 잠시 후 다시 시도해 주세요. (목업 오류)',
      retryable: true,
      partial: true,
    });
  } else {
    send('done', {
      assistantMessageId: assistant.id,
      stateVersion: conversation?.stateVersion ?? 0,
    });
  }
  res.end();
}

/** 채팅 목업이 맡는 요청이면 처리하고 true. 아니면 false(다음 목업·실제 서버로). */
export async function handleChat(
  req: IncomingMessage,
  res: ServerResponse,
  path: string,
  method: string,
): Promise<boolean> {
  if (method === 'POST' && path === '/api/v1/conversations') {
    const conversation: MockConversation = {
      id: nextId('conv'),
      title: null,
      lastMessageAt: new Date().toISOString(),
      stateVersion: 0,
      messages: [],
    };
    conversations.set(conversation.id, conversation);
    sendJson(res, 201, {
      conversationId: conversation.id,
      state: { conditions: {} },
      stateVersion: conversation.stateVersion,
    });
    return true;
  }

  const detail = path.match(/^\/api\/v1\/conversations\/([^/]+)(\/messages)?$/);
  if (method === 'GET' && detail && isMockId(decodeURIComponent(detail[1]))) {
    const conversation = conversations.get(decodeURIComponent(detail[1]));
    if (!conversation) {
      sendJson(res, 404, {
        type: 'about:blank',
        title: 'CONVERSATION_NOT_FOUND',
        status: 404,
        code: 'CONVERSATION_NOT_FOUND',
        detail: '목업 대화가 없어요. 개발 서버를 다시 켜면 목업 대화는 지워져요.',
        retryable: false,
      });
      return true;
    }
    if (detail[2]) {
      sendJson(res, 200, { messages: conversation.messages, hasMore: false });
    } else {
      const { id, title, lastMessageAt, stateVersion } = conversation;
      sendJson(res, 200, { id, title, lastMessageAt, stateVersion, state: { conditions: {} } });
    }
    return true;
  }

  const turnCreate = path.match(/^\/ai\/v1\/conversations\/([^/]+)\/turns$/);
  if (method === 'POST' && turnCreate && isMockId(decodeURIComponent(turnCreate[1]))) {
    const conversationId = decodeURIComponent(turnCreate[1]);
    const conversation = conversations.get(conversationId);
    const body = await readJson(req);
    const input = (body.input ?? {}) as Json;
    const text =
      input.type === 'onboarding' ? '' : typeof input.text === 'string' ? input.text.trim() : '';
    const scenario: Scenario =
      input.type === 'onboarding'
        ? {
            steps: ['조건을 저장하고 있어요'],
            card: null,
            answer: '조건을 기억했어요. 이제 동네 추천이나 지원정책을 물어보세요.',
          }
        : pickScenario(text);
    if (conversation) {
      if (input.type === 'onboarding') conversation.stateVersion += 1;
      conversation.title ??= (text || '새 대화 조건').slice(0, 30);
      conversation.messages.push({
        id: nextId('msg'),
        seq: conversation.messages.length + 1,
        role: 'USER',
        content: text || '새 대화 조건을 보냈어요',
        status: 'COMPLETE',
        components: [],
      });
    }
    const turnId = nextId('turn');
    turns.set(turnId, { conversationId, scenario });
    sendJson(res, 202, { turnId, eventsUrl: `/ai/v1/turns/${turnId}/events` });
    return true;
  }

  const events = path.match(/^\/ai\/v1\/turns\/([^/]+)\/events$/);
  if (method === 'GET' && events) {
    const turnId = decodeURIComponent(events[1]);
    const turn = turns.get(turnId);
    if (!turn) return false;
    // 같은 턴을 다시 구독하면 처음부터 다시 보낸다(이벤트 id가 같아 화면이 중복으로 반영하지 않는다).
    await streamTurn(res, turnId, turn);
    return true;
  }

  return false;
}
