import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { errorMessage } from '@/api/client';
import { formatManwon } from '@/components/cards/cardFormat';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { RISK_HISTORY_KEY, fetchRiskHistory, fetchRiskHistoryDetail } from './riskApi';
import { FINDING_LABEL, RISK_LEVEL_LABEL, RISK_LEVEL_TONE } from './riskLabels';
import type { RiskHistoryDetail, RiskHistoryItem, RiskReportFinding } from './types';

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('ko-KR', { dateStyle: 'medium' }) : '-';

/**
 * 보고서(analysis_results.output)에서 요약 문장·항목·고지를 꺼낸다.
 * 저장된 보고서는 RiskReportCard props와 같은 camelCase다. ToolResult 전체({ data })나 data만 올 수 있어 둘 다 받는다.
 * 수치·판정은 만들지 않고 있는 값만 보여 준다(NFR-014).
 */
function readReport(report: unknown) {
  const root = (report ?? {}) as Record<string, unknown>;
  const data = (root.data && typeof root.data === 'object' ? root.data : root) as Record<
    string,
    unknown
  >;
  const findings = Array.isArray(data.findings) ? (data.findings as RiskReportFinding[]) : [];
  const notices = Array.isArray(data.notices)
    ? (data.notices as { code?: string; text?: string }[]).filter((n) => n.text)
    : [];
  return {
    summary: typeof data.summary_text === 'string' ? data.summary_text : null,
    findings: findings.filter((f) => f.level !== 'NO_SIGNAL'),
    noSignalCount: findings.filter((f) => f.level === 'NO_SIGNAL').length,
    notices,
  };
}

function HistoryDetail({ detail }: { detail: RiskHistoryDetail }) {
  const { summary, findings, noSignalCount, notices } = readReport(detail.report);
  const { counts } = detail;
  return (
    <div className="mt-2 grid gap-2 border-t border-line pt-2 text-sm">
      {summary && <p className="m-0">{summary}</p>}
      <p className="m-0 text-[13px] text-mute">
        위험 신호 {counts.signal}건 · 확인 필요 {counts.checkNeeded}건 · 확인 불가 {counts.unknown}
        건
      </p>
      {findings.length > 0 && (
        <ul className="m-0 grid gap-1 p-0">
          {findings.map((f, i) => (
            <li key={`${f.code}-${i}`} className="list-none">
              <span className={`font-semibold ${RISK_LEVEL_TONE[f.level] ?? 'text-mute'}`}>
                {RISK_LEVEL_LABEL[f.level] ?? f.level}
              </span>{' '}
              {FINDING_LABEL[f.code] ?? f.code}
            </li>
          ))}
        </ul>
      )}
      {noSignalCount > 0 && (
        <p className="m-0 text-[13px] text-mute">위험 신호 없음 {noSignalCount}개 항목</p>
      )}
      {notices.map((n) => (
        <p key={n.code ?? n.text} className="m-0 text-xs text-mute">
          {n.text}
        </p>
      ))}
      <p className="m-0 text-xs text-mute">{detail.notice}</p>
    </div>
  );
}

function HistoryRow({ item }: { item: RiskHistoryItem }) {
  const [isOpen, setIsOpen] = useState(false);
  const detailQuery = useQuery({
    queryKey: [...RISK_HISTORY_KEY, item.id],
    queryFn: () => fetchRiskHistoryDetail(item.id),
    enabled: isOpen,
  });
  return (
    <li className="list-none rounded-2xl border border-line bg-white px-4 py-3">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className="grid w-full cursor-pointer gap-0.5 border-0 bg-transparent p-0 text-left"
      >
        <span className="flex items-center gap-2">
          <span className={`text-[13px] font-bold ${RISK_LEVEL_TONE[item.overallLevel]}`}>
            {RISK_LEVEL_LABEL[item.overallLevel] ?? item.overallLevel}
          </span>
          <span className="text-xs text-mute">{formatDate(item.createdAt)} 분석</span>
        </span>
        <span className="text-sm font-semibold">{item.addressMasked}</span>
        <span className="text-[13px] text-mute">
          보증금 {formatManwon(item.deposit) ?? '-'} · 발급일 {item.issuedDate ?? '-'}
        </span>
      </button>
      {isOpen &&
        (detailQuery.isPending ? (
          <p className="mt-2 mb-0 text-[13px] text-mute">보고서를 불러오고 있어요.</p>
        ) : detailQuery.isError ? (
          <p role="alert" className="mt-2 mb-0 text-[13px] font-semibold text-bad">
            {errorMessage(detailQuery.error)}
          </p>
        ) : (
          <HistoryDetail detail={detailQuery.data} />
        ))}
    </li>
  );
}

/** S08 내 위험분석 이력(REQ-046): 최근 순 목록, 누르면 보고서 요약을 펼친다. 회원 전용. */
export function RiskHistory() {
  const query = useInfiniteQuery({
    queryKey: RISK_HISTORY_KEY,
    queryFn: ({ pageParam }) => fetchRiskHistory(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div>
      <h2 className="m-0 mb-2 text-sm font-bold text-mute">내 위험분석 이력</h2>
      {query.isPending ? (
        <p className="m-0 text-sm text-mute">이력을 불러오고 있어요.</p>
      ) : query.isError ? (
        <p role="alert" className="m-0 text-sm font-semibold text-bad">
          {errorMessage(query.error)}
        </p>
      ) : items.length === 0 ? (
        <EmptyState>아직 분석한 이력이 없어요.</EmptyState>
      ) : (
        <>
          <ul className="m-0 grid gap-2 p-0">
            {items.map((item) => (
              <HistoryRow key={item.id} item={item} />
            ))}
          </ul>
          {query.hasNextPage && (
            <Button
              className="mt-2"
              onClick={() => void query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
            >
              {query.isFetchingNextPage ? '불러오고 있어요' : '더 보기'}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
