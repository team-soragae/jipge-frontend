import { Icon } from '@/components/ui/Icon';
import { IS_TEST_MODE, TEST_COPY, TEST_SURVEY_URL } from './testMode';

/** 구글 설문으로 가는 링크(새 탭). 테스트 모드가 아니면 그리지 않는다. */
export function SurveyLink({
  className = '',
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  if (!IS_TEST_MODE) return null;
  return (
    <a
      href={TEST_SURVEY_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-glass-line bg-glass px-4 font-bold whitespace-nowrap text-coral-ink hover:bg-glass-2 ${className}`}
    >
      <Icon name="send" size={16} />
      {TEST_COPY.surveyButton}
    </a>
  );
}
