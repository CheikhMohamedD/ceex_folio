import { Link } from "@/i18n/link";

type FilterLinksProps = {
  label: string;
  items: ReadonlyArray<{ key: string; href: string; label: string; current: boolean }>;
};

/** Filtres d'une liste des Coulisses : de vrais liens, l'état est dans l'adresse. */
export function FilterLinks({ label, items }: FilterLinksProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              aria-current={item.current ? "true" : undefined}
              className="chip"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
