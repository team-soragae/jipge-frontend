import { Component, type ErrorInfo, type ReactNode } from 'react';

interface CardErrorBoundaryProps {
  /** 카드를 그리다 오류가 나면 대신 보여 줄 내용 */
  fallback: ReactNode;
  children: ReactNode;
}

interface CardErrorBoundaryState {
  hasError: boolean;
}

/**
 * 카드 한 장을 감싸서, props 형식이 예상과 달라 카드가 오류를 내도 그 카드 자리만 대신 문구로 바꾼다.
 * 없으면 카드 하나의 오류로 화면 전체가 오류 화면으로 바뀐다. 오류 종류는 개발 도구 콘솔에만 남긴다
 * (카드 값은 남기지 않는다).
 */
export class CardErrorBoundary extends Component<CardErrorBoundaryProps, CardErrorBoundaryState> {
  state: CardErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): CardErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[card] 카드를 그리지 못했어요', error.name, info.componentStack);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
