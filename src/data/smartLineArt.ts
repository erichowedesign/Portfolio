import { readFile } from "node:fs/promises";
import path from "node:path";

export type ColorSwatch = { hex: string; code?: string; name?: string };

export type ShoePart = {
  id: string;
  name: string;
  /** "stroke" parts are stitching, colored by their outline instead of their fill. */
  kind: "fill" | "stroke" | "gradient";
  markup: string;
  color: ColorSwatch;
  material: { code: string; name: string; thumbnail: string } | null;
};

export type ShoeModel = {
  model: { name: string; season: string };
  /** Bounds of the drawn shoe inside the original 792 × 612 artboard. */
  viewBox: [number, number, number, number];
  parts: ShoePart[];
  wireframe: string;
  gradient: { x1: string; y1: string; x2: string; y2: string; stops: [number, string][] };
  palette: ColorSwatch[];
  swoosh: { path: string; width: number; height: number };
  angles: { id: string; label: string; width: number; height: number; src: string }[];
};

/** Nike line art stays out of the public bundle; only the gated page reads it. */
export async function loadAirMax270(): Promise<ShoeModel> {
  const file = path.join(process.cwd(), "private/nike/smart-line-art/air-max-270.json");
  return JSON.parse(await readFile(file, "utf8"));
}
