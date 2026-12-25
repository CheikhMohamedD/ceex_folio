import { getTranslations } from "next-intl/server";
import type { ToolName } from "@/content/craft-slugs";

/** Les outils d'un métier ou d'un projet, dans la langue de la page. */
export async function toolLabels(tools: readonly ToolName[]): Promise<string[]> {
  const t = await getTranslations("crafts.tool");
  return tools.map((tool) => ("name" in tool ? tool.name : t(tool.key)));
}
