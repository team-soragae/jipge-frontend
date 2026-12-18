# AGENTS.md — jipge-frontend

> 먼저 공통 규칙 `../jipge-docs/agents/common.md`를 읽는다(없으면 https://github.com/team-soragae/jipge-docs 를 옆에 클론). 이 파일은 jipge-frontend에만 해당하는 규칙이다.

jipge-frontend는 React 화면이다. 담당·머지는 용현.

> ⚠️ 이 레포는 아직 초기 세팅 전이다. 아래 내용은 jipge-docs의 개발환경 v2.0·코드 컨벤션 v1.0 기준이며, 초기 세팅(`package.json`, 폴더 구조)이 들어오면 실제 값으로 고친다.

## 1. 기술 스택 (개발환경 v2.0)

- Node.js 24 LTS, npm, React 19.2 + Vite 8, TypeScript
- React Router, Axios + TanStack Query, EventSource(SSE)
- Tailwind CSS + shadcn/ui, Recharts, 카카오맵 API

## 2. 명령어 (예정)

```bash
npm install
npm run dev          # Vite 개발 서버 (포트 3000)
npm run lint         # ESLint
npm run build        # 타입 검사 + 빌드
```

실제 스크립트는 `package.json`을 확인한다. 작업을 마치면 `lint`와 `build` 결과를 보고한다.

## 3. 로컬 연결

- Vite 프록시로 `/api` → `localhost:8080`(Spring), `/ai` → `localhost:8000`(FastAPI)을 같은 주소에서 부른다. 그래서 쿠키가 그대로 붙고 CORS 설정이 필요 없다.
- 로컬 HTTP에서는 쿠키 이름 접두어(`__Host-`, `__Secure-`)를 쓰지 않는다(설정값).
- `.env.local`에는 카카오맵 키만 둔다. API 주소는 같은 도메인이라 넣지 않는다.

## 4. 코드 규칙 (코드 컨벤션 v1.0 요약)

| 대상                | 규칙                    | 예                          |
| ------------------- | ----------------------- | --------------------------- |
| 컴포넌트·파일       | PascalCase              | `PolicyResultCard.tsx`      |
| 함수·변수           | camelCase               | `fetchPolicyResults`        |
| Hook                | `use` 접두사            | `useChatSession`            |
| 상수                | UPPER_SNAKE_CASE        | `MAX_GUEST_QUESTIONS`       |
| 비컴포넌트 파일     | camelCase               | `chatApi.ts`                |
| 이벤트 함수 / props | `handle` / `on` 접두사  | `handleSubmit` / `onSubmit` |
| Boolean             | `is`·`has`·`can` 접두사 | `isLoading`                 |

- 들여쓰기 공백 2칸, Prettier로 포맷한다.
- UI 컴포넌트와 API 호출·상태 관리 로직을 분리한다. 컴포넌트는 로딩·오류·빈 결과 상태를 처리한다.

## 5. 서비스 규칙 (꼭 지킬 것)

- **결과 카드는 서버의 Tool 결과(`result_id`)를 그대로 렌더링한다.** LLM 설명 텍스트를 파싱해 수치나 판정을 만들지 않는다(D-34, NFR-014).
- 등록된 카드 유형만 렌더링하고, 서버에서 온 임의 HTML을 실행하지 않는다.
- SSE 이벤트는 `status`, `token`, `card`, `done`, `error` 5종이다. 재연결 시 같은 이벤트를 중복 반영하지 않고, 연결을 끊을 때 구독을 정리한다.
- 세션 조건의 `state_version`을 활용해 이전 분석 결과가 최신 결과를 덮어쓰지 않게 한다. 조건이 바뀐 뒤 남은 카드에는 "이전 조건 기준"을 표시한다.
- 회원 전용 기능 제한은 화면에서도 하되, 서버 검증을 대신하지 않는다.
- 화면 ID(S01~S12)와 문구는 jipge-docs의 화면설계서·정책정의서(예외 처리 문구)를 따른다.
- 데스크톱 웹을 우선 지원한다(NFR-010).
