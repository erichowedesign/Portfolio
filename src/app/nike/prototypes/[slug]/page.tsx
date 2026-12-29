import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrototypePlayer } from "@/components/PrototypePlayer";
import { getPrototype, prototypes } from "@/data/prototypes";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ screen?: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return prototypes.map((prototype) => ({ slug: prototype.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const prototype = getPrototype((await params).slug);
  return { title: prototype ? `${prototype.title} prototype` : "Prototype not found" };
}

export default async function PrototypePage({ params, searchParams }: Props) {
  const prototype = getPrototype((await params).slug);
  if (!prototype) notFound();
  const { screen } = await searchParams;

  return (
    <PrototypePlayer
      prototype={prototype}
      initialScreen={screen ?? prototype.flows[0].start}
      backHref="/nike"
    />
  );
}
