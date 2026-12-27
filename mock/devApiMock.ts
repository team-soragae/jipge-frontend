import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

/**
 * M1 프론트 목업(`npm run dev:mock`에서만 켜짐).
 * 서버에 아직 없는 API만 API 명세서 v2.0 형식으로 대신 응답한다.
 * - POST /ai/v1/tools/{tool}/runs, GET /ai/v1/runs/{runId}/events (실행 SSE)
 * - GET /api/v1/results/{resultId} (목업이 만든 결과만. 나머지는 실제 서버로 넘긴다)
 * - /ai/v1/addresses (위험분석 주소 검색, 합성 주소)
 * - /ai/v1/documents… (등기부 업로드·추출값·분석 진행·취소)
 * - 회원 프로필(#7): GET·PUT /api/v1/me/profile, DELETE …/financial, PATCH·DELETE /api/v1/me,
 *   민감정보 약관(GET /api/v1/terms에 SENSITIVE 추가, 동의·철회). 백엔드 #14·#15·#16 전까지
 * 채팅(대화·턴·턴 SSE)은 건드리지 않고 실제 서버(Vite 프록시)로 간다.
 * 데이터는 모두 합성 값이다(common.md 6절).
 */

const TAB_TOOLS = ['recommend_regions', 'judge_eligibility', 'compare_housing_cost'] as const;
type TabTool = (typeof TAB_TOOLS)[number];
type MockRun =
  { kind: 'tool'; tool: TabTool; input: unknown } | { kind: 'ocr' } | { kind: 'analyze' };

