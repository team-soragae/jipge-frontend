/**
 * 폼 값을 Tool 입력 값으로 바꾼다.
 * 비어 있으면 null(모름)이다. 모르는 값을 0·false로 바꾸지 않는다(Tool 공통 계약 3절).
 */
export function toNumber(value: FormDataEntryValue | null): number | null {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/[,\s원]/g, '');
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

export function toText(value: FormDataEntryValue | null): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** select의 "true"/"false"/""(모름) */
export function toBool(value: FormDataEntryValue | null): boolean | null {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}
