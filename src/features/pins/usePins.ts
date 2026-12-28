import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchPins, pinCard, PINS_QUERY_KEY, unpinCard } from './pinsApi';

/**
 * 핀 목록과 고정·해제(REQ-009, REQ-017). 회원일 때만 목록을 읽는다.
 * 고정·해제가 끝나면 목록을 다시 읽어 대화창 오른쪽 영역과 마이페이지가 같은 값을 쓴다.
 */
export function usePins(isMember: boolean) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: PINS_QUERY_KEY, queryFn: fetchPins, enabled: isMember });
  const refresh = () => queryClient.invalidateQueries({ queryKey: PINS_QUERY_KEY });

  const pin = useMutation({ mutationFn: pinCard, onSettled: refresh });
  const unpin = useMutation({ mutationFn: unpinCard, onSettled: refresh });

  const pins = query.data ?? [];
  /** componentId → pinId. 고정 상태와 해제에 쓴다. */
  const pinIdOf = (componentId: string) =>
    pins.find((p) => p.componentId === componentId)?.pinId ?? null;

  return { query, pins, pinIdOf, pin, unpin };
}
