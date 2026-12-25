import type { Metadata } from "next";
import { CompassContentPage, contentPageTitle } from "@/features/compass/content-page";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: await contentPageTitle("plans") };
}

export default async function PlansPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/plans">) {
  return <CompassContentPage page="plans" params={await searchParams} />;
}
