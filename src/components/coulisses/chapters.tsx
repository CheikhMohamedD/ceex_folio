import Link from "next/link";
import type { Route } from "next";
import { Icon, type CoulissesIcon } from "./icon";
import { InView } from "./in-view";

export type Chapter = {
  key: string;
  href: string;
  icon: CoulissesIcon;
  label: string;
  /** À droite : un compte, ou « fait / total ». */
  count?: string;
  /** Losange ocre : quelque chose attend ici. */
  waiting?: boolean;
};

type ChaptersProps = { label: string; current: string; items: readonly Chapter[] };

/** Les chapitres du journal : une colonne sur ordinateur, une bande qui défile au téléphone. */
export function Chapters({ label, current, items }: ChaptersProps) {
  return (
    <nav className="chap pan" aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href as Route}
          aria-current={item.key === current ? "page" : undefined}
        >
          <Icon name={item.icon} />
          <span>{item.label}</span>
          <small>
            {item.waiting ? <i className="pt" aria-hidden="true" /> : null}
            {item.count}
          </small>
        </Link>
      ))}
      <InView current={current} />
    </nav>
  );
}

type TabsProps = {
  label: string;
  items: ReadonlyArray<{
    key: string;
    href: string;
    label: string;
    count?: number;
    current: boolean;
  }>;
};

/** Les onglets du journal : de vrais liens, l'état est dans l'adresse. */
export function Tabs({ label, items }: TabsProps) {
  return (
    <nav className="onglets" aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href as Route}
          aria-current={item.current ? "true" : undefined}
        >
          {item.label}
          {item.count === undefined ? null : <b>{item.count}</b>}
        </Link>
      ))}
      <InView current={items.find((item) => item.current)?.key ?? ""} />
    </nav>
  );
}
