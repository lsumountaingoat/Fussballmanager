interface Props { seed: string; primary: string; secondary: string; label: string; size?: number; title?: string }

/** Wappen aus Vereinsfarben und Seed. Form und Muster sind erfunden und bleiben für einen Verein immer gleich. */
export function Crest({ seed, primary, secondary, label, size = 64, title }: Props) {
  let h = 7;
  for (const c of seed) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  const shape = ['M8 6H92V58C92 84 70 98 50 106C30 98 8 84 8 58Z', 'M50 4L94 18V62C94 86 70 100 50 106C30 100 6 86 6 62V18Z', 'M50 5A48 50 0 1 1 49.9 5Z'][h % 3]!;
  const pattern = (h >>> 4) % 5;
  const id = `crest-${h}`;
  return (
    <svg viewBox="0 0 100 110" width={size} height={size * 1.1} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <clipPath id={id}><path d={shape} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="100" height="110" fill={primary} />
        {pattern === 0 && <rect x="50" width="50" height="110" fill={secondary} />}
        {pattern === 1 && [1, 3, 5].map((i) => <rect key={i} x={i * 14.3} width="14.3" height="110" fill={secondary} />)}
        {pattern === 2 && <path d="M-10 70L110 10V40L-10 100Z" fill={secondary} />}
        {pattern === 3 && <path d="M0 40L50 68L100 40V66L50 94L0 66Z" fill={secondary} />}
        {pattern === 4 && <rect y="38" width="100" height="34" fill={secondary} />}
        <rect x="14" y="40" width="72" height="30" rx="5" fill="#10141c" />
        <text x="50" y="62.5" textAnchor="middle" fontSize="22" fontWeight="800" fill="#f4f6fa" fontFamily="'Manrope Variable', sans-serif">{label}</text>
      </g>
      <path d={shape} fill="none" stroke={secondary} strokeWidth="5" />
      <path d={shape} fill="none" stroke="#10141c" strokeOpacity=".5" strokeWidth="1.5" />
    </svg>
  );
}
