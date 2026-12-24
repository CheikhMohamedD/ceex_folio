import type { Metadata } from "next";
import { CompassContentPage, contentPageTitle } from "@/features/compass/content-page";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: await contentPageTitle("faiblesses") };
}

export default async function FaiblessesPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/faiblesses">) {
  return <CompassContentPage page="faiblesses" params={await searchParams} />;
}
