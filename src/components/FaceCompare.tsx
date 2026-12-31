import { useId, useState } from "react";
import { useT } from "./i18n";

const pores = Array.from({ length: 46 }, (_, i) => { const side = i % 2 ? 1 : -1, r = (i * 37) % 23, a = i * 2.4; return [160 + side * (44 + Math.cos(a) * r * 0.8), 192 + Math.sin(a) * r * 0.85, 1.1 + (i % 3) * 0.35] as const; });
const nosePores = Array.from({ length: 12 }, (_, i) => [152 + (i % 4) * 5.4, 184 + Math.floor(i / 4) * 6, 1] as const);
const spots = [[112, 198, 5.5], [124, 216, 4], [207, 206, 5], [196, 186, 3.6], [141, 122, 4.4], [178, 116, 3.6], [160, 262, 4.2], [214, 222, 3.4]] as const;
const marks = [[104, 212, 5], [131, 200, 4], [217, 192, 4.6], [190, 220, 5], [150, 110, 3.6], [176, 258, 3.6]] as const;

/** Same person, same skin tone in both. "After" keeps some pores, spots and marks: skin isn't meant to look airbrushed. */
function Face({ after }: { after: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 320 320" className="block w-full" aria-hidden="true">
      <defs><clipPath id={id}><path d="M160 66c-52 0-80 38-80 92 0 64 34 124 80 124s80-60 80-124c0-54-28-92-80-92Z" /></clipPath></defs>
      <rect width="320" height="320" fill={after ? "#ffe59a" : "#e9e8f3"} />
      <path d="M160 34C92 34 60 82 60 152c0 62 6 118-6 168h212c-12-50-6-106-6-168 0-70-32-118-100-118Z" fill="#2a1b1a" />
      <path d="M132 260h56v44c18 6 34 9 46 16H86c12-7 28-10 46-16Z" fill="#a96a45" />
      <path d="M58 320c12-18 46-22 74-26 8 14 48 14 56 0 28 4 62 8 74 26Z" fill="#5b52d6" />
      <ellipse cx="80" cy="172" rx="11" ry="19" fill="#b87650" /><ellipse cx="240" cy="172" rx="11" ry="19" fill="#b87650" />
      <path d="M160 66c-52 0-80 38-80 92 0 64 34 124 80 124s80-60 80-124c0-54-28-92-80-92Z" fill="#c4835a" />
      <g clipPath={`url(#${id})`}>
        <ellipse cx="116" cy="204" rx="25" ry="20" fill="#d2694f" opacity={after ? 0.1 : 0.24} /><ellipse cx="204" cy="204" rx="25" ry="20" fill="#d2694f" opacity={after ? 0.1 : 0.24} />
        <g fill="#7c4527" opacity={after ? 0.22 : 0.6}>{[...pores, ...nosePores].filter((_, i) => !after || i % 3 === 0).map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
        <g fill="#8a4a30" opacity={after ? 0.22 : 0.5}>{marks.filter((_, i) => !after || i % 2 === 0).map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.8} />)}</g>
        {spots.filter((_, i) => !after || i === 3 || i === 7).map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r * 1.6} fill="#cf5a45" opacity=".35" /><circle cx={x} cy={y} r={r * 0.8} fill="#b9402f" /><circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.24} fill="#f3b9a0" /></g>)}
        {!after && <g fill="#fff" opacity=".3"><ellipse cx="160" cy="100" rx="30" ry="8" /><path d="M156 146h9l3 36h-14Z" /></g>}
      </g>
      <path d="M160 58c-44 0-76 22-82 88 22-8 48-28 62-54 18 30 58 48 102 54-6-66-38-88-82-88Z" fill="#2a1b1a" />
      <g fill="none" stroke="#2a1b1a" strokeWidth="5" strokeLinecap="round"><path d="M104 146q17-10 34-3" /><path d="M182 143q17-7 34 3" /></g>
      {[122, 198].map((x) => <g key={x}><path d={`M${x - 17} 167q17-15 34 0-17 12-34 0Z`} fill="#fff" /><circle cx={x} cy="166" r="7.2" fill="#3a2118" /><circle cx={x + 2.5} cy="163.5" r="2" fill="#fff" /><path d={`M${x - 18} 167q18-16 36 0`} fill="none" stroke="#2a1b1a" strokeWidth="3.4" strokeLinecap="round" /></g>)}
      <path d="M163 160q-3 24-10 36 7 8 18 1" fill="none" stroke="#8d5232" strokeWidth="3" strokeLinecap="round" />
      <path d="M136 232q12-8 24-3 12-5 24 3-24 20-48 0Z" fill="#a5443f" /><path d="M136 232q24 6 48 0" fill="none" stroke="#7c2f2c" strokeWidth="2" />
    </svg>
  );
}

export function FaceCompare() {
  const t = useT(), [at, setAt] = useState(50);
  return (
    <figure>
      <div className="relative overflow-hidden rounded-3xl has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#5b52d6]">
        <Face after />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}><Face after={false} /></div>
        <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-sm font-bold" style={{ opacity: at > 22 ? 1 : 0 }}>{t("Before")}</span>
        <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-1 text-sm font-bold" style={{ opacity: at < 78 ? 1 : 0 }}>{t("After")}</span>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${at}%` }}><span className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-content-center rounded-full bg-white font-bold shadow-md">↔</span></div>
        <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(+e.target.value)} aria-label={t("Slide to compare before and after")} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
      </div>
      <figcaption className="mt-3 text-base"><strong>{t("This is a drawing, not a real customer or a promised result.")}</strong> {t("It shows what people often hope for: fewer breakouts, fainter marks and less visible pores. Skin differs, and some won't change in 30 days.")}</figcaption>
    </figure>
  );
}
