import { cn } from "@/lib/cn";

type StatTilesProps = {
  label: string;
  items: ReadonlyArray<{ key: string; value: string | number; label: string; alert?: boolean }>;
};

/** Quatre chiffres en tête de page : ce qu'il faut voir avant la liste. */
export function StatTiles({ label, items }: StatTilesProps) {
  return (
    <dl aria-label={label} className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.key}
          className="flex flex-col-reverse gap-1 rounded-sheet border-[1.5px] border-ink bg-sheet px-4 py-3"
        >
          <dt className="text-sm text-ink-soft">{item.label}</dt>
          <dd className={cn("font-display text-card font-semibold", item.alert && "text-error")}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
