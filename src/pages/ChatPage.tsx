import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams } from 'react-router';
import type {
  ChatMessage,
  ConversationSummary,
  RetryPlan,
  StartConditions,
  TurnInput,
} from '@/features/chat/types';
import { SSE_DISCONNECTED } from '@/hooks/useEventStream';
import {
  EMPTY_PREFILL,
  describeConditions,
  prefillFromState,
  type StartPrefill,
} from '@/features/chat/conditions';
import type { TurnEventHandlers } from '@/features/chat/sseEvents';
import { errorMessage, toProblem } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { ICON_BUTTON_CLASS, Icon } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery';
import { useMe } from '@/features/auth/useMe';
import { IS_TEST_MODE } from '@/features/testMode/testMode';
import { TEST_GUIDE_SPACE, TestCrabGuide } from '@/features/testMode/TestCrabGuide';
import { CardPanel } from '@/features/chat/CardPanel';
import {
  createConversation,
  createTurn,
  fetchConversation,
  fetchMessages,
  type MessageItem,
} from '@/features/chat/chatApi';
import { ConversationList } from '@/features/chat/ConversationList';
import { MessageList } from '@/features/chat/MessageList';
import { FollowUpChips } from '@/features/chat/FollowUpChips';
import { followUpsFor } from '@/features/chat/followUps';
import { StartPanel } from '@/features/chat/StartPanel';
import {
  CONVERSATIONS_KEY,
  useConversations,
  useDeleteConversation,
} from '@/features/chat/useConversations';
import { useTurnEvents } from '@/features/chat/useTurnEvents';
import { ROUTES } from '@/constants/screens';
import { RiskCardContext } from '@/features/risk/riskCardContext';
import { Crab, type CrabHandle } from '@/features/crab/Crab';
import type { CrabMood } from '@/features/crab/crabEngine';
import { cardReaction, crabReaction, type CrabReaction } from '@/features/crab/crabReactions';

let localId = 0;
const nextId = (prefix: string) => `${prefix}_local_${++localId}`;

const toChatMessages = (items: MessageItem[]): ChatMessage[] =>
  items.map(({ id, role, content, status, components }) => ({
    id,
    role,
    content,
    status,
    components,
  }));

/** 첫 화면 예시 질문으로 들어오면 그 질문을 입력칸에 채운다(보내지는 않는다). */
const readAsk = (state: unknown): string =>
  typeof state === 'object' && state !== null && 'ask' in state && typeof state.ask === 'string'
    ? state.ask
    : '';

/** 맨 아래에서 이만큼(px) 안쪽이면 "맨 아래에 있다"고 본다. */
const BOTTOM_SLACK_PX = 80;
/** 입력창이 늘어나는 최대 높이(약 6줄). 넘으면 입력창 안에서 스크롤한다. */
const INPUT_MAX_HEIGHT_PX = 152;

const chatPath = (conversationId: string) => `${ROUTES.chat}/${encodeURIComponent(conversationId)}`;

/**
 * S03 AI 대화창: 왼쪽 대화 목록, 가운데 대화, 오른쪽 카드·핀 영역(요구사항 1-2절, 화면설계서 4.4).
 * M1 연결: 첫 질문 때 POST /api/v1/conversations → POST /ai/v1/conversations/{id}/turns(202)
 * → useTurnEvents(eventsUrl)로 status·token·card·done·error를 답변 말풍선에 반영한다.
 * 대화가 만들어지면 주소를 /chat/{id}로 바꾸고, 그 주소로 직접 들어오거나 새로고침하면
 * GET /api/v1/conversations/{id}/messages로 기록을 다시 불러온다(회원만).
 * 새 대화 시작 화면: 회원은 대화를 먼저 만들어 state.conditions로 카드를 채우고, 카드 제출은 onboarding 턴으로 보낸다(#9).
 * 왼쪽 대화 목록: 회원만 GET /api/v1/conversations(최신순)로 보여 주고, 고르면 /chat/{id}로 열고, 삭제는 확인 후 DELETE(#8).
 * 기록에서 연 대화는 GET /api/v1/conversations/{id}로 조건 버전(stateVersion)과 제목을 함께 받는다.
 * 핀은 다음 단계(frontend #12)에서 붙인다.
 * 배치(디자인 시안 v10): 1280px 이상은 목록·대화·카드 세 칸, 1024px 이상은 대화·카드 두 칸(목록은 서랍),
 * 그보다 좁으면 대화 한 칸에 목록은 왼쪽 서랍, 카드는 아래 시트로 연다.
 * 자동 스크롤: 맨 아래를 보고 있으면 보내기·답변·카드가 올 때 따라 내려간다. 위로 올려 읽는 중이면 두고
 * "맨 아래로" 버튼만 띄운다. 보내거나 지난 대화를 열면 맨 아래로 간다.
 */
