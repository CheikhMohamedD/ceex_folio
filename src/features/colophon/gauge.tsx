/** Une barre de vie : la part remplie en or, le chiffre à côté dit la même chose. */
export function Gauge({ value }: { value: number }) {
  return (
    <span className="jauge" aria-hidden>
      <i style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}
