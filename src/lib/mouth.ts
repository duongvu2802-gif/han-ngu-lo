// Parametric mid-sagittal model of the vocal tract (face looking left) used to draw and animate
// tongue / lip / soft-palate positions for each pinyin sound. Coordinates are in SVG user units.

export type Pt = [number, number];

export interface Pose {
  /** Upper contour of the tongue from the tip (0) to the root (6). */
  t: Pt[];
  /** Jaw lowering in degrees (rotates lower teeth and lower lip). */
  jaw: number;
  /** Vertical opening between the lips (0 = closed). */
  gap: number;
  /** Lip rounding / protrusion 0..1. */
  round: number;
  /** Lower lip tucked under the upper teeth (f) 0..1. */
  ld: number;
  /** Soft palate lowered (air through the nose) 0..1. */
  velum: number;
}

export type Flow = 'air' | 'puff' | 'nasal' | 'fric' | 'voice' | 'side';

export interface Step {
  pose: Pose;
  /** Total duration of the step in ms (transition + hold). */
  ms: number;
  /** Caption shown while the step plays. */
  cap: string;
  flow?: Flow[];
  /** Contact / narrowing point to highlight. */
  at?: Pt;
  /** Play the example sound when this step starts (a string plays that text instead). */
  say?: boolean | string;
}

const ROOT: Pt = [211, 244];
const P = (t: Pt[], o: Partial<Omit<Pose, 't'>> = {}): Pose => ({ t: [...t, ROOT], jaw: 2, gap: 6, round: 0, ld: 0, velum: 0, ...o });

/** Named articulator positions. Tongue arrays give tip → root (the fixed root point is appended). */
export const POSE = {
  rest: P([[67, 170], [82, 160], [108, 150], [142, 144], [176, 148], [203, 178]], { gap: 3, jaw: 1 }),
  closedLips: P([[67, 170], [82, 160], [108, 150], [142, 144], [176, 148], [203, 178]], { gap: 0, jaw: 1 }),
  labiodental: P([[67, 170], [82, 160], [108, 150], [142, 144], [176, 148], [203, 178]], { gap: 0, ld: 1, jaw: 1 }),
  // vowels
  a: P([[69, 184], [86, 179], [112, 173], [146, 168], [180, 166], [202, 184]], { jaw: 9, gap: 16 }),
  o: P([[70, 177], [88, 171], [116, 160], [150, 140], [181, 126], [206, 164]], { jaw: 5, gap: 9, round: 0.75 }),
  e: P([[69, 174], [86, 168], [113, 158], [149, 142], [181, 130], [206, 166]], { jaw: 4, gap: 7 }),
  i: P([[64, 165], [75, 142], [98, 124], [132, 117], [170, 129], [205, 170]], { jaw: 1, gap: 3 }),
  u: P([[71, 176], [89, 170], [117, 157], [151, 133], [181, 119], [207, 160]], { jaw: 2, gap: 4, round: 1 }),
  yu: P([[64, 165], [75, 142], [98, 124], [132, 117], [170, 129], [205, 170]], { jaw: 1, gap: 4, round: 1 }),
  er: P([[93, 126], [90, 140], [112, 152], [146, 146], [178, 140], [205, 170]], { jaw: 4, gap: 7 }),
  // apical vowels: tongue stays near the consonant position, slightly open
  iDental: P([[65, 144], [78, 134], [104, 140], [140, 142], [175, 146], [203, 176]], { jaw: 1, gap: 4 }),
  iRetro: P([[95, 119], [91, 132], [112, 146], [146, 144], [177, 146], [203, 176]], { jaw: 1, gap: 4 }),
  // consonant closures
  alveolar: P([[69, 123], [83, 121], [107, 138], [143, 142], [176, 148], [203, 178]], { jaw: 1, gap: 3 }),
  alveolarNasal: P([[69, 123], [83, 121], [107, 138], [143, 142], [176, 148], [203, 178]], { jaw: 1, gap: 3, velum: 1 }),
  dental: P([[63, 139], [74, 129], [100, 138], [140, 142], [175, 147], [203, 178]], { jaw: 1, gap: 3 }),
  dentalGap: P([[64.5, 142], [76, 132], [101, 140], [140, 143], [175, 147], [203, 178]], { jaw: 1, gap: 3 }),
  retroflex: P([[96, 113], [90, 128], [112, 145], [146, 143], [177, 146], [203, 177]], { jaw: 1, gap: 3 }),
  retroflexGap: P([[96, 118], [90, 132], [112, 147], [146, 144], [177, 146], [203, 177]], { jaw: 1, gap: 3 }),
  palatal: P([[62, 167], [72, 140], [94, 113], [128, 107], [168, 126], [205, 170]], { jaw: 1, gap: 3 }),
  palatalGap: P([[62, 167], [72, 143], [94, 118], [128, 112], [168, 128], [205, 170]], { jaw: 1, gap: 3 }),
  velar: P([[69, 172], [85, 166], [112, 156], [146, 134], [178, 112], [206, 158]], { jaw: 2, gap: 4 }),
  velarGap: P([[69, 172], [85, 166], [112, 157], [146, 138], [178, 119], [206, 160]], { jaw: 2, gap: 5 }),
  velarNasal: P([[69, 172], [85, 166], [112, 155], [148, 136], [184, 124], [206, 160]], { jaw: 2, gap: 4, velum: 1 }),
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSE;

/** Same tongue as `p` but with the lip shape of `lips` (lips anticipate the vowel during the consonant). */
export const withLips = (p: Pose, lips: Pose): Pose => ({ ...p, round: lips.round, gap: p.gap === 0 ? 0 : Math.max(p.gap, Math.min(lips.gap, 5)) });

// ---------- interpolation ----------
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export function mix(a: Pose, b: Pose, k: number): Pose {
  return {
    t: a.t.map((p, i) => [lerp(p[0], b.t[i][0], k), lerp(p[1], b.t[i][1], k)] as Pt),
    jaw: lerp(a.jaw, b.jaw, k), gap: lerp(a.gap, b.gap, k), round: lerp(a.round, b.round, k),
    ld: lerp(a.ld, b.ld, k), velum: lerp(a.velum, b.velum, k),
  };
}

/** Pose at time `ms` of a step sequence (transitions take up to 320 ms at the start of each step). */
export function poseAt(steps: Step[], start: Pose, ms: number) {
  let prev = start, acc = 0;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (ms < acc + s.ms) {
      const tr = Math.min(320, s.ms * 0.6);
      const k = Math.min(1, (ms - acc) / tr);
      return { pose: mix(prev, s.pose, ease(k)), idx: i };
    }
    acc += s.ms; prev = s.pose;
  }
  return { pose: prev, idx: steps.length - 1 };
}
export const totalMs = (steps: Step[]) => steps.reduce((a, s) => a + s.ms, 0);

