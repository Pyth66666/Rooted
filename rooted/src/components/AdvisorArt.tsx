// Small line illustrations for every advisor answer, plus a "how to tell" picture per question.
// Drawn in code so they stay sharp, light and on-palette. 96 × 72 for options, 240 × 120 for guides.
import type { Key } from "@/lib/questions";

const INK = "#263B2D", SAGE = "#435A45", EARTH = "#74593F", SOFT = "#DFE7D9", WARM = "#E9C46A", SKIN = "#E8D3BE", RED = "#C8553D";
const line = { fill: "none", stroke: INK, strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** A strand drawn as a wave: amplitude and wavelength set the hair shape. */
function strand(x: number, y0: number, y1: number, amp: number, wl: number, phase = 0) {
  let d = `M ${x} ${y0}`;
  for (let y = y0; y <= y1; y += 2) d += ` L ${(x + amp * Math.sin(((y - y0) / wl) * Math.PI * 2 + phase)).toFixed(1)} ${y}`;
  return d;
}
function zigzag(x: number, y0: number, y1: number, amp: number, step: number) {
  let d = `M ${x} ${y0}`, s = 1;
  for (let y = y0 + step; y <= y1; y += step, s = -s) d += ` L ${x + s * amp} ${y}`;
  return d;
}
/** A simple head in profile-ish front view, used by length, scalp and lifestyle pictures. */
function Head({ cx = 48, cy = 30, r = 13 }: { cx?: number; cy?: number; r?: number }) {
  return <><circle cx={cx} cy={cy} r={r} fill={SKIN} /><path d={`M ${cx - 9} ${cy + r + 14} Q ${cx} ${cy + r + 2} ${cx + 9} ${cy + r + 14}`} fill={SKIN} /></>;
}
function Hair({ cx = 48, cy = 30, r = 13, len }: { cx?: number; cy?: number; r?: number; len: number }) {
  // Cap over the head, then sides falling to the given length.
  return <path d={`M ${cx - r - 2} ${cy + 2} Q ${cx - r - 2} ${cy - r - 4} ${cx} ${cy - r - 3} Q ${cx + r + 2} ${cy - r - 4} ${cx + r + 2} ${cy + 2} L ${cx + r + 3} ${cy + len} L ${cx + r - 3} ${cy + len} L ${cx + r - 2} ${cy + 2} Q ${cx} ${cy - r + 4} ${cx - r + 2} ${cy + 2} L ${cx - r + 3} ${cy + len} L ${cx - r - 3} ${cy + len} Z`} fill={EARTH} />;
}
function Calendar({ filled, total = 7 }: { filled: number[]; total?: number }) {
  return <g>{Array.from({ length: total }, (_, i) => <rect key={i} x={10 + (i % 7) * 11} y={24 + Math.floor(i / 7) * 12} width={9} height={9} rx={2} fill={filled.includes(i) ? SAGE : SOFT} />)}<rect x={8} y={14} width={80} height={6} rx={2} fill={INK} /></g>;
}
function Drop({ x, y, s = 1, fill = WARM }: { x: number; y: number; s?: number; fill?: string }) {
  return <path d={`M ${x} ${y} q ${5 * s} ${7 * s} 0 ${10 * s} q ${-5 * s} ${-3 * s} 0 ${-10 * s} Z`} fill={fill} />;
}
function Bottle({ x, y, fill = SAGE, label = "#fff" }: { x: number; y: number; fill?: string; label?: string }) {
  return <g><rect x={x + 6} y={y} width={8} height={6} rx={1} fill={INK} /><rect x={x} y={y + 6} width={20} height={34} rx={5} fill={fill} /><rect x={x + 4} y={y + 16} width={12} height={12} rx={2} fill={label} /></g>;
}
function Coins({ n }: { n: number }) {
  return <g>{Array.from({ length: n }, (_, i) => <ellipse key={i} cx={48} cy={56 - i * 7} rx={16} ry={5} fill={i % 2 ? WARM : "#D9B24E"} stroke={EARTH} strokeWidth={1} />)}</g>;
}
const Cross = () => <path d="M 70 12 L 86 28 M 86 12 L 70 28" stroke={RED} strokeWidth={3} strokeLinecap="round" />;
const Question = () => <g><circle cx={48} cy={36} r={20} fill={SOFT} /><text x={48} y={45} textAnchor="middle" fontSize={26} fontFamily="Georgia, serif" fill={SAGE}>?</text></g>;
const Check = () => <path d="M 70 20 l 6 6 l 12 -12" stroke={SAGE} strokeWidth={3} fill="none" strokeLinecap="round" />;

function optionArt(q: Key, v: string) {
  if (v === "unsure") return <Question />;
  switch (q) {
    case "texture": {
      const shape = { straight: (x: number) => strand(x, 8, 64, 0, 20), wavy: (x: number) => strand(x, 8, 64, 5, 26), curly: (x: number) => strand(x, 8, 64, 7, 11), coily: (x: number) => zigzag(x, 8, 64, 5, 4) }[v];
      return shape && <g>{[34, 48, 62].map((x) => <path key={x} d={shape(x)} {...line} stroke={EARTH} strokeWidth={2.4} />)}</g>;
    }
    case "thickness": {
      const w = { fine: 1, medium: 2.6, thick: 5 }[v] ?? 2;
      return <g><path d="M 20 52 Q 48 14 76 40" fill="none" stroke={EARTH} strokeWidth={w} strokeLinecap="round" /><circle cx={20} cy={54} r={7} fill={SKIN} /><circle cx={78} cy={40} r={7} fill={SKIN} /></g>;
    }
    case "length": {
      const len = { short: 6, shoulder: 22, long: 34, very_long: 40 }[v] ?? 10;
      return <g><Hair len={len} /><Head /></g>;
    }
    case "afterWash": {
      if (v === "tangly") return <g><path d={strand(30, 10, 62, 4, 18)} {...line} stroke={EARTH} /><path d={strand(52, 10, 62, 4, 18, 1)} {...line} stroke={EARTH} /><path d="M 30 36 C 50 24 30 52 52 40 C 66 32 42 30 46 46" {...line} stroke={RED} /></g>;
      if (v === "rough") return <g>{[32, 44, 56, 68].map((x, i) => <path key={x} d={`M ${x} 10 L ${x} 46 M ${x} 46 L ${x - 6} 62 M ${x} 46 L ${x + 5} 62 M ${x} 50 L ${x + (i % 2 ? -4 : 4)} 64`} {...line} stroke={EARTH} />)}</g>;
      if (v === "soft") return <g>{[34, 46, 58, 70].map((x) => <path key={x} d={strand(x, 10, 62, 3, 40)} {...line} stroke={EARTH} />)}<Check /></g>;
      if (v === "limp") return <g><path d="M 18 60 Q 48 54 78 60" {...line} stroke={INK} />{[30, 42, 54, 66].map((x) => <path key={x} d={`M ${x} 58 Q ${x + 2} 62 ${x + 10} 60`} {...line} stroke={EARTH} />)}<path d="M 48 14 L 48 36 M 40 28 L 48 36 L 56 28" {...line} stroke={SAGE} /></g>;
      return null;
    }
    case "scalp": {
      const base = <><path d="M 14 52 Q 48 10 82 52 Z" fill={SKIN} />{[26, 38, 50, 62, 72].map((x, i) => <path key={x} d={`M ${x} ${44 - (i === 2 ? 14 : i % 2 ? 10 : 4)} l 0 -12`} {...line} stroke={EARTH} strokeWidth={1.6} />)}</>;
      if (v === "oily") return <g>{base}<Drop x={36} y={30} /><Drop x={56} y={28} /><Drop x={46} y={40} s={0.8} /></g>;
      if (v === "dry") return <g>{base}<path d="M 30 44 l 6 -4 l 4 4 l 6 -5 M 52 42 l 5 -4 l 5 4" {...line} stroke={EARTH} strokeWidth={1.4} />{[34, 50, 62].map((x) => <rect key={x} x={x} y={56} width={4} height={3} fill="#fff" stroke={EARTH} strokeWidth={0.6} />)}</g>;
      if (v === "balanced") return <g>{base}<Check /></g>;
      if (v === "sensitive") return <g>{base}{[34, 44, 56, 62].map((x, i) => <circle key={x} cx={x} cy={38 + (i % 2) * 6} r={2.4} fill={RED} opacity={0.8} />)}<path d="M 70 10 l 4 8 l 4 -8 M 80 16 l 6 4" {...line} stroke={RED} strokeWidth={1.6} /></g>;
      return null;
    }
    case "oilTiming": {
      const filled = { same_day: [0], next_day: [1], few_days: [2, 3], rarely: [] as number[] }[v] ?? [];
      return <g><Calendar filled={filled} />{filled.length > 0 && <Drop x={10 + filled[0] * 11 + 4.5} y={44} />}<text x={10} y={62} fontSize={8} fill={SAGE} fontFamily="sans-serif">wash day →</text></g>;
    }
    case "concerns": {
      switch (v) {
        case "hairfall": return <g><path d="M 20 60 L 76 60" {...line} stroke={INK} />{[24, 36, 48, 58, 68].map((x, i) => <path key={x} d={`M ${x} ${54 - (i % 2) * 2} q 6 -10 ${i % 2 ? 12 : -2} -16`} {...line} stroke={EARTH} strokeWidth={1.6} />)}<path d="M 50 8 L 50 24 M 44 18 L 50 24 L 56 18" {...line} stroke={RED} /></g>;
        case "flakes": return <g><path d="M 14 30 Q 48 6 82 30 L 82 64 L 14 64 Z" fill={INK} />{[[30, 40], [44, 50], [58, 38], [66, 54], [38, 58], [52, 30]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={4} height={3} fill="#fff" transform={`rotate(20 ${x} ${y})`} />)}</g>;
        case "oil": return <g><path d="M 14 56 Q 48 20 82 56 Z" fill={SKIN} /><Drop x={34} y={34} /><Drop x={50} y={26} /><Drop x={64} y={36} /></g>;
        case "moisture": return <g><path d={strand(36, 10, 62, 3, 30)} {...line} stroke={EARTH} /><path d={strand(56, 10, 62, 3, 30, 1)} {...line} stroke={EARTH} /><Drop x={72} y={18} fill="#9CC3D5" /><path d="M 64 12 L 82 34" stroke={RED} strokeWidth={2.4} /></g>;
        case "frizz": return <g>{Array.from({ length: 10 }, (_, i) => <path key={i} d={strand(22 + i * 6, 12, 60, 3 + (i % 3), 6 + (i % 4) * 2, i)} {...line} stroke={EARTH} strokeWidth={1.5} />)}</g>;
        case "damage": return <g><path d="M 48 8 L 48 44 M 48 44 L 40 64 M 48 44 L 56 64 M 48 50 L 48 64" {...line} stroke={EARTH} /><path d="M 60 30 l 10 -6 M 62 38 l 12 0" {...line} stroke={RED} strokeWidth={1.6} /></g>;
        case "volume": return <g><Head cy={36} /><path d="M 32 34 Q 48 26 64 34" fill="none" stroke={EARTH} strokeWidth={4} /><path d="M 48 6 L 48 18 M 42 12 L 48 6 L 54 12" {...line} stroke={SAGE} /></g>;
        case "comfort": return <g><path d="M 14 56 Q 48 20 82 56 Z" fill={SKIN} />{[34, 48, 60].map((x) => <path key={x} d={`M ${x} 26 l 3 6 l -3 6 l 3 6`} {...line} stroke={RED} strokeWidth={1.6} />)}</g>;
        case "none": return <g><circle cx={48} cy={36} r={20} fill={SOFT} /><Check /></g>;
      }
      return null;
    }
    case "treatments": {
      if (v === "colour") return <g><Bottle x={22} y={14} fill="#7B3F61" /><path d="M 52 50 C 60 30 70 30 76 50" fill="none" stroke="#7B3F61" strokeWidth={5} strokeLinecap="round" /></g>;
      if (v === "bleach") return <g><Bottle x={22} y={14} fill="#E6E2D3" label={WARM} /><path d="M 52 50 C 60 30 70 30 76 50" fill="none" stroke={WARM} strokeWidth={5} strokeLinecap="round" /></g>;
      if (v === "chemical") return <g><rect x={20} y={26} width={56} height={9} rx={3} fill={INK} /><rect x={20} y={38} width={56} height={9} rx={3} fill={INK} /><path d="M 30 47 L 30 64 M 40 47 L 40 64 M 50 47 L 50 64 M 60 47 L 60 64" {...line} stroke={EARTH} /></g>;
      if (v === "none") return <g>{[36, 48, 60].map((x) => <path key={x} d={strand(x, 10, 62, 2, 40)} {...line} stroke={EARTH} />)}<Check /></g>;
      return null;
    }
    case "heat": {
      const waves = { daily: 3, weekly: 2, rarely: 1, never: 0 }[v] ?? 0;
      return <g><path d="M 18 26 h 30 a 10 10 0 0 1 0 20 h -30 z" fill={SAGE} /><rect x={30} y={44} width={10} height={20} rx={3} fill={INK} />{Array.from({ length: waves }, (_, i) => <path key={i} d={`M ${62 + i * 8} 22 q 4 6 0 12 q -4 6 0 12`} {...line} stroke={RED} strokeWidth={1.8} />)}{v === "never" && <Cross />}</g>;
    }
    case "routine": {
      const filled = { daily: [0, 1, 2, 3, 4, 5, 6], several: [0, 2, 4], weekly: [0], unsure: [] }[v] ?? [];
      return <g><Calendar filled={filled} /><text x={10} y={56} fontSize={8} fill={SAGE} fontFamily="sans-serif">one week</text></g>;
    }
    case "lifestyle": {
      if (v === "sweat") return <g><Head cy={32} /><Drop x={34} y={20} fill="#9CC3D5" /><Drop x={62} y={24} fill="#9CC3D5" s={0.8} /><Drop x={58} y={40} fill="#9CC3D5" s={0.7} /></g>;
      if (v === "outdoors") return <g><circle cx={48} cy={34} r={12} fill={WARM} />{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <path key={i} d={`M ${48 + Math.cos(a) * 17} ${34 + Math.sin(a) * 17} L ${48 + Math.cos(a) * 23} ${34 + Math.sin(a) * 23}`} {...line} stroke={WARM} />; })}</g>;
      if (v === "headwear") return <g><Head cy={32} /><path d="M 31 34 Q 30 14 48 14 Q 66 14 65 34 L 70 64 L 26 64 Z" fill={SAGE} /><circle cx={48} cy={33} r={10} fill={SKIN} /></g>;
      if (v === "none") return <g><circle cx={48} cy={36} r={20} fill={SOFT} /><path d="M 38 36 L 58 36" {...line} stroke={SAGE} /></g>;
      return null;
    }
    case "avoid": {
      if (v === "sulfates") return <g>{[30, 44, 58, 38, 52].map((x, i) => <circle key={i} cx={x} cy={i < 3 ? 30 : 44} r={9} fill="#fff" stroke={SAGE} strokeWidth={1.6} />)}<text x={48} y={64} textAnchor="middle" fontSize={9} fill={INK} fontFamily="sans-serif">SLS · SLES</text><Cross /></g>;
      if (v === "silicones") return <g><path d={strand(36, 10, 62, 2, 40)} {...line} stroke={EARTH} /><path d={strand(52, 10, 62, 2, 40)} {...line} stroke={EARTH} /><rect x={28} y={24} width={32} height={24} rx={8} fill="#BFD9E6" opacity={0.6} /><Cross /></g>;
      if (v === "none") return <g><Bottle x={38} y={14} /><Check /></g>;
      return null;
    }
    case "sensitivity": {
      if (v === "fragrance") return <g><path d="M 20 56 Q 48 30 76 56 Z" fill={SKIN} />{[36, 46, 58].map((x) => <circle key={x} cx={x} cy={48} r={2.6} fill={RED} />)}{[26, 36, 46].map((x) => <path key={x} d={`M ${x} 26 q 4 -6 0 -12`} {...line} stroke={SAGE} strokeWidth={1.6} />)}</g>;
      if (v === "none") return <g><path d="M 20 56 Q 48 30 76 56 Z" fill={SKIN} /><Check /></g>;
      return null;
    }
    case "fragrance": {
      const flower = <g>{Array.from({ length: 5 }, (_, i) => { const a = (i * 2 * Math.PI) / 5; return <circle key={i} cx={48 + Math.cos(a) * 8} cy={36 + Math.sin(a) * 8} r={6} fill="#E7B8C4" />; })}<circle cx={48} cy={36} r={4} fill={WARM} /></g>;
      if (v === "prefer_free") return <g>{flower}<path d="M 26 14 L 70 58" stroke={RED} strokeWidth={3} strokeLinecap="round" /></g>;
      if (v === "either") return <g>{flower}<path d="M 68 50 l 8 8" stroke={SAGE} strokeWidth={2} /></g>;
      if (v === "prefer_scented") return <g>{flower}{[66, 74].map((x) => <path key={x} d={`M ${x} 34 q 4 -6 0 -12 q -4 -6 0 -12`} {...line} stroke={SAGE} strokeWidth={1.6} />)}</g>;
      return null;
    }
    case "budget": {
      const n = { under_25: 1, under_40: 2, under_60: 3, any: 5 }[v] ?? 1;
      return <Coins n={n} />;
    }
  }
  return null;
}

