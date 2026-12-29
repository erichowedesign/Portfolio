import type { Metadata } from "next";
import { SmartLineArtWorkspace } from "@/components/SmartLineArtWorkspace";
import { loadAirMax270 } from "@/data/smartLineArt";

export const metadata: Metadata = {
  title: "Smart Line Art prototype",
};

export default async function SmartLineArtPage() {
  return <SmartLineArtWorkspace shoe={await loadAirMax270()} />;
}