// ---------- geometry ----------
/** Smooth open curve through points (Catmull–Rom converted to cubic Béziers). */
export function smooth(pts: Pt[], move = true) {
  const f = (n: number) => +n.toFixed(1);
  let d = move ? `M${f(pts[0][0])} ${f(pts[0][1])}` : '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** Closed tongue outline: the upper contour plus an underside that follows the tip's direction. */
export function tonguePath(t: Pt[]) {
  const [t0, t1] = t;
  const len = Math.hypot(t0[0] - t1[0], t0[1] - t1[1]) || 1;
  const d: Pt = [(t0[0] - t1[0]) / len, (t0[1] - t1[1]) / len], n: Pt = [d[1], -d[0]];
  const under: Pt = [t0[0] - d[0] * 3 + n[0] * 11, t0[1] - d[1] * 3 + n[1] * 11];
  const front: Pt[] = t0[1] >= 150
    ? [t0, [Math.max(66, t0[0] - 1), (t0[1] + 190) / 2], [69, 190]]
    : [t0, under, [Math.min(under[0], 72), Math.max(under[1] + 6, 184)], [69, 190]];
  // The tongue body merges into the floor of the mouth, so only its surface and tip get an outline.
  return {
    fill: `${smooth(t)} L206 256 L150 238 Q104 224 69 190 ${smooth([...front].reverse(), false)} Z`,
    line: `${smooth([...front].reverse())} ${smooth(t, false)}`,
  };
}

/** Roof of the mouth from behind the upper incisors to the start of the soft palate. */
export const ROOF: Pt[] = [[63, 130], [67, 122], [75, 116.5], [86, 113.5], [98, 110], [125, 104.5], [158, 104.5], [178, 108]];

/** Rotate a point around the jaw hinge. */
export function jawPt([x, y]: Pt, deg: number): Pt {
  const a = (-deg * 0.45 * Math.PI) / 180, cx = 228, cy = 112;
  const dx = x - cx, dy = y - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}
