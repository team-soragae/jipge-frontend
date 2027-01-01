import { useState, type KeyboardEvent } from 'react';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { TextInput } from '@/components/ui/Field';
import { searchAddresses } from './riskApi';
import type { AddressCandidate } from './types';

const MIN_KEYWORD = 2;

interface AddressSearchProps {
  selected: AddressCandidate | null;
  onSelect: (candidate: AddressCandidate | null) => void;
  disabled?: boolean;
}

/**
 * 위험분석 주소 검색(GET /ai/v1/addresses). 후보를 골라야 업로드할 수 있다.
 * 고른 후보의 주소 코드 4개(admCd·mtYn·bun·ji)를 업로드에 그대로 보낸다(jipge-ai #126).
 * 폼 안에 있어도 Enter가 업로드 제출로 넘어가지 않게, 검색은 버튼·Enter를 여기서 처리한다.
 */
export function AddressSearch({ selected, onSelect, disabled }: AddressSearchProps) {
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<AddressCandidate[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async () => {
    const text = keyword.trim();
    if (text.length < MIN_KEYWORD) {
      setError('주소를 2글자 이상 넣어주세요.');
      return;
    }
    setIsSearching(true);
    setError(null);
    try {
      const result = await searchAddresses(text);
      setItems(result.items);
    } catch (e) {
      setItems(null);
      setError(errorMessage(e));
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    void search();
  };

  if (selected) {
    return (
      <div className="flex items-start justify-between gap-2 rounded-[10px] border border-line bg-surface px-3 py-2">
        <div className="text-sm">
          <b>{selected.roadAddress}</b>
          {selected.buildingName && ` ${selected.buildingName}`}
          <span className="block text-xs text-mute">지번 {selected.jibunAddress}</span>
        </div>
        <Button variant="link" onClick={() => onSelect(null)} disabled={disabled}>
          다시 찾기
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <TextInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="예: 마포구 월드컵로 12"
            aria-label="주소 검색어"
            maxLength={80}
            disabled={disabled}
          />
        </div>
        <Button onClick={() => void search()} disabled={disabled || isSearching}>
          {isSearching ? '찾는 중' : '주소 찾기'}
        </Button>
      </div>
      {error && <p className="m-0 text-sm font-semibold text-bad">{error}</p>}
      {items?.length === 0 && (
        <p className="m-0 text-sm text-mute">
          찾는 주소가 없어요. 도로명이나 건물 번호로 찾아 주세요.
        </p>
      )}
      {items && items.length > 0 && (
        <ul className="m-0 grid max-h-56 gap-1 overflow-y-auto p-0" aria-label="주소 후보">
          {items.map((c) => (
            <li
              key={`${c.admCd}-${c.mtYn}-${c.bun}-${c.ji}-${c.roadAddress}`}
              className="list-none"
            >
              <button
                type="button"
                onClick={() => onSelect(c)}
                className="w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-left text-sm hover:border-coral"
              >
                <b>{c.roadAddress}</b>
                {c.buildingName && ` ${c.buildingName}`}
                <span className="block text-xs text-mute">
                  지번 {c.jibunAddress} · 우편번호 {c.zipCode}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
