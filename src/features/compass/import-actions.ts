"use server";

import { refresh } from "next/cache";
import { parseCompassExport } from "@/lib/compass/import";
import { requireOwner } from "@/server/owner";
import { importCompass, type ImportCounts } from "@/server/repositories/compass-import.repo";

export type ImportResult =
  { ok: true; counts: ImportCounts } | { ok: false; error: "file" | "format" };

/** Un export de l'artefact pèse quelques dizaines de kilo-octets : 2 Mo laissent de la marge. */
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Importe un export JSON de l'artefact « La Boussole du Fondateur ». Rejouable : les
 * éléments déjà importés sont mis à jour, sans doublon.
 */
export async function importCompassExport(
  _previous: ImportResult | null,
  formData: FormData,
): Promise<ImportResult> {
  await requireOwner();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false, error: "file" };
  }
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: "format" };
  }
  const data = parseCompassExport(json);
  if (!data) return { ok: false, error: "format" };
  const counts = await importCompass(data);
  refresh();
  return { ok: true, counts };
}
