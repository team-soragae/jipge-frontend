/**
 * 소라게 캐릭터 엔진. 디자인 시안 v10(design-drafts/draft-v10.html)을 옮겼다.
 * - 부품 그림(public/crab/*.webp)은 모두 1024×1024 같은 틀이라 겹치기만 하면 자리가 맞는다.
 *   CSS zoom으로 작게 그려서 여러 마리를 띄워도 큰 레이어가 생기지 않는다.
 * - 눈·입은 SVG로 그리고, 몸·껍데기·집게는 스프링으로 움직인다.
 * - 집게 그림을 바꿀 때는 0.26초 동안 회전하며 이어 붙여 끊겨 보이지 않게 한다.
 * - 모든 소라게가 requestAnimationFrame 하나를 같이 쓴다.
 */

export type CrabMood =
  | 'idle'
  | 'wave'
  | 'clap'
  | 'listen'
  | 'type'
  | 'think'
  | 'talk'
  | 'result'
  | 'warn'
  | 'hide'
  | 'error'
  | 'pet'
  | 'dizzy'
  | 'prop';

/** 오른쪽 집게에 쥐는 소품 */
export type CrabProp = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7';

const BASE = `${import.meta.env.BASE_URL}crab/`;
const src = (name: string) => `${BASE}${name}.webp`;

class Spring {
  x: number;
  t: number;
  v = 0;
  private readonly k: number;
  private readonly d: number;
  constructor(x = 0, k = 180, d = 13) {
    this.x = x;
    this.t = x;
    this.k = k;
    this.d = d;
  }
  step(dt: number) {
    this.v += (-this.k * (this.x - this.t) - this.d * this.v) * dt;
    this.x += this.v * dt;
  }
}

type Side = 'L' | 'R';
const CK = ['rest', 'tuck', 'lift', 'up', 'wave', 'cheek', 'open'] as const;
type ClawKey = (typeof CK)[number];
const RANK: Record<ClawKey, number> = {
  tuck: -1,
  rest: 0,
  open: 0,
  lift: 1,
  up: 2,
  wave: 2.3,
  cheek: 2.6,
};
/** 어깨에서 집게 끝까지의 각도(그림마다 잰 값). 그림을 바꿀 때 이 차이만큼 돌려서 잇는다. */
const ANG: Record<Side, Record<ClawKey, number>> = {
  L: {
    rest: 137.5,
    tuck: 118.8,
    lift: -141.9,
    up: -134.7,
    wave: -135.4,
    cheek: -122.9,
    open: 139.3,
  },
  R: { rest: 37.8, tuck: 68.6, lift: -36.6, up: -50.9, wave: -42.0, cheek: -49.5, open: 36.4 },
};
const SHO: Record<Side, string> = { L: '422px 565px', R: '613px 583px' };
const TRT = 0.26;
const HIDE_KEYS = ['S2', 'S3', 'S4'] as const;
type HideKey = (typeof HIDE_KEYS)[number];

