import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { categoryClass, type Category } from "@/lib/design/categories";
import { IconBadge } from "./icon-badge";

type SignatureProps = {
  icon: LucideIcon;
  title: ReactNode;
  detail?: ReactNode;
  category?: Category | "ink";
  className?: string;
};

/** Signature de pied de feuille : pastille, intitulé et une ligne en couleur. */
export function Signature({ icon, title, detail, category, className }: SignatureProps) {
  return (
    <div
      className={clsx(
        categoryClass(category),
        "flex items-center gap-3.5 border-t border-dotted border-ink-soft pt-4",
        className,
      )}
    >
      <IconBadge icon={icon} tone="category" />
      <div className="flex flex-col gap-0.5">
        <span className="meta">{title}</span>
        {detail ? <span className="text-sm text-(--cat)">{detail}</span> : null}
      </div>
    </div>
  );
}
