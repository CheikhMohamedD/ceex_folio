/** L'écu du niveau, tel que La Boussole le dessine. */
export function Shield({ level, size = 38 }: { level: number | string; size?: number }) {
  return (
    <span className="bouclier" style={{ width: size, height: Math.round(size * 1.1) }}>
      <svg viewBox="0 0 38 42" aria-hidden="true">
        <path
          d="M19 2 35 8v13c0 10-7 16.5-16 19C10 37.5 3 31 3 21V8z"
          fill="none"
          stroke="#efe3cb"
          strokeWidth="2"
        />
      </svg>
      <span>{level}</span>
    </span>
  );
}

type SegmentsProps = { value: number; of: number; count?: number };

/** Une barre en segments : `value` sur `of`, quatorze segments au plus. */
export function Segments({ value, of, count = 14 }: SegmentsProps) {
  const total = Math.max(1, Math.min(of || 1, count));
  const lit = of ? Math.round((value / of) * total) : 0;
  return (
    <span className="segs" aria-hidden="true">
      {Array.from({ length: total }, (_, index) => (
        <i key={index} className={index < lit ? "on" : undefined} />
      ))}
    </span>
  );
}
