import type { ReactNode } from "react";
import type { ActionResult } from "@/lib/coulisses/action-result";
import { Panel } from "./panel";
import { ConfirmForm } from "./confirm-form";

type DeletePanelProps = {
  id: string;
  /** Ce qui disparaît : son nom fait le titre de la question. */
  name: string;
  copy: DeleteCopy;
  text?: string;
  action: (formData: FormData) => Promise<ActionResult | void>;
  trigger?: ReactNode;
  className?: string;
};
export type DeleteCopy = {
  trigger: string;
  eyebrow: string;
  text: string;
  confirm: string;
  cancel: string;
  pending: string;
  done: string;
  close: string;
  failed: string;
};

/** Supprimer : une question, puis le geste. */
export function DeletePanel({
  id,
  name,
  copy,
  text,
  action,
  trigger,
  className,
}: DeletePanelProps) {
  return (
    <Panel
      trigger={trigger ?? copy.trigger}
      triggerClass={className ?? "btn"}
      eyebrow={copy.eyebrow}
      title={name}
      closeLabel={copy.close}
    >
      <ConfirmForm id={id} copy={copy} text={text ?? copy.text} action={action} />
    </Panel>
  );
}