const EYE = `<g class="open"><ellipse rx="33" ry="42" fill="url(#jg-eg)"/><circle cx="-12" cy="-16" r="9.5" fill="#fff" opacity=".92"/><circle cx="11" cy="13" r="4" fill="#fff" opacity=".55"/></g>`;
/** 어지러울 때 눈: 빙글빙글 도는 소용돌이(@@). 반원을 점점 크게 이어 붙여 그린다. */
const DIZZY_EYE = `<g class="dz" opacity="0"><path transform="translate(-6 0)" d="M0 0a6 6 0 0 1 12 0a12 12 0 0 1-24 0a18 18 0 0 1 36 0a24 24 0 0 1-48 0a30 30 0 0 1 60 0" stroke="#1a0e0b" stroke-width="6.5" fill="none" stroke-linecap="round"/></g>`;
const FACE = `<svg class="cp face" viewBox="0 0 1024 1024" aria-hidden="true"><defs><radialGradient id="jg-eg" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#43291f"/><stop offset="1" stop-color="#110907"/></radialGradient></defs>
<g class="blush" opacity="0"><ellipse cx="384" cy="610" rx="34" ry="17" fill="#ff6f5e" opacity=".5"/><ellipse cx="688" cy="610" rx="34" ry="17" fill="#ff6f5e" opacity=".5"/></g>
${[0, 1].map(() => `<g class="eye">${EYE}<path class="happy" d="M-28 10 Q0 -24 28 10" stroke="#1a0e0b" stroke-width="11" fill="none" stroke-linecap="round" opacity="0"/>${DIZZY_EYE}</g>`).join('')}
<path class="mouth" stroke="#7a240e" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>`;
/** 껍데기에 숨은 그림 위의 얼굴: S2는 몸통 위 작은 얼굴, S3·S4는 어둠 속 눈빛 */
const HE = (x: number, y: number, s: number, dark = false) =>
  `<g class="he" data-x="${x}" data-y="${y}" data-s="${s}"><ellipse rx="33" ry="42" fill="${dark ? '#0d0705' : 'url(#jg-eg)'}" ${dark ? 'stroke="rgba(255,170,110,.35)" stroke-width="5"' : ''}/><circle cx="-12" cy="-16" r="10" fill="#fff" opacity=".95"/><circle cx="11" cy="13" r="4.5" fill="#fff" opacity=".6"/></g>`;
const HFACE = `<svg class="cp hface" viewBox="0 0 1024 1024" aria-hidden="true">
<g class="hf" data-k="S2">${HE(432, 596, 0.62)}${HE(538, 596, 0.62)}<path d="M472 652 Q485 664 498 652" stroke="#7a240e" stroke-width="7" fill="none" stroke-linecap="round"/></g>
<g class="hf" data-k="S3">${HE(442, 540, 0.5, true)}${HE(526, 540, 0.5, true)}</g>
<g class="hf" data-k="S4">${HE(440, 600, 0.55, true)}${HE(528, 600, 0.55, true)}</g></svg>`;

/** 어지러움 동작 길이(ms) */
const DIZZY_MS = 2600;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ENV = (e: number, T: number) => Math.sin(Math.PI * Math.min(1, e / T)) ** 0.7;
const now = () => performance.now() / 1000;

interface Transition {
  a: ClawKey;
  b: ClawKey;
  t0: number;
}

const SPRING_KEYS = [
  'lx',
  'ly',
  'es',
  'mc',
  'mop',
  'mw',
  'aL',
  'aR',
  'bsy',
  'shY',
  'shR',
  'hp',
  'bl',
  'pp',
] as const;
type FaceSpring = (typeof SPRING_KEYS)[number];
const BODY_KEYS = ['y', 'x', 'sx', 'sy', 'r', 'tx', 'ty'] as const;
type BodySpring = (typeof BODY_KEYS)[number];

const crabs = new Set<CrabRig>();
let rafId = 0;
let last = now();
let mouse = { x: 0, y: 0 };
let reduceMotion = false;

function loop() {
  const t = now();
  const dt = Math.min(0.033, t - last);
  last = t;
  crabs.forEach((c) => c.frame(t, dt));
  rafId = crabs.size ? requestAnimationFrame(loop) : 0;
}

function onPointerMove(e: PointerEvent) {
  mouse = { x: e.clientX, y: e.clientY };
}

