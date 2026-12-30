"use client";

import { useEffect, useRef } from "react";

const PROJECT = "designing-for-designers";

const TRAIL_IMAGES = [
  { file: "sla-grid-01.png", alt: "Air Max 270 React colorway illustration" },
  { file: "sla-grid-02.png", alt: "Air Max 270 React product photo" },
  { file: "sla-grid-03.png", alt: "Air Max 270 React illustrated colorway" },
  { file: "sla-grid-04.png", alt: "Air Max 270 React illustrated earth tone colorway" },
  { file: "sla-grid-05.png", alt: "Air Max 270 React tan product photo" },
  { file: "sla-grid-06.png", alt: "Air Max 270 React black product photo" },
  { file: "sla-grid-07.png", alt: "Air Max 270 React volt illustrated colorway" },
  { file: "sla-grid-08.png", alt: "Air Max 270 React purple illustrated colorway" },
  { file: "sla-grid-09.png", alt: "Air Max 270 React white product photo" },
] as const;

const POOL_SIZE = TRAIL_IMAGES.length * 2;
const THRESHOLD = 160;
const LAG = 0.07;
const MAX_PER_FRAME = 1;
const MOVE_DURATION = 0.65;
const FADE_DURATION = 0.7;

type Point = { x: number; y: number };

type TrailAnim = {
  el: HTMLElement;
  start: number;
  from: Point;
  to: Point;
  zIndex: number;
  mode: "classic" | "fade";
};

function media(file: string) {
  return `/nike/media/${PROJECT}/${file}`;
}

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

function power1Out(t: number) {
  return 1 - (1 - t) ** 2;
}

function power3Out(t: number) {
  return 1 - (1 - t) ** 4;
}

function applyTrailStyle(
  el: HTMLElement,
  x: number,
  y: number,
  scale: number,
  opacity: number,
  zIndex: number,
) {
  el.style.zIndex = String(zIndex);
  el.style.opacity = String(opacity);
  el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`;
}

export function SmartLineArtTrail() {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const nodes = [...stage.querySelectorAll<HTMLElement>("[data-trail-img]")];
    if (!nodes.length) return;

    for (const card of TRAIL_IMAGES) {
      const image = new window.Image();
      image.src = media(card.file);
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const anims = new Map<HTMLElement, TrailAnim>();

    let pointer: Point | null = null;
    let trailing: Point | null = null;
    let last: Point | null = null;
    let inside = false;
    let count = 0;
    let zIndex = 1;
    let frame = 0;
    let lastTime = performance.now();

    const contains = (clientX: number, clientY: number) => {
      const rect = stage.getBoundingClientRect();
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      );
    };

    const toLocal = (clientX: number, clientY: number): Point => {
      const rect = stage.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const reset = (clientX: number, clientY: number) => {
      pointer = { x: clientX, y: clientY };
      trailing = { ...pointer };
      last = { ...pointer };
    };

    const show = (at: Point) => {
      if (!pointer || !trailing) return;
      const el = nodes[count % nodes.length];
      count += 1;
      zIndex += 1;
      const to = toLocal(at.x, at.y);
      const lead = { x: pointer.x - trailing.x, y: pointer.y - trailing.y };
      anims.set(el, {
        el,
        start: performance.now(),
        from: reduceMotion.matches ? to : { x: to.x - lead.x, y: to.y - lead.y },
        to,
        zIndex,
        mode: reduceMotion.matches ? "fade" : "classic",
      });
    };

    const spawn = () => {
      if (!pointer || !last || !inside) return;
      const dx = pointer.x - last.x;
      const dy = pointer.y - last.y;
      let distance = Math.hypot(dx, dy);
      if (distance < THRESHOLD) return;

      const step = { x: (dx / distance) * THRESHOLD, y: (dy / distance) * THRESHOLD };
      for (let n = 0; distance >= THRESHOLD && n < MAX_PER_FRAME; n += 1) {
        last = { x: last.x + step.x, y: last.y + step.y };
        distance -= THRESHOLD;
        show(last);
      }
      if (distance >= THRESHOLD) last = { ...pointer };
    };

    const tick = (now: number) => {
      const dt = Math.min(2, (now - lastTime) / (1000 / 60));
      lastTime = now;

      if (pointer && trailing) {
        const follow = 1 - (1 - LAG) ** dt;
        trailing.x += (pointer.x - trailing.x) * follow;
        trailing.y += (pointer.y - trailing.y) * follow;
        if (inside) spawn();
        else last = { ...pointer };
      }

      for (const anim of anims.values()) {
        const elapsed = (now - anim.start) / 1000;
        if (anim.mode === "fade") {
          let opacity = 1;
          if (elapsed < 0.4) opacity = power1Out(elapsed / 0.4);
          else if (elapsed >= 0.7) opacity = 1 - power1Out(Math.min(1, (elapsed - 0.7) / 0.8));
          applyTrailStyle(anim.el, anim.to.x, anim.to.y, 1, opacity, anim.zIndex);
          if (elapsed >= 1.5) {
            applyTrailStyle(anim.el, anim.to.x, anim.to.y, 1, 0, anim.zIndex);
            anims.delete(anim.el);
          }
          continue;
        }

        if (elapsed < MOVE_DURATION) {
          const t = power1Out(elapsed / MOVE_DURATION);
          applyTrailStyle(
            anim.el,
            lerp(anim.from.x, anim.to.x, t),
            lerp(anim.from.y, anim.to.y, t),
            1,
            1,
            anim.zIndex,
          );
        } else {
          const t = power3Out(Math.min(1, (elapsed - MOVE_DURATION) / FADE_DURATION));
          applyTrailStyle(anim.el, anim.to.x, anim.to.y, lerp(1, 0.2, t), 1 - t, anim.zIndex);
          if (elapsed >= MOVE_DURATION + FADE_DURATION) {
            applyTrailStyle(anim.el, anim.to.x, anim.to.y, 0.2, 0, anim.zIndex);
            anims.delete(anim.el);
          }
        }
      }

      frame = requestAnimationFrame(tick);
    };

    const onPointer = (event: PointerEvent) => {
      const over = contains(event.clientX, event.clientY);
      if (!over) {
        inside = false;
        return;
      }
      if (!inside || !pointer) {
        inside = true;
        reset(event.clientX, event.clientY);
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
    };

    const onLeave = () => {
      inside = false;
    };

    stage.addEventListener("pointermove", onPointer);
    stage.addEventListener("pointerdown", onPointer);
    stage.addEventListener("pointerleave", onLeave);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", onPointer);
      stage.removeEventListener("pointerdown", onPointer);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="sla-trail relative -mx-4 -mb-4 h-[min(90vw,420px)] w-[calc(100%+2rem)] overflow-visible lg:absolute lg:bottom-0 lg:left-0 lg:top-[68.778%] lg:z-[7] lg:mx-0 lg:mb-0 lg:h-auto lg:w-full"
      aria-hidden
    >
      {Array.from({ length: POOL_SIZE }, (_, index) => {
        const card = TRAIL_IMAGES[index % TRAIL_IMAGES.length];
        return (
          <div
            key={`${card.file}-${index}`}
            data-trail-img
            className="pointer-events-none absolute left-0 top-0 w-[clamp(176px,24vw,340px)] overflow-hidden rounded-[12px] opacity-0 shadow-[8px_8px_40px_rgba(0,0,0,0.18)] will-change-transform"
          >
            <img src={media(card.file)} alt={card.alt} className="block h-auto w-full" draggable={false} />
          </div>
        );
      })}
    </div>
  );
}