export function ChatPage() {
  const { conversationId: routeId = null } = useParams();
  const navigate = useNavigate();
  const { isMember, isLoading: isMeLoading } = useMe();
  const queryClient = useQueryClient();
  const conversationList = useConversations(isMember);
  const deleteMutation = useDeleteConversation();
  /** 기록에서 연 대화의 제목(서버가 첫 질문으로 만든다). 없으면 첫 메시지로 대신한다. */
  const [title, setTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const location = useLocation();
  const [draft, setDraft] = useState(() => readAsk(location.state));
  const isXl = useMediaQuery(MEDIA.xl);
  const isLg = useMediaQuery(MEDIA.lg);
  const isMd = useMediaQuery(MEDIA.md);
  /** 좁은 화면에서 연 서랍(대화 목록)·시트(카드) */
  const [openPanel, setOpenPanel] = useState<'list' | 'cards' | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [eventsUrl, setEventsUrl] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  /** 조건 버전. onboarding 턴의 expectedStateVersion으로 보내고, done을 받으면 갱신한다. */
  const [stateVersion, setStateVersion] = useState<number | null>(null);
  /** 새 대화 시작 카드의 처음 값(회원 프리필). null이면 아직 준비 중이다. */
  const [prefill, setPrefill] = useState<StartPrefill | null>(EMPTY_PREFILL);
  const isBusy = pendingId !== null || isHistoryLoading;

  /**
   * 소라게 반응: 입력창을 누르면 듣고, 글을 쓰면 끄덕이고, 보내면 생각하고(status),
   * 답이 오면 말하고(token), 끝나면(done) 마지막 카드에 맞춰 소품을 들거나 경고한다. 오류면 머리를 긁는다.
   */
  const crabRef = useRef<CrabHandle>(null);
  const [crabMood, setCrabMood] = useState<CrabMood>('idle');
  const [crabReact, setCrabReact] = useState<CrabReaction | null>(null);
  const lastCardReactionRef = useRef<CrabReaction | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  /** 대화 위에 떠 있는 입력 영역. 높이만큼 대화 아래 여백을 두고, 그 위로 "맨 아래로" 버튼을 띄운다. */
  const formRef = useRef<HTMLFormElement>(null);
  const [inputAreaHeight, setInputAreaHeight] = useState(88);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** 맨 아래를 보고 있는지. 스크롤할 때마다 갱신하고, 내용이 늘어날 때 따라 내려갈지 정한다. */
  const isAtBottomRef = useRef(true);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const hasMessagesRef = useRef(false);
  hasMessagesRef.current = messages.length > 0;

  /**
   * 지금 화면에 띄운 대화 id. 주소의 id와 다를 때만 기록을 불러온다.
   * 첫 질문으로 대화를 만들면 주소를 바꾸기 전에 이 값을 먼저 맞춰서, 받고 있는 답변을 기록 조회가 덮어쓰지 않게 한다.
   */
  const shownIdRef = useRef<string | null>(null);
  /** 기록 조회 순번. 응답이 오기 전에 화면이 바뀌면 늦게 온 응답을 버린다. */
  const loadSeqRef = useRef(0);
  /** 지금 진행 중인 턴의 입력. SSE error가 오면 "다시 시도" 방법을 만들 때 쓴다. */
  const turnRef = useRef<{ buildInput: (version: number) => TurnInput } | null>(null);

  /** 지금 답변을 받는 AI 말풍선 하나만 고친다. */
  const updatePending = (id: string | null, update: (m: ChatMessage) => ChatMessage) => {
    if (!id) return;
    setMessages((prev) => prev.map((m) => (m.id === id ? update(m) : m)));
  };

  /** componentId 카드를 이전 조건 기준(SUPERSEDED)으로 바꾼다. 어느 말풍선에 있든 찾는다. */
  const markSuperseded = (componentId: string) =>
    setMessages((prev) =>
      prev.map((m) =>
        m.components.some((c) => c.componentId === componentId)
          ? {
              ...m,
              components: m.components.map((c) =>
                c.componentId === componentId ? { ...c, status: 'SUPERSEDED' } : c,
              ),
            }
          : m,
      ),
    );

  const finishTurn = () => {
    setPendingId(null);
    setEventsUrl(null);
  };

  const handlers: TurnEventHandlers = {
    onStatus: (data) => {
      setCrabMood('think');
      updatePending(pendingId, (m) => ({ ...m, progressText: data.message }));
    },
    onToken: (data) => {
      setCrabMood('talk');
      crabRef.current?.pulse();
      updatePending(pendingId, (m) => ({ ...m, content: m.content + data.text, progressText: '' }));
    },
    onCard: (card) => {
      lastCardReactionRef.current = cardReaction(card);
      updatePending(pendingId, (m) =>
        m.components.some((c) => c.componentId === card.componentId)
          ? m
          : { ...m, components: [...m.components, card] },
      );
      // 새 카드가 이전 카드들을 대신하면(supersedes: 카드 ID 목록) 그 카드에 "이전 조건 기준"을 붙인다
      // (REQ-023, D-35, Agent 인터페이스 명세 6.1). 대화를 다시 열면 서버가 저장한 status(SUPERSEDED)로 같은 표시가 나온다.
      card.supersedes?.forEach(markSuperseded);
    },
    onDone: (data) => {
      setCrabMood('idle');
      setCrabReact(lastCardReactionRef.current);
      lastCardReactionRef.current = null;
      updatePending(pendingId, (m) => ({ ...m, progressText: '', status: 'COMPLETE' }));
      setStateVersion(data.stateVersion);
      finishTurn();
      // 새 대화의 제목·순서가 바뀌었을 수 있다.
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    },
    onError: (data) => {
      setCrabMood('idle');
      setCrabReact(crabReaction({ mood: 'error', ms: 2800, say: '어라? 다시 해 볼래?' }));
      lastCardReactionRef.current = null;
      const turn = turnRef.current;
      let retry: RetryPlan | undefined;
      if (data.retryable && turn) {
        // 연결만 끊겼으면 같은 스트림을 다시 구독하고, 서버가 턴을 실패로 끝냈으면 새 턴으로 보낸다.
        retry =
          data.code === SSE_DISCONNECTED.code && eventsUrl
            ? { kind: 'resubscribe', eventsUrl }
            : { kind: 'send', clientMessageId: crypto.randomUUID(), buildInput: turn.buildInput };
      }
      updatePending(pendingId, (m) => ({
        ...m,
        progressText: '',
        status: 'PARTIAL',
        errorText: data.detail,
        retry,
      }));
      finishTurn();
    },
  };

  useTurnEvents(eventsUrl, handlers);

  const scrollToBottom = (behavior: ScrollBehavior = 'auto') => {
    const box = scrollRef.current;
    if (!box) return;
    isAtBottomRef.current = true;
    setIsAtBottom(true);
    box.scrollTo({ top: box.scrollHeight, behavior });
  };

  const handleScroll = () => {
    const box = scrollRef.current;
    if (!box) return;
    const isNear = box.scrollHeight - box.scrollTop - box.clientHeight <= BOTTOM_SLACK_PX;
    isAtBottomRef.current = isNear;
    setIsAtBottom(isNear);
  };

  // 글자·카드·칩이 붙어 내용 높이가 바뀌면, 맨 아래를 보고 있을 때만 따라 내려간다.
  useEffect(() => {
    const box = scrollRef.current;
    const body = scrollBodyRef.current;
    if (!box || !body) return;
    const observer = new ResizeObserver(() => {
      // 새 대화 시작 화면(메시지 없음)은 위에서부터 읽게 둔다.
      if (isAtBottomRef.current && hasMessagesRef.current) box.scrollTop = box.scrollHeight;
    });
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  // 입력 영역 높이(줄 수·비회원 안내·화면 폭에 따라 바뀐다)를 잰다.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const observer = new ResizeObserver(() => setInputAreaHeight(form.offsetHeight));
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  // 입력창 높이를 글 줄 수에 맞춘다(최대 약 6줄). 예시 질문으로 채워 들어온 글도 맞춘다.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, INPUT_MAX_HEIGHT_PX)}px`;
  }, [draft]);

  /** 빈 새 대화로 되돌린다. 진행 중이던 기록 조회 응답은 버린다. */
  const resetChat = () => {
    loadSeqRef.current += 1;
    shownIdRef.current = null;
    setMessages([]);
    setConversationId(null);
    setTitle(null);
    setStateVersion(null);
    setPrefill(EMPTY_PREFILL);
    finishTurn();
    setIsHistoryLoading(false);
  };

  /**
   * 회원 프리필: 새 대화 시작 화면에서 대화를 먼저 만들고 응답의 state.conditions로 카드를 채운다
   * (화면설계서 4.4.2, 상태 설계서 2절). 주소는 첫 턴을 보낼 때 바꾼다.
   * 비회원은 프로필이 없어 빈 카드로 두고, 대화는 첫 턴 때 만든다.
   */
  useEffect(() => {
    if (routeId !== null || conversationId !== null || isMeLoading || !isMember) return;
    const seq = ++loadSeqRef.current;
    setPrefill(null);
    createConversation()
      .then((created) => {
        if (seq !== loadSeqRef.current) return;
        setConversationId(created.conversationId);
        setStateVersion(created.stateVersion);
        setPrefill(prefillFromState(created.state));
      })
      .catch(() => {
        // 빈 카드로 둔다. 제출할 때 대화를 다시 만든다.
        if (seq === loadSeqRef.current) setPrefill(EMPTY_PREFILL);
      });
  }, [routeId, conversationId, isMeLoading, isMember]);

  // 주소의 대화 id가 화면과 다를 때(직접 진입·새로고침·다른 대화 주소로 이동)만 기록을 불러온다.
  useEffect(() => {
    if (routeId === shownIdRef.current) return;
    if (routeId === null) {
      // 헤더의 대화 메뉴 등으로 /chat에 다시 들어왔다.
      resetChat();
      return;
    }
    if (isMeLoading) return;
    // 비회원은 기록 조회를 하지 않는다(대화 기록은 회원 전용).
    if (!isMember) return;

    const seq = ++loadSeqRef.current;
    shownIdRef.current = routeId;
    setMessages([]);
    setConversationId(routeId);
    setTitle(null);
    setStateVersion(null);
    setHistoryError(null);
    setIsHistoryLoading(true);

    // 기록과 함께 상세를 읽어 조건 버전을 맞춘다. 그래야 이어서 보낸 카드 제출(onboarding)이 409로 막히지 않는다.
    Promise.all([fetchMessages(routeId), fetchConversation(routeId)])
      .then(([res, detail]) => {
        if (seq !== loadSeqRef.current) return;
        setTitle(detail.title);
        setStateVersion(detail.stateVersion);
        setMessages(toChatMessages(res.messages));
        // 지난 대화는 마지막 메시지부터 보여 준다.
        isAtBottomRef.current = true;
        setIsAtBottom(true);
      })
      .catch((error: unknown) => {
        if (seq !== loadSeqRef.current) return;
        setHistoryError(errorMessage(error));
        const status = toProblem(error)?.status;
        if (status === 403 || status === 404) {
          // 없거나 볼 수 없는 대화면 새 대화 화면으로 보낸다. 오류 문구는 남긴다.
          shownIdRef.current = null;
          setConversationId(null);
          void navigate(ROUTES.chat, { replace: true });
        }
      })
      .finally(() => {
        if (seq === loadSeqRef.current) setIsHistoryLoading(false);
      });
    // resetChat·navigate는 렌더마다 새로 만들어지지만 기록 조회 조건과 무관하다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, isMeLoading, isMember]);

  /**
   * 턴 하나를 보낸다. 내 말풍선(userText)과 빈 AI 말풍선을 먼저 그린 뒤 접수한다.
   * buildInput은 대화를 만든 뒤 부른다(onboarding은 그 대화의 stateVersion이 필요하다).
   */
  const sendTurn = (userText: string, buildInput: (version: number) => TurnInput) => {
    if (isBusy) return;

    const assistantId = nextId('msg');
    setMessages((prev) => [
      ...prev,
      { id: nextId('msg'), role: 'USER', content: userText, status: 'COMPLETE', components: [] },
      {
        id: assistantId,
        role: 'ASSISTANT',
        content: '',
        status: 'COMPLETE',
        components: [],
        progressText: '질문을 보내고 있어요.',
      },
    ]);
    setDraft('');
    setHistoryError(null);
    // 내가 보낸 말풍선이 보이게 맨 아래로 간다. 이후 답변은 ResizeObserver가 따라간다.
    requestAnimationFrame(() => scrollToBottom('smooth'));
    void acceptTurn(assistantId, crypto.randomUUID(), buildInput);
  };

  /** AI 말풍선 assistantId에 대해 턴을 접수하고 SSE 구독을 시작한다. 대화가 없으면 먼저 만든다. */
  const acceptTurn = async (
    assistantId: string,
    clientMessageId: string,
    buildInput: (version: number) => TurnInput,
  ) => {
    setPendingId(assistantId);
    turnRef.current = { buildInput };
    setCrabMood('think');
    lastCardReactionRef.current = null;

    try {
      let id = conversationId;
      // 대화를 처음 만들었거나 프리필로 미리 만든 대화면 0. 기록에서 연 대화는 상세 조회의 값이다.
      let version = stateVersion ?? 0;
      if (!id) {
        // 프리필용으로 만들던 대화 응답이 늦게 오면 버린다(이 턴의 대화가 따로 생긴다).
        loadSeqRef.current += 1;
        const created = await createConversation();
        id = created.conversationId;
        version = created.stateVersion;
        setConversationId(id);
        setStateVersion(version);
      }
      if (routeId !== id) {
        // 주소를 바꾸기 전에 화면 id를 먼저 맞춘다. 그래야 기록 조회가 다시 돌지 않는다.
        shownIdRef.current = id;
        // 새로고침해도 같은 대화가 열리게 주소에 남긴다. 뒤로가기 기록은 쌓지 않는다.
        void navigate(chatPath(id), { replace: true });
      }
      const turn = await createTurn(id, clientMessageId, buildInput(version));
      setEventsUrl(turn.eventsUrl);
    } catch (error) {
      // 응답이 없으면(네트워크) 다시 시도할 수 있다. 같은 clientMessageId로 보내면 턴이 두 번 생기지 않는다.
      const problem = toProblem(error);
      const isRetryable = problem ? problem.retryable : true;
      updatePending(assistantId, (m) => ({
        ...m,
        progressText: '',
        status: 'PARTIAL',
        errorText: errorMessage(error),
        retry: isRetryable ? { kind: 'send', clientMessageId, buildInput } : undefined,
      }));
      setPendingId(null);
    }
  };

  /** "다시 시도": 실패한 AI 말풍선을 비우고(받은 카드는 둔다) 같은 자리에서 다시 받는다. */
  const handleRetry = (message: ChatMessage) => {
    const { retry } = message;
    if (!retry || isBusy) return;
    updatePending(message.id, (m) => ({
      ...m,
      content: '',
      status: 'COMPLETE',
      errorText: undefined,
      retry: undefined,
      progressText: '다시 시도하고 있어요.',
    }));
    if (retry.kind === 'resubscribe') {
      setPendingId(message.id);
      setEventsUrl(retry.eventsUrl);
    } else {
      void acceptTurn(message.id, retry.clientMessageId, retry.buildInput);
    }
  };

  const handleAsk = (question: string) => {
    const text = question.trim();
    if (!text) return;
    sendTurn(text, () => ({ type: 'message', text }));
  };

  /** 새 대화 시작 카드 제출(Agent 인터페이스 명세 3.2·6.3). */
  const handleStart = (conditions: StartConditions) => {
    sendTurn(describeConditions(conditions), (expectedStateVersion) => ({
      type: 'onboarding',
      conditions,
      expectedStateVersion,
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleAsk(draft);
  };

  /** Enter는 보내기, Shift+Enter는 줄바꿈. 한글 조합 중 Enter는 글자 확정이라 보내지 않는다. */
  const handleInputKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    handleAsk(draft);
  };

  /**
   * 채팅 위험분석 카드의 분석이 끝나면 대화 메시지를 다시 불러와 결과 카드를 그린다(화면설계서 4.5).
   * 결과 카드는 입력 카드가 딸린 AI 메시지에 붙는다. 실패하면 화면을 그대로 둔다(결과는 S08 이력에 남는다).
   */
  const riskCard = {
    conversationId,
    onAnalyzed: () => {
      if (!conversationId) return;
      const seq = loadSeqRef.current;
      fetchMessages(conversationId)
        .then((res) => {
          if (seq === loadSeqRef.current) setMessages(toChatMessages(res.messages));
        })
        .catch(() => undefined);
    },
  };

  const handleNewChat = () => {
    if (isBusy) return;
    setOpenPanel(null);
    resetChat();
    setHistoryError(null);
    if (routeId !== null) void navigate(ROUTES.chat);
  };

  /** 목록에서 대화를 고르면 그 주소로 간다. 기록은 주소가 바뀌면 불러온다. */
  const handleSelect = (id: string) => {
    if (isBusy || id === conversationId) return;
    setOpenPanel(null);
    void navigate(chatPath(id));
  };

  /** 확인 후 삭제한다. 지금 보고 있는 대화를 지우면 새 대화 화면으로 간다(화면설계서 4.4.1). */
  const handleDelete = (target: ConversationSummary) => {
    if (isBusy || deleteMutation.isPending) return;
    const isConfirmed = window.confirm(
      `'${target.title ?? '새 대화'}' 대화를 삭제할까요?\n이 대화에서 고정한 핀 카드도 함께 삭제돼요.`,
    );
    if (!isConfirmed) return;
    deleteMutation.mutate(target.id, {
      onSuccess: () => {
        if (target.id === conversationId) handleNewChat();
      },
    });
  };
  const cards = messages.flatMap((m) => m.components);
  const followUps = isBusy ? [] : followUpsFor(messages);

  const conversationListPanel = (
    <ConversationList
      isMember={isMember}
      conversations={conversationList.conversations}
      activeId={routeId}
      isLoading={conversationList.isLoading}
      errorText={
        deleteMutation.error
          ? errorMessage(deleteMutation.error)
          : conversationList.error
            ? errorMessage(conversationList.error)
            : null
      }
      hasMore={conversationList.hasNextPage}
      isLoadingMore={conversationList.isFetchingNextPage}
      isBusy={isBusy}
      deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
      onNewChat={handleNewChat}
      onSelect={handleSelect}
      // 외부 테스트 기간에는 대화를 수집하므로 삭제 버튼을 숨긴다.
      onDelete={IS_TEST_MODE ? undefined : handleDelete}
      onLoadMore={() => void conversationList.fetchNextPage()}
    />
  );
  const cardPanel = (
    <CardPanel cards={cards} isMember={isMember} canPin={!isBusy && conversationId !== null} />
  );
  const crabSize = isMd ? 84 : 42;
  const crabFigure = (
    <Crab
      ref={crabRef}
      size={crabSize}
      mood={crabMood}
      hold={null}
      reaction={crabReact}
      className={isMd ? '-mb-1 flex-none' : 'flex-none'}
    />
  );
  // 외부 테스트 기간에는 소라게가 입력칸 위에 체크리스트를 말한다(폰도 입력칸 왼쪽으로 내려온다).
  const crab = IS_TEST_MODE ? (
    <TestCrabGuide crabSize={crabSize}>{crabFigure}</TestCrabGuide>
  ) : (
    crabFigure
  );
  const isCrabInInput = isMd || IS_TEST_MODE;

  return (
    <div className="grid h-full grid-cols-1 gap-3.5 p-[clamp(8px,1.2vw,14px)] lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[270px_minmax(0,1fr)_330px]">
      {isXl && (
        <div className="glass min-h-0 overflow-hidden rounded-[22px]">{conversationListPanel}</div>
      )}
      <section className="glass grid min-h-0 min-w-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[22px]">
        <div className="flex items-center gap-2 border-b border-glass-line px-2.5 py-2 md:px-5 md:py-3">
          {!isXl && (
            <button
              type="button"
              className={ICON_BUTTON_CLASS}
              onClick={() => setOpenPanel('list')}
              aria-label="대화 목록 열기"
            >
              <Icon name="list" />
            </button>
          )}
          {!isCrabInInput && crab}
          <b className="min-w-0 flex-1 truncate text-[15px] md:text-base">
            {title ?? messages[0]?.content.slice(0, 24) ?? '새 대화'}
          </b>
          {!isLg && (
            <button
              type="button"
              className={ICON_BUTTON_CLASS}
              onClick={() => setOpenPanel('cards')}
              aria-label={`카드 보기${cards.length ? ` (${cards.length}개)` : ''}`}
            >
              <Icon name="cards" />
              {cards.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[11px] font-bold text-on-coral">
                  {cards.length}
                </span>
              )}
            </button>
          )}
          {isXl ? (
            <Button variant="link" onClick={handleNewChat} disabled={isBusy}>
              새 대화 시작
            </Button>
          ) : (
            <button
              type="button"
              className={ICON_BUTTON_CLASS}
              onClick={handleNewChat}
              disabled={isBusy}
              aria-label="새 대화 시작"
            >
              <Icon name="plus" />
            </button>
          )}
        </div>
        {/* GPT처럼 입력 영역이 대화 위에 떠 있다. 대화는 입력 상자 밑으로 지나가며 흐려진다(.jg-under-input). */}
        <div
          className="relative min-h-0"
          style={
            {
              '--chat-input-h': `${inputAreaHeight + (IS_TEST_MODE ? TEST_GUIDE_SPACE : 0)}px`,
            } as CSSProperties
          }
        >
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="jg-under-input h-full overflow-y-auto px-[clamp(12px,3vw,32px)] pt-4 pb-[calc(var(--chat-input-h)+16px)]"
          >
            <div ref={scrollBodyRef}>
              {historyError && (
                <p
                  role="alert"
                  className="mx-auto mb-3 max-w-[720px] rounded-2xl bg-sand px-4 py-3 text-sm font-semibold text-bad"
                >
                  {historyError}
                </p>
              )}
              {isHistoryLoading ? (
                <p className="mx-auto max-w-[720px] text-sm text-mute">
                  지난 대화를 불러오고 있어요.
                </p>
              ) : messages.length ? (
                <RiskCardContext value={riskCard}>
                  <MessageList
                    messages={messages}
                    streamingId={pendingId}
                    onRetry={isBusy ? undefined : handleRetry}
                  />
                  <FollowUpChips questions={followUps} onAsk={handleAsk} />
                </RiskCardContext>
              ) : prefill === null ? (
                <p className="mx-auto max-w-[720px] text-sm text-mute">
                  새 대화를 준비하고 있어요.
                </p>
              ) : (
                <StartPanel
                  // 프리필이 바뀌면(새 대화) 카드를 처음 값으로 다시 그린다.
                  key={conversationId ?? 'new'}
                  onAsk={handleAsk}
                  onStart={handleStart}
                  prefill={prefill}
                  isBusy={isBusy}
                />
              )}
            </div>
          </div>
          {!isAtBottom && messages.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              aria-label="맨 아래로"
              className="absolute bottom-[calc(var(--chat-input-h)+10px)] left-1/2 z-10 grid size-9 -translate-x-1/2 place-items-center rounded-full border border-line bg-surface shadow-md hover:text-coral-ink"
            >
              <Icon name="down" size={18} />
            </button>
          )}
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="pointer-events-none absolute inset-x-0 bottom-0 px-2.5 pt-1 pb-2.5 md:px-5 md:pb-4 [&>*]:pointer-events-auto"
          >
            <div className="relative mx-auto flex max-w-[760px] items-end gap-2">
              {isCrabInInput && crab}
              {/* 입력 상자: 대화 영역과 확실히 나뉘게 불투명 바탕·둥근 테두리·그림자를 준다. */}
              <div className="flex min-w-0 flex-1 items-end gap-2 rounded-[28px] border border-line bg-surface py-2 pr-2 pl-5 shadow-[0_6px_24px_rgb(0_0_0/0.08)] transition-colors focus-within:border-coral">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={draft}
                  onKeyDown={handleInputKeyDown}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (crabMood === 'listen') setCrabMood('type');
                    crabRef.current?.nod();
                  }}
                  onFocus={() => {
                    if (!isBusy) setCrabMood('listen');
                  }}
                  onBlur={() => {
                    if (crabMood === 'listen' || crabMood === 'type') setCrabMood('idle');
                  }}
                  // 첫 화면 예시 질문으로 들어왔으면 바로 고쳐 쓸 수 있게 한다.
                  autoFocus={draft !== ''}
                  aria-label="질문 입력"
                  autoComplete="off"
                  disabled={isBusy}
                  placeholder={isBusy ? '답변을 만들고 있어요' : '무엇이든 물어보세요'}
                  className="block min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-2 text-base leading-6 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isBusy || !draft.trim()}
                  aria-label="보내기"
                  className="grid size-10 flex-none place-items-center rounded-full bg-coral text-on-coral disabled:opacity-40"
                >
                  <Icon name="send" />
                </button>
              </div>
            </div>
            {!isMember && (
              <p className="mx-auto mt-1.5 mb-0 max-w-[760px] text-center text-xs text-mute md:pl-[92px] md:text-left">
                비회원은 질문을 10회까지 할 수 있어요. 대화는 24시간 동안 유지돼요.
              </p>
            )}
          </form>
        </div>
      </section>
      {isLg && <div className="glass min-h-0 overflow-hidden rounded-[22px]">{cardPanel}</div>}
      {!isXl && openPanel === 'list' && (
        <Sheet side="left" label="대화 목록" onClose={() => setOpenPanel(null)}>
          {conversationListPanel}
        </Sheet>
      )}
      {!isLg && openPanel === 'cards' && (
        <Sheet side="bottom" label="대화 정리 카드" onClose={() => setOpenPanel(null)}>
          {cardPanel}
        </Sheet>
      )}
    </div>
  );
}
