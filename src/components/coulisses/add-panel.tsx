import type { ReactNode } from "react";
import { Icon } from "./icon";
import { Panel } from "./panel";

type AddPanelProps = {
  /** Le mot du bouton, après le « + ». */
  label: string;
  eyebrow: string;
  title: string;
  image?: string;
  closeLabel: string;
  wide?: boolean;
  /** Le même bouton, répété dans une liste vide : la touche N n'en ouvre qu'un. */
  repeated?: boolean;
  children: ReactNode;
};

/** Le bouton d'or « + », en haut du journal. Touche N. */
export function AddPanel({
  label,
  eyebrow,
  title,
  image,
  closeLabel,
  wide,
  repeated,
  children,
}: AddPanelProps) {
  return (
    <Panel
      trigger={
        <>
          <Icon name="plus" />
          {label}
        </>
      }
      triggerClass="btn or"
      // Le nom lu contient toujours le mot affiché (WCAG 2.5.3).
      triggerLabel={title.startsWith(label) ? title : `${label}\u00a0: ${title}`}
      shortcut={repeated ? undefined : "n"}
      hint={repeated ? undefined : title}
      eyebrow={eyebrow}
      title={title}
      image={image ? `/coulisses/boussole/images/${image}.webp` : undefined}
      closeLabel={closeLabel}
      wide={wide}
    >
      {children}
    </Panel>
  );
}

type EditPanelProps = Omit<AddPanelProps, "label"> & { label: string };

/** « Modifier », au pied de la fiche. Touche M. */
export function EditPanel({
  label,
  eyebrow,
  title,
  image,
  closeLabel,
  wide,
  children,
}: EditPanelProps) {
  return (
    <Panel
      trigger={label}
      shortcut="m"
      hint={label}
      eyebrow={eyebrow}
      title={title}
      image={image ? `/coulisses/boussole/images/${image}.webp` : undefined}
      closeLabel={closeLabel}
      wide={wide}
    >
      {children}
    </Panel>
  );
}