export class CrabRig {
  private readonly s: number;
  private readonly el: HTMLDivElement;
  private readonly q: <T extends Element>(sel: string) => T;
  private readonly qa: <T extends Element>(sel: string) => T[];
  private state: CrabMood = 'idle';
  private base: CrabMood = 'idle';
  private hold: CrabProp | null = null;
  private held: CrabProp | null = null;
  private t0 = now();
  private timer = 0;
  private sayTimer = 0;
  private hopCount = 0;
  private popped = false;
  private next = now() + 2 + Math.random() * 4;
  private blinkAt = now() + 1.5 + Math.random() * 3;
  private blinkUntil = 0;
  private waveAt = -99;
  private clapAt = -99;
  private nodAt = 0;
  private mo = 0;
  private hk: HideKey | null = null;
  private hvx = 0;
  private ho: Record<HideKey, number> = { S2: 0, S3: 0, S4: 0 };
  private f: Record<Side, ClawKey> = { L: 'rest', R: 'rest' };
  private tr: Record<Side, Transition | null> = { L: null, R: null };
  private im: Record<Side, Record<ClawKey, HTMLImageElement[]>>;
  private pokes: number[] = [];
  /** 어지러움이 끝날 때까지(초, now 기준) 클릭을 받지 않는다 */
  private clickLockUntil = 0;
  private body: Record<BodySpring, Spring> = {
    y: new Spring(0, 160, 12),
    x: new Spring(0, 260, 14),
    sx: new Spring(1, 220, 12),
    sy: new Spring(1, 220, 12),
    r: new Spring(0, 120, 10),
    tx: new Spring(0, 60, 10),
    ty: new Spring(0, 60, 10),
  };
  private sp: Record<FaceSpring, Spring> = {
    lx: new Spring(0, 90, 12),
    ly: new Spring(0, 90, 12),
    es: new Spring(1, 200, 14),
    mc: new Spring(0.75, 140, 14),
    mop: new Spring(0, 260, 16),
    mw: new Spring(1, 160, 14),
    aL: new Spring(0, 110, 11),
    aR: new Spring(0, 110, 11),
    bsy: new Spring(1, 260, 13),
    shY: new Spring(0, 70, 7),
    shR: new Spring(0, 70, 7),
    hp: new Spring(0, 120, 14),
    bl: new Spring(0, 90, 14),
    pp: new Spring(0, 220, 13),
  };
  private n: {
    ci: HTMLElement;
    shd: HTMLElement;
    tilt: HTMLElement;
    say: HTMLElement | null;
    live: HTMLElement;
    hide: HTMLElement;
    shell: HTMLElement;
    cL: HTMLElement[];
    cR: HTMLElement[];
    bodyg: HTMLElement;
    eyes: SVGGElement[];
    eo: SVGGElement[];
    eh: SVGPathElement[];
    dz: SVGGElement[];
    mouth: SVGPathElement;
    blush: SVGGElement;
    prop: HTMLElement;
    pimg: HTMLImageElement;
    hs: HTMLImageElement[];
    hf: SVGGElement[];
    he: SVGGElement[];
  };

  constructor(host: HTMLElement, size: number) {
    this.s = size;
    const k = size / 949;
    const oy = (size - 742 * k) / 2 - 139 * k;
    const claws = (sd: Side, f: string) =>
      CK.map((c) => `<img class="cp fr" data-k="${c}" src="${src(`${sd}-${c}${f}`)}" alt="">`).join(
        '',
      );
    host.innerHTML = `<div class="jg-crab" style="width:${size}px;height:${size}px"><div class="shd"></div><div class="tilt"><div class="ci">
<div class="rig" style="zoom:${k};left:-38px;top:${oy / k}px">
  <div class="cp live"><img class="cp shell" src="${src('shell')}" alt="">
    <div class="cp cLb">${claws('L', '')}</div><div class="cp cRb">${claws('R', '')}</div>
    <div class="cp bodyg"><img class="cp" src="${src('body')}" alt="">${FACE}</div>
    <div class="cp cLf">${claws('L', 'F')}</div><div class="cp cRf"><div class="prop"><img class="pi" alt=""></div>${claws('R', 'F')}</div></div>
  <div class="cp hide">${HIDE_KEYS.map((h) => `<img class="cp hs" data-k="${h}" src="${src(h)}" alt="">`).join('')}${HFACE}</div>
</div></div></div>${size >= 80 ? '<div class="say" aria-live="polite"></div>' : ''}</div>`;
    this.el = host.firstElementChild as HTMLDivElement;
    this.q = <T extends Element>(sel: string) => this.el.querySelector(sel) as T;
    this.qa = <T extends Element>(sel: string) => [...this.el.querySelectorAll(sel)] as T[];
    const q = this.q;
    const qa = this.qa;
    this.n = {
      ci: q('.ci'),
      shd: q('.shd'),
      tilt: q('.tilt'),
      say: q('.say'),
      live: q('.live'),
      hide: q('.hide'),
      shell: q('.shell'),
      cL: [q('.cLb'), q('.cLf')],
      cR: [q('.cRb'), q('.cRf')],
      bodyg: q('.bodyg'),
      eyes: qa('.face .eye'),
      eo: qa('.face .eye .open'),
      eh: qa('.face .eye .happy'),
      dz: qa('.face .eye .dz'),
      mouth: q('.mouth'),
      blush: q('.blush'),
      prop: q('.prop'),
      pimg: q('.prop img'),
      hs: qa('.hs'),
      hf: qa('.hf'),
      he: qa('.he'),
    };
    this.n.cL.forEach((e) => (e.style.transformOrigin = SHO.L));
    this.n.cR.forEach((e) => (e.style.transformOrigin = SHO.R));
    const im = { L: {}, R: {} } as Record<Side, Record<ClawKey, HTMLImageElement[]>>;
    for (const sd of ['L', 'R'] as const)
      for (const c of CK) {
        im[sd][c] = [q(`.c${sd}b [data-k=${c}]`), q(`.c${sd}f [data-k=${c}]`)];
        im[sd][c].forEach((i) => {
          i.style.transformOrigin = SHO[sd];
          i.style.opacity = c === 'rest' ? '1' : '0';
        });
      }
    this.im = im;
    this.n.bodyg.style.transformOrigin = '508px 826px';
    this.n.shell.style.transformOrigin = '490px 800px';
    this.n.hide.style.transformOrigin = '490px 800px';
    this.el.addEventListener('click', this.handleClick);

    if (!crabs.size) {
      reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      mouse = { x: innerWidth / 2, y: innerHeight / 2 };
      addEventListener('pointermove', onPointerMove, { passive: true });
    }
    crabs.add(this);
    if (!rafId) {
      last = now();
      rafId = requestAnimationFrame(loop);
    }
  }

