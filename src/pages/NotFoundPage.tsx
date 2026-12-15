import { Link } from 'react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { EmptyState } from '@/components/ui/EmptyState';
import { ROUTES } from '@/constants/screens';

export function NotFoundPage() {
  return (
    <PageContainer>
      <EmptyState>
        요청한 정보를 찾을 수 없습니다.{' '}
        <Link to={ROUTES.main} className="font-semibold text-coral-ink">
          메인으로
        </Link>
      </EmptyState>
    </PageContainer>
  );
}
