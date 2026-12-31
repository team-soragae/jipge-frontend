/**
 * 움직이지 않는 소라게 그림(로고·답변 옆 프로필).
 * 움직이는 Crab은 부품 그림을 여러 장 쓰므로, 여러 개를 띄우는 곳에는 이 한 장짜리를 쓴다.
 */
export function CrabAvatar({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}crab/avatar.webp`}
      width={size}
      height={size}
      alt=""
      draggable={false}
      className={className}
    />
  );
}
