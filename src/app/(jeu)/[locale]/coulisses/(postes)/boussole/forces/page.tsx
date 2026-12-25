import type { Metadata } from "next";
import { CompassContentPage, contentPageTitle } from "@/features/compass/content-page";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: await contentPageTitle("forces") };
}

export default async function ForcesPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/forces">) {
  return <CompassContentPage page="forces" params={await searchParams} />;
}
