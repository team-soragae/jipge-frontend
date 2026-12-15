# jipge-frontend

집게(청년 1인 가구 주거 AI Agent)의 React 화면이에요.

## 기술 스택

- Node.js 24 LTS, npm
- React 19.2, Vite 8, TypeScript 6.0
- React Router, Axios + TanStack Query, EventSource(SSE)
- Tailwind CSS 4
- ESLint + Prettier

## 실행

```bash
npm install
npm run dev           # http://localhost:3000
npm run lint          # ESLint
npm run format:check  # Prettier 검사 (고치려면 npm run format)
npm run build         # 타입 검사 + 빌드
```

개발 서버는 Vite 프록시로 `/api`는 `localhost:8080`(Spring), `/ai`는 `localhost:8000`(FastAPI)로 보내요. 그래서 쿠키가 그대로 붙고 CORS 설정이 필요 없어요.

카카오맵 키가 필요하면 `.env.example`을 `.env.local`로 복사해 값을 넣어요. `.env.local`은 커밋하지 않아요.

## 폴더 구조

```
src/
├── api/                 # 공통 HTTP 클라이언트(쿠키·CSRF), TanStack Query 설정, 공통 오류 타입
├── app/                 # App(Provider), 라우터
├── components/
│   ├── layout/          # 공통 레이아웃(헤더·탭), 화면 자리 표시
│   ├── ui/              # 버튼, 입력 같은 공통 UI
│   └── cards/           # 대화 카드(등록된 유형만 렌더링)
├── constants/           # 화면 ID·경로 등 상수
├── features/            # 기능별 API 호출·훅·컴포넌트
│   ├── auth/            # 구글 로그인, 동의, 내 정보
│   ├── chat/            # 대화, 턴, SSE 클라이언트
│   ├── profile/         # 주거 프로필, 핀
│   ├── risk/            # 위험분석
│   ├── policy/          # 지원정책
│   └── region/          # 지역추천
├── hooks/               # 여러 기능이 같이 쓰는 훅
├── pages/               # 화면(S01~S11) 단위 컴포넌트
└── styles/              # Tailwind와 색·글꼴 토큰
```

## 화면과 경로

| ID  | 화면              | 경로                             |
| --- | ----------------- | -------------------------------- |
| S01 | 메인              | `/`                              |
| S02 | 온보딩            | `/onboarding`                    |
| S03 | AI 대화창         | `/chat`, `/chat/:conversationId` |
| S04 | 첫 로그인 동의    | `/consent`                       |
| S06 | 로그인            | `/login`                         |
| S08 | 위험분석          | `/risk`                          |
| S09 | 지원정책          | `/policy`                        |
| S10 | 주거유형·지역추천 | `/region`                        |
| S11 | 마이페이지        | `/me`                            |

S05는 제외됐고, P2 화면(S07 체크리스트, S12 관리자 데이터 갱신)은 채택하면 추가해요. 화면 ID는 요구사항 정의서 v2.0 1-2절을 따라요.
