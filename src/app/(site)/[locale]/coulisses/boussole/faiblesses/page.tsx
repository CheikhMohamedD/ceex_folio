import type { Metadata } from "next";
import { CompassContentPage, contentPageTitle } from "@/features/compass/content-page";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: await contentPageTitle("faiblesses") };
}

export default function Page() {
  return <CompassContentPage page="faiblesses" />;
}
