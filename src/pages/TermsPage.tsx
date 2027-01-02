import { Link, useParams } from 'react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { ROUTES } from '@/constants/screens';
import { LegalLinks } from '@/features/terms/LegalLinks';
import { LEGAL_DOCS, TOP_NOTICE, type LegalBlock } from '@/features/terms/legalDocs';

/** 본문이 아직 없는 약관의 제목. 서버 약관의 contentUrl(/terms/privacy, /terms/sensitive)과 맞춘다(테이블 정의서 terms). */
const PENDING_TITLE: Record<string, string> = {
  privacy: '개인정보 수집·이용 동의',
  sensitive: '민감정보(소득·자산) 수집·이용 동의',
};

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') {
    return <p className="my-2 leading-relaxed">{block}</p>;
  }
  if ('list' in block) {
    const ListTag = block.ordered ? 'ol' : 'ul';
    return (
      <ListTag
        className={`my-2 grid gap-1.5 pl-5 leading-relaxed ${block.ordered ? 'list-decimal' : 'list-disc'}`}
      >
        {block.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ListTag>
    );
  }
  return (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            {block.table.head.map((h) => (
              <th
                key={h}
                className="border-b border-line px-2.5 py-2 text-left font-bold whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.table.rows.map((row) => (
            <tr key={row.join('|')}>
              {row.map((cell, i) => (
                <td key={i} className="border-b border-line px-2.5 py-2 align-top leading-relaxed">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 약관 본문 화면(/terms/:type). 동의 화면(S04)의 "보기" 링크와 화면 아래 약관 링크가 연다.
 * 이용약관(service)·개인정보 처리방침(privacy-policy) 본문은 features/terms/legalDocs.ts에 있다.
 * 본문이 아직 없는 유형(수집·이용 동의, 민감정보 동의)은 준비 중 안내를 보여 준다.
 */
export function TermsPage() {
  const { type = '' } = useParams();
  const doc = LEGAL_DOCS[type];

  if (!doc) {
    return (
      <PageContainer>
        <Box className="jg-selectable mx-auto mt-6 max-w-[720px]">
          <h1 className="m-0 mb-3 text-3xl font-extrabold tracking-tight">
            {PENDING_TITLE[type] ?? '약관'}
          </h1>
          <p className="mt-0 mb-5 text-mute">약관 본문을 준비하고 있어요.</p>
          <Link to={ROUTES.main} className="text-sm text-mute underline">
            처음 화면으로
          </Link>
        </Box>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <Box className="jg-selectable mx-auto mt-6 max-w-[720px]">
        <h1 className="m-0 mb-1.5 text-3xl font-extrabold tracking-tight">{doc.title}</h1>
        <p className="mt-0 mb-4 text-sm text-mute">시행일 {doc.effectiveDate}</p>
        <aside
          aria-label={TOP_NOTICE.title}
          className="mb-5 rounded-2xl border border-coral/40 bg-coral-soft px-4 py-3"
        >
          <p className="m-0 mb-1.5 font-bold text-coral-ink">{TOP_NOTICE.title}</p>
          <ul className="m-0 grid list-disc gap-1 pl-5 text-[13.5px] leading-relaxed">
            {TOP_NOTICE.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </aside>
        <p className="my-2 leading-relaxed">{doc.intro}</p>
        {doc.sections.map((section) => (
          <section key={section.heading} className="mt-6">
            <h2 className="m-0 mb-1 text-lg font-bold">{section.heading}</h2>
            {section.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </section>
        ))}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <Link to={ROUTES.main} className="text-sm text-mute underline">
            처음 화면으로
          </Link>
          <LegalLinks />
        </div>
      </Box>
    </PageContainer>
  );
}
