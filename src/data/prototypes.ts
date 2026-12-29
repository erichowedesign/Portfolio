import { designSprint } from "@/data/prototypes/designSprint";

export type PrototypeFlow = { id: string; title: string; start: string };

/** Hotspot bounds in source pixels, the same space as the prototype's size. */
export type Hotspot = { x: number; y: number; width: number; height: number; target: string };

export type PrototypeScreen = {
  id: string;
  label: string;
  flow: string;
  hotspots: Hotspot[];
};

/** Screen images live in private/nike/<slug>/<screen id>.webp. */
export type Prototype = {
  slug: string;
  title: string;
  size: { width: number; height: number };
  flows: PrototypeFlow[];
  screens: PrototypeScreen[];
};

export const prototypes: Prototype[] = [designSprint];

export function getPrototype(slug: string): Prototype | undefined {
  return prototypes.find((prototype) => prototype.slug === slug);
}
