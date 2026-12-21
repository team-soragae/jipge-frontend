import { FIELD_LABEL, type RegistryField } from './types';

const formatValue = (field: RegistryField): string => {
  if (field.status === 'EMPTY') return '읽지 못함';
  const { value } = field;
  if (value === null || value === '') return '-';
  if (!Array.isArray(value)) return String(value);
  // 빈 목록 + EXTRACTED는 "해당 없음"(OCR·위험분석 설계서 4.2)
  if (!value.length) return '해당 없음';
  return value
    .map((e) =>
      [
        `${e.rankNo}번`,
        e.registeredAt,
        e.holder,
        e.maxClaimKrw != null ? `채권최고액 ${e.maxClaimKrw.toLocaleString('ko-KR')}원` : null,
      ]
        .filter(Boolean)
        .join(' · '),
    )
    .join('\n');
};

/** 추출값 확인(M1: 보기만. 수정은 PUT …/fields로 다음 단계에서 붙인다). 값은 서버가 준 그대로 보여 준다. */
export function ExtractedFields({ fields }: { fields: RegistryField[] }) {
  return (
    <dl className="m-0 grid grid-cols-[minmax(96px,auto)_1fr] gap-x-3 gap-y-2 text-sm">
      {fields.map((f) => (
        <div key={f.key} className="contents">
          <dt className="font-semibold text-mute">{FIELD_LABEL[f.key] ?? f.key}</dt>
          <dd className={`m-0 whitespace-pre-line ${f.status === 'EMPTY' ? 'text-warn' : ''}`}>
            {formatValue(f)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
