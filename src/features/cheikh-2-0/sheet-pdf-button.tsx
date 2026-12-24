"use client";

import { useTransition } from "react";
import { announce } from "@/components/coulisses/toast";
import type { FramingPdfData } from "@/lib/pdf/framing";

type SheetPdfButtonProps = {
  data: FramingPdfData;
  fileName: string;
  label: string;
  pendingLabel: string;
  failedLabel: string;
};

/** Retélécharge le dossier d'une fiche ; jsPDF n'arrive qu'au clic. */
export function SheetPdfButton({
  data,
  fileName,
  label,
  pendingLabel,
  failedLabel,
}: SheetPdfButtonProps) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn or"
      disabled={pending}
      data-key="a"
      data-hint={label}
      onClick={() =>
        start(async () => {
          try {
            const { downloadFramingPdf } = await import("@/lib/pdf/framing");
            await downloadFramingPdf(data, fileName);
          } catch {
            announce(failedLabel);
          }
        })
      }
    >
      <kbd aria-hidden="true">A</kbd>
      {pending ? pendingLabel : label}
    </button>
  );
}
