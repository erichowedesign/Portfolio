import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getPrototype } from "@/data/prototypes";

const DESIGNERS = new Set([
  "cover.png",
  "dark-cover.png",
  "swoosh.svg",
  "shoe-01.png",
  "shoe-02.png",
  "shoe-03.png",
  "shoe-04.png",
  "shoe-05.png",
  "shoe-06.png",
  "shoe-07.png",
  "shoe-08.png",
  "shoe-09.png",
  "shoe-card-pink.png",
  "shoe-card-purple.png",
  "hero-tl.png",
  "hero-tm.png",
  "hero-tr.png",
  "hero-ml.png",
  "hero-mc.png",
  "hero-mr.png",
  "hero-bl.png",
  "hero-bm.png",
  "hero-br.png",
  "hero-mask-tl.svg",
  "hero-mask-tr.svg",
  "hero-mask-bm.svg",
  "challenge-illustrator.png",
  "challenge-spreadsheets.png",
  "hours-model-shoe.png",
  "role-mvp.png",
  "role-implement.png",
  "role-future.png",
  "star.svg",
  "creative-main.png",
  "creative-26.png",
  "creative-27.png",
  "creative-11.png",
  "creative-08.png",
  "creative-09.png",
  "dot-red.svg",
  "dot-yellow.svg",
  "dot-green.svg",
  "dot-red-lg.svg",
  "dot-yellow-lg.svg",
  "dot-green-lg.svg",
  "community-lines.svg",
  "community-material.svg",
  "community-ops.svg",
  "community-color.svg",
  "community-dev.svg",
  "community-center.svg",
  "spotlight-20.png",
  "spotlight-21.png",
  "spotlight-22.png",
  "spotlight-23.png",
  "spotlight-artboard.png",
  "ellipse-cad.svg",
  "ellipse-capture.svg",
  "ellipse-browse.svg",
  "gate-flags.png",
  "gate-shoe-base.png",
  "gate-shoe-detail.png",
  "impact-display.png",
  "impact-screen.png",
  "impact-hours.mp4",
  "impact-hours.webm",
  "clap-1.svg",
  "clap-2.svg",
  "clap-3.svg",
  "clap-4.svg",
  "clap-5.svg",
  "clap-6.svg",
  "protect-left.svg",
  "protect-right.svg",
  "sla-airmax97.png",
  "sla-airmax95.png",
  "sla-airmax90.png",
  "sla-airmaxplus.png",
  "sla-react.png",
  "sla-prototype.mp4",
  "sla-grid-01.png",
  "sla-grid-02.png",
  "sla-grid-03.png",
  "sla-grid-04.png",
  "sla-grid-05.png",
  "sla-grid-06.png",
  "sla-grid-07.png",
  "sla-grid-08.png",
  "sla-grid-09.png",
]);

type Params = { params: Promise<{ project: string; file: string }> };

export async function GET(request: Request, { params }: Params) {
  const { project, file } = await params;
  const filePath = resolveFile(project, file);
  if (!filePath) return new NextResponse("Not found", { status: 404 });

  const body = await readFile(filePath).catch(() => null);
  if (!body) return new NextResponse("Not found", { status: 404 });

  const type = contentType(file);
  const range = request.headers.get("range");
  if (range && type.startsWith("video/")) {
    return rangeResponse(body, range, type);
  }

  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, no-store",
      "Accept-Ranges": type.startsWith("video/") ? "bytes" : "none",
    },
  });
}

function contentType(file: string) {
  if (file.endsWith(".webp")) return "image/webp";
  if (file.endsWith(".svg")) return "image/svg+xml";
  if (file.endsWith(".mp4")) return "video/mp4";
  if (file.endsWith(".webm")) return "video/webm";
  return "image/png";
}

function rangeResponse(body: Buffer, range: string, type: string) {
  const size = body.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) {
    return new NextResponse("Range Not Satisfiable", {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }

  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Number(match[2]) : size - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
    return new NextResponse("Range Not Satisfiable", {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }

  const chunk = body.subarray(start, Math.min(end, size - 1) + 1);
  return new NextResponse(new Uint8Array(chunk), {
    status: 206,
    headers: {
      "Content-Type": type,
      "Content-Length": String(chunk.byteLength),
      "Content-Range": `bytes ${start}-${start + chunk.byteLength - 1}/${size}`,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
    },
  });
}

function resolveFile(project: string, file: string): string | null {
  const root = path.join(process.cwd(), "private/nike", project);
  if (project === "designing-for-designers") {
    return DESIGNERS.has(file) ? path.join(root, file) : null;
  }
  const screens = getPrototype(project)?.screens ?? [];
  return screens.some((screen) => `${screen.id}.webp` === file) ? path.join(root, file) : null;
}
