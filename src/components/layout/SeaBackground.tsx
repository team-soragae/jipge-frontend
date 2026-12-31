/** 거품 위치·크기·속도(%·px·초). 화면마다 같게 보이도록 고정값을 쓴다. */
const BUBBLES = [
  { left: 6, size: 22, duration: 17, delay: -2 },
  { left: 17, size: 12, duration: 13, delay: -9 },
  { left: 29, size: 30, duration: 21, delay: -5 },
  { left: 43, size: 16, duration: 15, delay: -12 },
  { left: 55, size: 26, duration: 19, delay: -1 },
  { left: 67, size: 14, duration: 14, delay: -7 },
  { left: 79, size: 34, duration: 23, delay: -15 },
  { left: 91, size: 18, duration: 16, delay: -4 },
];

/** 화면 전체 뒤에 까는 바다 배경(디자인 시안 v10). 색은 화면 모드의 --sea-* 값을 따른다. */
export function SeaBackground() {
  return (
    <div className="jg-sea" aria-hidden="true">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="blob b3" />
      <div className="rays" />
      {BUBBLES.map((b) => (
        <span
          key={b.left}
          className="bub"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.size,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
