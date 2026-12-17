# check=skip=SecretsUsedInArgOrEnv
# 위 줄: 카카오맵 JavaScript 키는 원래 브라우저에 공개되는 값(도메인 제한으로 보호)이라 경고를 끈다.

# 배포용 React 이미지. 빌드한 정적 파일을 Nginx로 보여준다.
# 경로 분기(/api, /ai)는 jipge-infra의 Nginx가 맡고, 이 이미지는 화면 파일만 제공한다.

# 1단계: 빌드
FROM node:24-alpine AS build
WORKDIR /app

# 의존성 목록만 먼저 복사해, 소스만 바뀌면 npm ci 단계를 캐시로 건너뛴다
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Vite는 빌드할 때 VITE_ 변수를 코드에 넣으므로 빌드 값으로 받는다(빌드 단계에만 있고 실행 이미지에는 없음)
ARG VITE_KAKAO_MAP_KEY=""
RUN npm run build

# 2단계: 실행
FROM nginx:1.30-alpine
ENV TZ=Asia/Seoul
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