  destroy() {
    crabs.delete(this);
    clearTimeout(this.timer);
    clearTimeout(this.sayTimer);
    this.el.removeEventListener('click', this.handleClick);
    if (!crabs.size) {
      removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  private get u() {
    return this.s / 400;
  }

  /** 상태를 바꾼다. ms가 있으면 그 뒤에 기본 상태로 돌아간다. hold는 오른쪽 집게에 쥘 소품. */
  set(mood: CrabMood, ms = 0, hold: CrabProp | null = null) {
    this.state = mood;
    this.t0 = now();
    this.hopCount = 0;
    this.popped = false;
    this.hold = hold;
    this.squash(0.8);
    if (mood === 'result') this.hop(1);
    if (mood === 'warn') this.body.y.v -= 220 * this.u;
    if (mood === 'prop') this.hop(0.5);
    clearTimeout(this.timer);
    if (ms) this.timer = window.setTimeout(() => this.set(this.base), ms);
  }

  /** 시간이 지나면 돌아갈 기본 상태(idle·listen·think 등 계속 유지하는 상태). */
  setBase(mood: CrabMood) {
    this.base = mood;
  }

  get mood() {
    return this.state;
  }

  /** 말풍선. ms가 0이면 계속 띄운다. 빈 문자열이면 닫는다. */
  speak(text: string, ms = 2200) {
    const say = this.n.say;
    if (!say) return;
    clearTimeout(this.sayTimer);
    if (!text) {
      say.classList.remove('on');
      return;
    }
    say.textContent = text;
    say.classList.add('on');
    if (ms) this.sayTimer = window.setTimeout(() => say.classList.remove('on'), ms);
  }

  /** 말할 때 입을 한 번 벌린다(글자가 들어올 때마다). */
  pulse() {
    this.mo = 0.35 + Math.random() * 0.5;
    this.body.sy.v -= 0.6;
  }

  /** 글을 쓸 때 한 번 끄덕인다. */
  nod() {
    const t = now();
    if (t - this.nodAt < 0.18) return;
    this.nodAt = t;
    this.body.sy.v -= 1.8;
    this.body.r.v += (Math.random() - 0.5) * 36;
  }

  private squash(a = 1) {
    this.body.sy.v -= 5 * a;
    this.body.sx.v += 4 * a;
  }

  private hop(a = 1) {
    this.body.y.v -= 520 * a * this.u;
    this.body.sy.v += 3 * a;
    this.body.sx.v -= 2 * a;
  }

  private handleClick = (e: MouseEvent) => {
    e.stopPropagation();
    const t = now();
    // 어지러워하는 동안에는 클릭을 받지 않는다(끝나야 다시 반응).
    if (t < this.clickLockUntil) return;
    // 앞 클릭과 0.5초 안이면 연속 클릭으로 센다: 1번 인사, 2번 간지러움, 3번 어지러움.
    const last = this.pokes.at(-1);
    if (last === undefined || t - last > 0.5) this.pokes = [];
    this.pokes.push(t);
    const n = this.pokes.length;
    if (n >= 3) {
      this.set('dizzy', DIZZY_MS);
      this.speak('어지러워~', DIZZY_MS);
      this.body.r.v += 320;
      this.pokes = [];
      this.clickLockUntil = t + DIZZY_MS / 1000;
    } else if (n === 2) {
      this.set('pet', 1500);
      this.speak('히히 간지러워!', 1500);
    } else {
      this.set('wave', 2600);
      this.speak('안녕!', 2600);
    }
  };

  private frameTo(sd: Side, k: ClawKey) {
    const cur = this.f[sd];
    if (cur === k) return;
    if (this.tr[sd]) this.endTr(sd);
    this.f[sd] = k;
    this.tr[sd] = { a: cur, b: k, t0: now() };
    this.sp.bsy.v -= Math.abs(RANK[k] - RANK[cur]) * 0.35;
  }

  private endTr(sd: Side) {
    const tr = this.tr[sd];
    if (!tr) return;
    this.im[sd][tr.a].forEach((i) => {
      i.style.opacity = '0';
      i.style.transform = '';
    });
    this.im[sd][tr.b].forEach((i) => {
      i.style.opacity = '1';
      i.style.transform = '';
    });
    this.tr[sd] = null;
  }

  private stepTr(sd: Side, t: number) {
    const tr = this.tr[sd];
    if (!tr) return;
    const p = (t - tr.t0) / TRT;
    if (p >= 1) return this.endTr(sd);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    let d = ANG[sd][tr.b] - ANG[sd][tr.a];
    d = ((d + 540) % 360) - 180;
    const fo = clamp((e - 0.2) / 0.6);
    this.im[sd][tr.a].forEach((i) => {
      i.style.opacity = String(1 - fo);
      i.style.transform = `rotate(${d * e}deg)`;
    });
    this.im[sd][tr.b].forEach((i) => {
      i.style.opacity = String(fo);
      i.style.transform = `rotate(${-d * (1 - e)}deg)`;
    });
  }

  frame(t: number, dt: number) {
    const R = this.el.getBoundingClientRect();
    if (R.bottom < 0 || R.top > innerHeight || !R.width) return;
    const { body: b, sp, n } = this;
    const st = this.state;
    const e = t - this.t0;
    const u = this.u;
    const calm = reduceMotion ? 0 : 1;

    // 몸 전체
    const br = Math.sin(t * 2.1 + this.s);
    b.sy.t = 1 + 0.018 * br * calm;
    b.sx.t = 1 - 0.012 * br * calm;
    b.y.t = -4 * u * (0.5 + 0.5 * Math.sin(t * 1.3 + this.s)) * calm;
    b.r.t = 0;
    b.x.t = 0;
    const LIS = st === 'listen' || st === 'type';
    if (LIS) {
      b.r.t = 6;
      b.y.t -= 5 * u;
    }
    if (st === 'think') {
      b.r.t = 3.5 * Math.sin(t * 2.6) * calm;
      b.y.t = 2 * u * Math.sin(t * 5) * calm;
    }
    if (st === 'wave') b.r.t = 4 * Math.sin(e * 11) * calm;
    if (st === 'result' && e < 1.6) {
      const h = Math.floor(e / 0.5);
      if (h > this.hopCount) {
        this.hopCount = h;
        this.hop(0.7 * calm);
      }
    }
    if (st === 'warn' && e < 0.6) b.x.t = 6 * u * Math.sin(e * 55) * calm;
    if (st === 'error') b.r.t = -7 + 2 * Math.sin(t * 1.5);
    if (st === 'talk') b.sy.t += 0.035 * Math.abs(Math.sin(t * 13)) * calm;

    // 숨기: 움츠림 → S2(얼굴) → S3(눈만 빼꼼) → S4(집게 걸침) → S2 → 톡 튀어나옴
    let hv = 0;
    let hk: HideKey | null = null;
    if (st === 'hide') {
      if (e < 0.22) {
        b.sy.t = 0.82;
        b.sx.t = 1.1;
        b.y.t = 8 * u;
      } else if (e < 3.3) {
        hv = 1;
        hk = e < 1.0 ? 'S2' : e < 2.3 ? 'S3' : e < 2.9 ? 'S4' : 'S2';
        b.sy.t = 1 + 0.01 * Math.sin(t * 3);
      } else if (!this.popped) {
        this.popped = true;
        this.hop(0.8);
      }
    }
    if (st === 'idle' && calm && t > this.next) {
      this.next = t + 3 + Math.random() * 5;
      const k = Math.random();
      if (k < 0.3) b.r.v += (Math.random() < 0.5 ? -1 : 1) * 60;
      else if (k < 0.55) this.hop(0.45);
      else if (k < 0.75) {
        b.sx.v += 2;
        b.sy.v -= 2.4;
      } else if (Math.random() < 0.6) this.waveAt = t;
      else this.clapAt = t;
    }

    // 얼굴과 집게
    let waveL = 0;
    let waveR = 0;
    let lx = b.tx.t;
    let ly = b.ty.t;
    let es = 1,
      mc = 0.75,
      mo = 0,
      mw = 1,
      aL = 2.5 * Math.sin(t * 1.7) * calm,
      aR = -2.5 * Math.sin(t * 1.9 + 1) * calm,
      bsy = 1,
      hp = 0,
      bl = 0;
    // 가만히 있을 때도 집게를 살짝 벌려 둔다(rest는 꽉 닫힌 모양이라 박수·말하기처럼 번갈아 쓸 때만).
    let fL: ClawKey = 'open';
    let fR: ClawKey = 'open';
    const tick = (p: number) => Math.floor(e / p) % 2 === 1;
    if (st === 'idle' && t - this.waveAt < 2.4) {
      const w = t - this.waveAt;
      fR = 'up';
      waveR = -16 * ENV(w, 2.4) * Math.sin(w * 14);
      mo = 0.3;
      mc = 1;
      bl = 0.6;
    }
    if (st === 'idle' && t - this.clapAt < 0.9) {
      const k: ClawKey = Math.floor((t - this.clapAt) / 0.3) % 2 ? 'open' : 'rest';
      fL = k;
      fR = k;
    }
    if (LIS) {
      lx = 0.9;
      ly = 0.35;
      mc = 0.5;
      fR = 'lift';
      aR = -3 + 3 * Math.sin(t * 2);
    }
    if (st === 'type') {
      ly = 0.8;
      lx = 0.6;
      mc = 0.85;
    }
    if (st === 'talk') {
      this.mo *= 0.9;
      mo = this.mo;
      mc = 0.45;
      fR = (['rest', 'lift', 'lift', 'rest', 'open', 'rest'] as const)[Math.floor(t / 0.8) % 6];
      aR += -6 * Math.sin(t * 5) * calm;
    }
    if (st === 'think') {
      lx = this.hold ? 0.75 : 0.5;
      ly = this.hold ? -0.7 : -0.9;
      mc = 0.05;
      mw = 0.55;
      fR = 'lift';
      aR = -4 * Math.sin(t * 3) * calm;
    }
    if (st === 'wave') {
      fR = 'up';
      waveR = -16 * ENV(e, 2.4) * Math.sin(e * 14);
      mc = 1;
      mo = 0.35;
      bl = 0.6;
    }
    if (st === 'clap') {
      const k: ClawKey = tick(0.3) ? 'open' : 'rest';
      fL = k;
      fR = k;
      mc = 1;
      mo = 0.35;
      bl = 0.5;
    }
    if (st === 'result') {
      fL = 'up';
      fR = 'up';
      if (e > 0.5) {
        waveL = 10 * Math.sin((e - 0.5) * 9);
        waveR = -10 * Math.sin((e - 0.5) * 9 + Math.PI);
      }
      mc = 1;
      mo = 0.7;
      hp = 1;
      bl = 0.8;
    }
    if (st === 'pet') {
      const k: ClawKey = tick(0.24) ? 'open' : 'rest';
      fL = k;
      fR = k;
      mc = 1;
      mo = 0.45;
      hp = 1;
      bl = 1;
      bsy = 1 + 0.03 * Math.sin(t * 14);
    }
    if (st === 'warn' || st === 'hide') {
      es = 1.3;
      mc = 0;
      mo = st === 'warn' ? 0.8 : 0.6;
      mw = 0.42;
      fL = 'tuck';
      fR = 'tuck';
      if (st === 'warn') ly = -0.2;
    }
    if (st === 'error') {
      mc = -0.55;
      mw = 0.8;
      lx = -0.7;
      ly = -0.8;
      fL = 'cheek';
      aL = 6 * Math.sin(t * 12) * calm;
    }
    if (st === 'dizzy') {
      lx = Math.cos(t * 4) * 0.25;
      ly = Math.sin(t * 4) * 0.2;
      mc = -0.2;
      mo = 0.3;
      mw = 0.7;
      fL = tick(0.35) ? 'lift' : 'rest';
      fR = tick(0.35) ? 'rest' : 'lift';
      b.r.t = 6 * Math.sin(t * 5);
    }
    if (st === 'prop') {
      fR = 'lift';
      waveR = 4 * Math.sin(e * 3) * calm;
      if (e < 1.2) {
        lx = 0.75;
        ly = -0.7;
        mc = 0.9;
        mo = 0.2;
      } else {
        mc = 1;
        mo = 0.45;
        bl = 0.7;
      }
    }
    this.frameTo('L', fL);
    this.frameTo('R', fR);
    this.stepTr('L', t);
    this.stepTr('R', t);
    if (t > this.blinkAt && !hp) {
      this.blinkAt = t + 2.2 + Math.random() * 3.3;
      this.blinkUntil = t + 0.12;
    }
    const blink = t < this.blinkUntil && st !== 'dizzy' ? 0.08 : 1;
    const targets: Partial<Record<FaceSpring, number>> = {
      lx,
      ly,
      es,
      mc,
      mop: mo,
      mw,
      aL,
      aR,
      bsy,
      hp,
      bl,
    };
    for (const [k, v] of Object.entries(targets) as [FaceSpring, number][]) sp[k].t = v;
    sp.shY.t = -b.y.v * 0.02;
    sp.shR.t = -b.r.v * 0.05;
    sp.pp.t = this.hold && this.f.R === 'lift' && !this.tr.R ? 1 : 0;
    SPRING_KEYS.forEach((k) => sp[k].step(dt));

    // 그리기
    n.cL.forEach((el) => (el.style.transform = `rotate(${sp.aL.x + waveL}deg)`));
    n.cR.forEach((el) => (el.style.transform = `rotate(${sp.aR.x + waveR}deg)`));
    n.bodyg.style.transform = `scale(${2 - sp.bsy.x},${sp.bsy.x})`;
    const shT = `translateY(${sp.shY.x}px) rotate(${sp.shR.x}deg)`;
    n.shell.style.transform = shT;
    n.hide.style.transform = shT;
    [446, 626].forEach((x, i) =>
      n.eyes[i].setAttribute(
        'transform',
        `translate(${x + sp.lx.x * 28},${545 + sp.ly.x * 20}) scale(${sp.es.x},${sp.es.x * blink})`,
      ),
    );
    n.eo.forEach((g) => g.setAttribute('opacity', String(1 - sp.hp.x)));
    n.eh.forEach((g) => g.setAttribute('opacity', String(sp.hp.x)));
    // 어지러우면 보통 눈 대신 소용돌이 눈을 돌린다
    const isDizzy = st === 'dizzy';
    if (isDizzy) n.eo.forEach((g) => g.setAttribute('opacity', '0'));
    n.dz.forEach((g, i) => {
      g.setAttribute('opacity', isDizzy ? '1' : '0');
      if (isDizzy) g.setAttribute('transform', `rotate(${(t * 540 + i * 90) % 360})`);
    });
    n.blush.setAttribute('opacity', String(sp.bl.x));
    const cx = 531,
      cy = 624,
      W = 44 * sp.mw.x,
      cv = sp.mc.x * 26,
      op = Math.max(0, sp.mop.x);
    n.mouth.setAttribute(
      'd',
      `M${cx - W} ${cy} Q${cx} ${cy + cv - op * 24 * (1 - Math.max(0, sp.mc.x))} ${cx + W} ${cy}` +
        (op > 0.04 ? ` Q${cx} ${cy + cv + op * 58} ${cx - W} ${cy} Z` : ''),
    );
    n.mouth.setAttribute('fill', op > 0.04 ? '#7a240e' : 'none');

    // 소품
    if (this.hold && this.hold !== this.held) {
      this.held = this.hold;
      n.pimg.src = src(this.hold);
    }
    const pv = Math.max(0, sp.pp.x);
    n.prop.style.opacity = String(clamp(pv * 3));
    n.prop.style.transform = `scale(${pv}) rotate(${-6 * Math.sin(t * 2.2) * calm}deg)`;

    // 숨기 그림 바꿔 끼우기 (껍데기는 그대로라 속만 바뀌어 보인다)
    if (hk !== this.hk) {
      if (hk && this.hk) b.sy.v -= 2;
      this.hk = hk;
    }
    this.hvx += (hv - this.hvx) * Math.min(1, dt * 22);
    n.live.style.opacity = String(1 - this.hvx);
    n.hide.style.opacity = String(this.hvx);
    const kk = Math.min(1, dt * 16);
    for (const k of HIDE_KEYS) this.ho[k] += ((k === hk ? 1 : 0) - this.ho[k]) * kk;
    n.hs.forEach((i) => (i.style.opacity = String(this.ho[i.dataset.k as HideKey])));
    n.hf.forEach((g) => g.setAttribute('opacity', String(this.ho[g.dataset.k as HideKey])));
    if (this.hvx > 0.01) {
      const scared = st === 'hide' && e < 1 ? 1.25 : 1;
      const look = hk === 'S3' ? 14 * Math.sin(t * 2.4) : 0;
      n.he.forEach((g) => {
        const s = Number(g.dataset.s) * scared;
        g.setAttribute(
          'transform',
          `translate(${Number(g.dataset.x) + look},${g.dataset.y}) scale(${s},${s * blink})`,
        );
      });
    }

    // 눈과 몸이 마우스를 따라온다. 화면 폭의 1/3만 움직여도 끝까지 돌아본다.
    b.tx.t = clamp((mouse.x - (R.left + R.width / 2)) / (innerWidth / 3), -1, 1);
    b.ty.t = clamp((mouse.y - (R.top + R.height / 2)) / (innerHeight / 3), -1, 1);
    BODY_KEYS.forEach((k) => b[k].step(dt));
    n.ci.style.transform = `translate(${b.x.x}px,${b.y.x}px) rotate(${b.r.x}deg) scale(${b.sx.x},${b.sy.x})`;
    // 마우스 쪽으로 고개를 돌리고(rotateY) 몸을 살짝 기울인다(translateX·rotate).
    n.tilt.style.transform = `translateX(${b.tx.x * this.s * 0.05}px) rotate(${b.tx.x * 3}deg) rotateY(${b.tx.x * 18}deg) rotateX(${-b.ty.x * 8}deg)`;
    const lift = Math.max(0, -b.y.x) / (60 * u);
    n.shd.style.transform = `translateX(${b.x.x}px) scale(${Math.max(0.5, 1 - lift * 0.35)})`;
    n.shd.style.opacity = String(Math.max(0.4, 1 - lift * 0.4));
  }
}