interface MockResult {
  id: string;
  tool: TabTool | 'analyze_risk';
  input: unknown;
  output: Record<string, unknown>;
  isWhatIf: boolean;
  stateVersion: number | null;
  ruleVersion: string | null;
  dataVersion: string | null;
  createdAt: string;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const runs = new Map<string, MockRun>();
const results = new Map<string, MockResult>();
let seq = 0;
const nextId = (prefix: string) =>
  `${prefix}_MOCK${Date.now().toString(36)}${(++seq).toString(36)}`;

const OUTPUTS: Record<TabTool | 'analyze_risk', Record<string, unknown>> = {
  recommend_regions: {
    regions: [
      {
        rank: 1,
        regionName: '동대문구 청량리동',
        commuteMinutes: 31,
        recommendedRentType: 'MONTHLY',
      },
      { rank: 2, regionName: '성북구 정릉동', commuteMinutes: 38, recommendedRentType: 'SIMILAR' },
      { rank: 3, regionName: '관악구 신림동', commuteMinutes: 35, recommendedRentType: 'JEONSE' },
    ],
  },
  judge_eligibility: {
    policies: [
      { policyId: 'MOLIT_YOUTH_RENT', status: 'NEEDS_INFO' },
      { policyId: 'SEOUL_YOUTH_RENT', status: 'ELIGIBLE', monthlyAmountKrw: 200000 },
    ],
  },
  compare_housing_cost: { beforeMonthlyKrw: 600000, afterMonthlyKrw: 400000 },
  analyze_risk: {
    overallLevel: 'CHECK_NEEDED',
    counts: { signal: 0, checkNeeded: 2, unknown: 1 },
    addressMasked: '마포구 월드컵로',
    issuedDate: '2026-12-15',
    issuedDateWarning: false,
  },
};

const RULE_VERSION: Partial<Record<MockResult['tool'], string>> = {
  judge_eligibility: 'policy-2026.1-mock',
  analyze_risk: 'risk-v1-mock',
};

/** OCR·위험분석 설계서 4.1·4.2 형식의 합성 추출값 */
const REGISTRY = {
  status: 'REVIEW',
  fields: [
    { key: 'issuedDate', value: '2026-12-15', source: 'PDF_TEXT', status: 'EXTRACTED' },
    {
      key: 'address',
      value: '서울 마포구 월드컵로 999, 101동 1203호',
      source: 'PDF_TEXT',
      status: 'EXTRACTED',
    },
    { key: 'buildingUse', value: '아파트', source: 'PDF_TEXT', status: 'EXTRACTED' },
    { key: 'exclusiveArea', value: 59.9, source: 'PDF_TEXT', status: 'EXTRACTED' },
    {
      key: 'owners',
      value: [{ rankNo: '2', registeredAt: '2019-05-20', holder: '김*수', holderType: 'PERSON' }],
      source: 'PDF_TEXT',
      status: 'EXTRACTED',
    },
    { key: 'seizures', value: [], source: 'PDF_TEXT', status: 'EXTRACTED' },
    { key: 'trusts', value: [], source: 'PDF_TEXT', status: 'EXTRACTED' },
    {
      key: 'mortgages',
      value: [
        {
          rankNo: '1',
          registeredAt: '2021-03-02',
          holder: '○○은행',
          holderType: 'CORPORATION',
          maxClaimKrw: 240000000,
        },
      ],
      source: 'PDF_TEXT',
      status: 'EXTRACTED',
    },
    { key: 'leaseRegistrations', value: null, source: 'OCR', status: 'EMPTY' },
  ],
  warnings: [],
  missingRequired: [],
  issuedDateWarning: false,
};

/** 회원 프로필 목업 상태(서버를 다시 켜면 처음으로 돌아간다). 값은 합성 값이다. */
const SENSITIVE_TERMS_ID = 4;
const profile = {
  version: 0,
  regionCode: null as string | null,
  regionName: null as string | null,
  depositMax: null as number | null,
  monthlyRentMax: null as number | null,
  maintenanceFeeMax: null as number | null,
  birthYear: null as number | null,
  residenceCode: null as string | null,
  residenceName: null as string | null,
  householdSize: null as number | null,
  income: null as number | null,
  assets: null as number | null,
  ownsHouse: null as boolean | null,
  isHouseholdHead: null as boolean | null,
  maritalStatus: null as string | null,
  carValue: null as number | null,
  sensitiveConsent: false,
};
type ProfileKey = keyof typeof profile;
const PROFILE_INPUT_KEYS: ProfileKey[] = [
  'regionCode',
  'depositMax',
  'monthlyRentMax',
  'maintenanceFeeMax',
  'birthYear',
  'residenceCode',
  'householdSize',
  'income',
  'assets',
  'ownsHouse',
  'isHouseholdHead',
  'maritalStatus',
  'carValue',
];

/** 백엔드 V3 초기 약관(1~3) + 아직 없는 민감정보 약관(4) */
const TERMS = [
  { id: 1, type: 'SERVICE', version: '1.0', required: true, contentUrl: '/terms/service' },
  { id: 2, type: 'PRIVACY', version: '1.0', required: true, contentUrl: '/terms/privacy' },
  { id: 3, type: 'AGE_14', version: '1.0', required: true, contentUrl: null },
  {
    id: SENSITIVE_TERMS_ID,
    type: 'SENSITIVE',
    version: '1.0',
    required: false,
    contentUrl: '/terms/sensitive',
  },
];

async function handleProfile(
  req: IncomingMessage,
  res: ServerResponse,
  path: string,
  method: string,
): Promise<boolean> {
  if (path === '/api/v1/terms' && method === 'GET') return (sendJson(res, 200, TERMS), true);

  if (path === '/api/v1/me/profile') {
    if (method === 'GET') return (sendJson(res, 200, profile), true);
    if (method === 'PUT') {
      const body = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
      if (body.expectedVersion !== profile.version) {
        sendProblem(
          res,
          409,
          'PROFILE_VERSION_CONFLICT',
          '프로필이 방금 바뀌었어요. 다시 불러올게요.',
        );
        return true;
      }
      const touchesMoney = body.income != null || body.assets != null;
      if (touchesMoney && !profile.sensitiveConsent) {
        sendProblem(
          res,
          403,
          'SENSITIVE_CONSENT_REQUIRED',
          '동의해야 소득·자산 정보를 저장할 수 있어요.',
        );
        return true;
      }
      for (const key of PROFILE_INPUT_KEYS) {
        if (key in body) Object.assign(profile, { [key]: body[key] ?? null });
      }
      // regionName·residenceName은 서버가 채운다. 목업은 비워 두고 화면이 코드로 이름을 찾는다.
      profile.version += 1;
      return (sendJson(res, 200, { version: profile.version }), true);
    }
  }

  if (path === '/api/v1/me/profile/financial' && method === 'DELETE') {
    profile.income = null;
    profile.assets = null;
    return (sendJson(res, 204), true);
  }

  // 온보딩 완료 표시·닉네임 수정. 목업이라 GET /api/v1/me(실제 서버)에는 반영되지 않는다.
  if (path === '/api/v1/me' && method === 'PATCH') {
    await readBody(req);
    return (sendJson(res, 200, {}), true);
  }
  // 탈퇴. 목업이라 실제 서버 세션은 남는다(화면 흐름만 확인).
  if (path === '/api/v1/me' && method === 'DELETE') return (sendJson(res, 204), true);

  // 민감정보 동의만 목업이 받는다. 필수 약관 동의는 실제 서버로 넘긴다.
  if (path === '/api/v1/me/consents' && method === 'POST') {
    const raw = await readBody(req);
    const body = JSON.parse(raw || '{}') as { agreements?: { termsId: number; agreed: boolean }[] };
    const agreements = body.agreements ?? [];
    if (agreements.length && agreements.every((a) => a.termsId === SENSITIVE_TERMS_ID)) {
      profile.sensitiveConsent = agreements[0].agreed;
      return (sendJson(res, 200, { memberStatus: 'ACTIVE' }), true);
    }
    // 본문을 이미 읽었으므로 실제 서버로 넘길 수 없다. 목업 모드의 필수 동의는 성공으로 본다.
    return (sendJson(res, 200, { memberStatus: 'ACTIVE' }), true);
  }
  if (path === `/api/v1/me/consents/${SENSITIVE_TERMS_ID}` && method === 'DELETE') {
    profile.sensitiveConsent = false;
    profile.income = null;
    profile.assets = null;
    return (sendJson(res, 204), true);
  }
  return false;
}

function sendJson(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status;
  if (body === undefined) return res.end();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function sendProblem(res: ServerResponse, status: number, code: string, detail: string) {
  sendJson(res, status, {
    type: 'about:blank',
    title: code,
    status,
    code,
    detail,
    retryable: false,
    requestId: nextId('req'),
  });
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of req) chunks.push(chunk as Uint8Array);
  return new TextDecoder().decode(
    chunks.reduce((all, c) => {
      const merged = new Uint8Array(all.length + c.length);
      merged.set(all);
      merged.set(c, all.length);
      return merged;
    }, new Uint8Array()),
  );
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 실행 SSE: status 2번 → done. done 직전에 결과를 만든다. */
async function streamRun(res: ServerResponse, run: MockRun) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  let eventId = 0;
  const send = (event: string, data: unknown) =>
    res.write(`id: ${++eventId}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  const isOcr = run.kind === 'ocr';
  send('status', { phase: 'STARTED', message: isOcr ? '등기부를 읽고 있어요' : '요청을 받았어요' });
  await wait(500);
  send('status', {
    phase: 'TOOL_RUNNING',
    message: isOcr ? '항목을 정리하고 있어요' : '분석하고 있어요',
  });
  await wait(700);

  if (isOcr) {
    // OCR 실행의 done data 형식은 명세에 없다[확인]. 화면은 done을 받으면 추출값을 조회한다.
    send('done', {});
  } else {
    const tool = run.kind === 'tool' ? run.tool : 'analyze_risk';
    const result: MockResult = {
      id: nextId('res'),
      tool,
      input: run.kind === 'tool' ? run.input : { source: 'registry' },
      output: OUTPUTS[tool],
      isWhatIf: false,
      stateVersion: null,
      ruleVersion: RULE_VERSION[tool] ?? null,
      dataVersion: 'mock-2026-12',
      createdAt: new Date().toISOString(),
    };
    results.set(result.id, result);
    send('done', { resultId: result.id });
  }
  res.end();
}

async function handle(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname;
  const method = req.method ?? 'GET';
  let m: RegExpMatchArray | null;

  if (await handleProfile(req, res, path, method)) return;

  if (method === 'POST' && (m = path.match(/^\/ai\/v1\/tools\/([^/]+)\/runs$/))) {
    const tool = m[1] as TabTool;
    if (!TAB_TOOLS.includes(tool)) return sendProblem(res, 404, 'NOT_FOUND', '없는 기능입니다.');
    const body = JSON.parse((await readBody(req)) || '{}') as { input?: unknown };
    const runId = nextId('run');
    runs.set(runId, { kind: 'tool', tool, input: body.input ?? {} });
    return sendJson(res, 202, { runId, eventsUrl: `/ai/v1/runs/${runId}/events` });
  }

  if (method === 'GET' && (m = path.match(/^\/ai\/v1\/runs\/([^/]+)\/events$/))) {
    const run = runs.get(m[1]);
    if (!run) return next();
    return streamRun(res, run);
  }

  if (method === 'GET' && (m = path.match(/^\/api\/v1\/results\/([^/]+)$/))) {
    const result = results.get(m[1]);
    return result ? sendJson(res, 200, result) : next();
  }

  if (method === 'GET' && path === '/ai/v1/addresses') {
    const keyword = (url.searchParams.get('keyword') ?? '').trim();
    if (keyword.length < 2)
      return sendProblem(res, 422, 'VALIDATION_FAILED', '입력 값을 확인해주세요.');
    // 합성 주소다. 실제 주소가 아니다.
    const items = [1, 2, 3].map((n) => ({
      roadAddress: `서울특별시 마포구 가상로 ${n * 10}`,
      jibunAddress: `서울특별시 마포구 가상동 ${100 + n}`,
      buildingName: n === 1 ? '가상빌라' : '',
      zipCode: `0400${n}`,
      admCd: '1144012000',
      mtYn: '0',
      bun: String(100 + n).padStart(4, '0'),
      ji: '0000',
    }));
    return sendJson(res, 200, { items, totalCount: items.length, page: 1 });
  }

  if (method === 'POST' && path === '/ai/v1/documents') {
    if (Number(req.headers['content-length'] ?? 0) > MAX_UPLOAD_BYTES) {
      req.resume();
      return sendProblem(res, 413, 'FILE_TOO_LARGE', '10MB 이하 파일만 올릴 수 있습니다.');
    }
    // 파일 내용은 보지 않는다. 주소 코드 4개가 빠지면 실제 서버처럼 422(jipge-ai #126)
    const body = await readBody(req);
    if (!['admCd', 'mtYn', 'bun', 'ji'].every((k) => body.includes(`name="${k}"`))) {
      return sendProblem(res, 422, 'VALIDATION_FAILED', '입력 값을 확인해주세요.');
    }
    const runId = nextId('run');
    runs.set(runId, { kind: 'ocr' });
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    return sendJson(res, 202, { documentId: nextId('doc'), runId, expiresAt });
  }

  if ((m = path.match(/^\/ai\/v1\/documents\/([^/]+)(\/analyze)?$/))) {
    if (method === 'GET' && !m[2]) {
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      return sendJson(res, 200, { ...REGISTRY, expiresAt });
    }
    if (method === 'POST' && m[2]) {
      await readBody(req);
      const runId = nextId('run');
      runs.set(runId, { kind: 'analyze' });
      return sendJson(res, 202, { runId });
    }
    if (method === 'DELETE' && !m[2]) return sendJson(res, 204);
  }

  next();
}

export function devApiMock(): Plugin {
  return {
    name: 'jipge-dev-api-mock',
    apply: 'serve',
    configureServer(server) {
      // configureServer에서 바로 등록하면 Vite 프록시보다 먼저 돈다.
      server.middlewares.use((req, res, next) => {
        handle(req, res, next).catch((error: unknown) => {
          console.error('[mock]', error);
          sendProblem(res, 500, 'MOCK_FAILED', '목업 처리 중 오류가 났습니다.');
        });
      });
      server.config.logger.info(
        '  [mock] 탭 실행·결과 조회·등기부·회원 프로필 API 목업이 켜졌어요',
      );
    },
  };
}
