import { createContext, useContext } from 'react';

/**
 * 채팅 위험분석 카드가 알아야 할 대화 정보. ChatPage가 MessageList를 감싸 넣는다.
 * - conversationId: "분석 진행"에 함께 보내 결과 카드가 그 메시지에 붙게 한다.
 * - onAnalyzed: 분석이 끝나면 대화 메시지를 다시 불러온다(화면설계서 4.5 "완료").
 */
export interface RiskCardContextValue {
  conversationId: string | null;
  onAnalyzed: () => void;
}

export const RiskCardContext = createContext<RiskCardContextValue | null>(null);

export const useRiskCardContext = () => useContext(RiskCardContext);
