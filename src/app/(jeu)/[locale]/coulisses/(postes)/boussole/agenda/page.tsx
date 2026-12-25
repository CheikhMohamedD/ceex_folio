import type { Metadata } from "next";
import { CompassContentPage, contentPageTitle } from "@/features/compass/content-page";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: await contentPageTitle("agenda") };
}

export default async function AgendaPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/agenda">) {
  return <CompassContentPage page="agenda" params={await searchParams} />;
}
