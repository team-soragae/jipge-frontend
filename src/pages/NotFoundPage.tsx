import { ScreenPlaceholder } from '@/components/layout/ScreenPlaceholder';

export function NotFoundPage() {
  return (
    <ScreenPlaceholder
      screenId="404"
      title="페이지를 찾을 수 없어요"
      description="요청한 정보를 찾을 수 없습니다."
    />
  );
}
