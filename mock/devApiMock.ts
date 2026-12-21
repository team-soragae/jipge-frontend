import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

/**
 * M1 프론트 목업(`npm run dev:mock`에서만 켜짐).
 * 서버에 아직 없는 API만 API 명세서 v2.0 형식으로 대신 응답한다.
 * - POST /ai/v1/tools/{tool}/runs, GET /ai/v1/runs/{runId}/events (실행 SSE)
 * - GET /api/v1/results/{resultId} (목업이 만든 결과만. 나머지는 실제 서버로 넘긴다)
 * - /ai/v1/documents… (등기부 업로드·추출값·분석 진행·취소)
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

  if (method === 'POST' && path === '/ai/v1/documents') {
    if (Number(req.headers['content-length'] ?? 0) > MAX_UPLOAD_BYTES) {
      req.resume();
      return sendProblem(res, 413, 'FILE_TOO_LARGE', '10MB 이하 파일만 올릴 수 있습니다.');
    }
    await readBody(req); // 파일 내용은 보지 않는다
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
      server.config.logger.info('  [mock] 탭 실행·결과 조회·등기부 API 목업이 켜졌어요 (M1)');
    },
  };
}