export function OptionArt({ q, v }: { q: Key; v: string }) {
  return <svg viewBox="0 0 96 72" className="h-16 w-20 shrink-0" aria-hidden="true">{optionArt(q, v)}</svg>;
}

/** "How to tell" pictures: the action the guide describes. */
function helpArt(q: Key) {
  switch (q) {
    case "texture": return <g>{(["straight", "wavy", "curly", "coily"] as const).map((v, i) => <g key={v} transform={`translate(${i * 58} 0)`}>{optionArt("texture", v)}<text x={48} y={84} textAnchor="middle" fontSize={11} fill={SAGE} fontFamily="sans-serif">{v}</text></g>)}</g>;
    case "thickness": return <g><path d="M 40 70 Q 120 20 200 60" fill="none" stroke={EARTH} strokeWidth={2} /><ellipse cx={46} cy={74} rx={20} ry={12} fill={SKIN} /><ellipse cx={194} cy={62} rx={20} ry={12} fill={SKIN} /><path d="M 100 92 l 40 0 M 132 86 l 8 6 l -8 6" {...line} stroke={SAGE} /><text x={120} y={112} textAnchor="middle" fontSize={11} fill={SAGE} fontFamily="sans-serif">roll one strand between your fingers</text></g>;
    case "length": return <g>{(["short", "shoulder", "long", "very_long"] as const).map((v, i) => <g key={v} transform={`translate(${i * 58} 0)`}>{optionArt("length", v)}</g>)}<path d="M 0 66 L 240 66" stroke={SAGE} strokeDasharray="4 4" /><text x={120} y={100} textAnchor="middle" fontSize={11} fill={SAGE} fontFamily="sans-serif">where does the longest part end?</text></g>;
    case "scalp": return <g><path d="M 40 90 Q 120 10 200 90 Z" fill={SKIN} /><rect x={100} y={28} width={44} height={34} rx={3} fill="#fff" stroke={SAGE} transform="rotate(-8 122 45)" /><Drop x={118} y={38} /><text x={120} y={112} textAnchor="middle" fontSize={11} fill={SAGE} fontFamily="sans-serif">press a tissue on the crown, day two</text></g>;
    case "oilTiming": return <g transform="translate(60 0) scale(1.3)">{optionArt("oilTiming", "next_day")}</g>;
    case "afterWash": return <g><path d={strand(100, 10, 100, 4, 30)} {...line} stroke={EARTH} /><path d={strand(120, 10, 100, 4, 30, 1)} {...line} stroke={EARTH} /><ellipse cx={110} cy={50} rx={22} ry={9} fill={SKIN} /><path d="M 150 30 L 150 80 M 142 72 L 150 80 L 158 72" {...line} stroke={SAGE} /><text x={120} y={114} textAnchor="middle" fontSize={11} fill={SAGE} fontFamily="sans-serif">run your fingers root to tip, no conditioner</text></g>;
    case "concerns": return <g>{(["hairfall", "flakes", "frizz", "damage"] as const).map((v, i) => <g key={v} transform={`translate(${i * 58} 0)`}>{optionArt("concerns", v)}</g>)}</g>;
    case "treatments": return <g>{(["colour", "bleach", "chemical"] as const).map((v, i) => <g key={v} transform={`translate(${12 + i * 76} 0)`}>{optionArt("treatments", v)}</g>)}<text x={120} y={100} textAnchor="middle" fontSize={11} fill={SAGE} fontFamily="sans-serif">salon or home kit, last six months</text></g>;
    case "heat": return <g transform="translate(60 0) scale(1.3)">{optionArt("heat", "weekly")}</g>;
    case "routine": return <g transform="translate(60 0) scale(1.3)">{optionArt("routine", "several")}</g>;
    case "lifestyle": return <g>{(["sweat", "outdoors", "headwear"] as const).map((v, i) => <g key={v} transform={`translate(${12 + i * 76} 0)`}>{optionArt("lifestyle", v)}</g>)}</g>;
    case "avoid": return <g><rect x={50} y={14} width={140} height={84} rx={6} fill="#fff" stroke={SAGE} /><text x={62} y={34} fontSize={10} fill={INK} fontFamily="sans-serif">Ingredients: Aqua,</text><text x={62} y={50} fontSize={10} fill={RED} fontFamily="sans-serif">Sodium Laureth Sulfate,</text><text x={62} y={66} fontSize={10} fill={INK} fontFamily="sans-serif">Cocamidopropyl Betaine,</text><text x={62} y={82} fontSize={10} fill={RED} fontFamily="sans-serif">Dimethicone, …</text></g>;
    case "sensitivity": return <g transform="translate(60 0) scale(1.3)">{optionArt("sensitivity", "fragrance")}</g>;
    case "fragrance": return <g>{(["prefer_free", "either", "prefer_scented"] as const).map((v, i) => <g key={v} transform={`translate(${12 + i * 76} 0)`}>{optionArt("fragrance", v)}</g>)}</g>;
    case "budget": return <g><g transform="translate(20 10)"><Bottle x={0} y={20} /><text x={10} y={80} textAnchor="middle" fontSize={10} fill={SAGE} fontFamily="sans-serif">RM15–35</text></g><g transform="translate(120 0)"><Bottle x={0} y={20} fill={INK} label={WARM} /><text x={10} y={90} textAnchor="middle" fontSize={10} fill={SAGE} fontFamily="sans-serif">RM40–90</text></g><text x={60} y={110} fontSize={10} fill={SAGE} fontFamily="sans-serif">supermarket · scalp-care brands</text></g>;
  }
  return null;
}

export function HelpArt({ q }: { q: Key }) {
  return <svg viewBox="0 0 240 120" className="h-auto w-full max-w-sm" aria-hidden="true">{helpArt(q)}</svg>;
}
