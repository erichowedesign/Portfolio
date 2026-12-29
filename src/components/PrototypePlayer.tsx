"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Prototype, PrototypeFlow, PrototypeScreen } from "@/data/prototypes";

type Props = {
  prototype: Prototype;
  initialScreen: string;
  backHref: string;
};

const HINT_MS = 700;

function screenSrc(project: string, id: string) {
  return `/nike/media/${project}/${id}.webp`;
}

export function PrototypePlayer({ prototype, initialScreen, backHref }: Props) {
  const { slug: project, title, size, flows, screens } = prototype;
  const byId = useMemo(() => new Map(screens.map((screen) => [screen.id, screen])), [screens]);
  const [currentId, setCurrentId] = useState(byId.has(initialScreen) ? initialScreen : screens[0].id);
  const [hint, setHint] = useState(false);
  const [showHotspots, setShowHotspots] = useState(false);
  const [shiftHeld, setShiftHeld] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);
  const hintTimer = useRef<number | undefined>(undefined);

  const screen = byId.get(currentId) ?? screens[0];
  const index = screens.indexOf(screen);
  const flowIndex = flows.findIndex((flow) => flow.id === screen.flow);
  const nextFlow = flows[flowIndex + 1];
  const src = (id: string) => screenSrc(project, id);

  const go = useCallback(
    (id: string) => {
      if (!byId.has(id) || id === currentId) return;
      setCurrentId(id);
      setGridOpen(false);
      const url = new URL(window.location.href);
      url.searchParams.set("screen", id);
      window.history.pushState({ screen: id }, "", url);
    },
    [byId, currentId],
  );

  const step = useCallback(
    (delta: number) => {
      const target = screens[index + delta];
      if (target) go(target.id);
    },
    [go, index, screens],
  );

  useEffect(() => {
    const onPop = () => {
      const id = new URL(window.location.href).searchParams.get("screen");
      setCurrentId(id && byId.has(id) ? id : screens[0].id);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [byId, screens]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Shift") setShiftHeld(true);
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "Escape") setGridOpen(false);
      else if (event.key.toLowerCase() === "h") setShowHotspots((value) => !value);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") setShiftHeld(false);
    };
    const onBlur = () => setShiftHeld(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [step]);

  // Warm the screens one click away so navigation stays instant.
  useEffect(() => {
    const ids = new Set(screen.hotspots.map((hotspot) => hotspot.target));
    [screens[index - 1], screens[index + 1]].forEach((neighbor) => neighbor && ids.add(neighbor.id));
    ids.forEach((id) => {
      const image = new Image();
      image.src = screenSrc(project, id);
    });
  }, [project, screen, index, screens]);

  useEffect(() => () => window.clearTimeout(hintTimer.current), []);

  const flashHotspots = () => {
    window.clearTimeout(hintTimer.current);
    setHint(true);
    hintTimer.current = window.setTimeout(() => setHint(false), HINT_MS);
  };

  const hotspotsVisible = showHotspots || shiftHeld || hint;

  return (
    <div className="prototype-stage fixed inset-0 z-[60] flex flex-col bg-black font-inter text-gray-200">
      <div className="relative min-h-0 flex-1 [container-type:size]">
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="relative select-none"
            style={{
              width: `min(100cqw, calc(100cqh * ${size.width / size.height}))`,
              aspectRatio: `${size.width} / ${size.height}`,
            }}
            onClick={flashHotspots}
          >
            <img
              key={screen.id}
              src={src(screen.id)}
              alt={screen.label}
              draggable={false}
              className="absolute inset-0 h-full w-full"
            />
            {screen.hotspots.map((hotspot) => (
              <button
                key={`${hotspot.x}-${hotspot.y}-${hotspot.target}`}
                type="button"
                aria-label={`Go to ${byId.get(hotspot.target)?.label ?? hotspot.target}`}
                onClick={(event) => {
                  event.stopPropagation();
                  go(hotspot.target);
                }}
                className={`absolute cursor-pointer rounded-[4px] outline-none transition-opacity duration-300 focus-visible:opacity-100 ${
                  hotspotsVisible ? "opacity-100" : "opacity-0"
                } border-2 border-[#3d8eff] bg-[#3d8eff]/30`}
                style={{
                  left: `${(hotspot.x / size.width) * 100}%`,
                  top: `${(hotspot.y / size.height) * 100}%`,
                  width: `${(hotspot.width / size.width) * 100}%`,
                  height: `${(hotspot.height / size.height) * 100}%`,
                }}
              />
            ))}
          </div>
        </div>

        {screen.hotspots.length === 0 && nextFlow && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center">
            <button
              type="button"
              onClick={() => go(nextFlow.start)}
              className="pointer-events-auto rounded-full bg-gray-900/90 px-5 py-2.5 text-[13px] leading-[20px] text-gray-100 shadow-lg ring-1 ring-white/10 hover:bg-gray-800"
            >
              End of the {flows[flowIndex].title.toLowerCase()} flow. Continue as the{" "}
              {nextFlow.title.toLowerCase()} →
            </button>
          </div>
        )}

        {gridOpen && (
          <ScreenGrid
            size={size}
            flows={flows}
            screens={screens}
            currentId={screen.id}
            src={src}
            onSelect={go}
            onClose={() => setGridOpen(false)}
          />
        )}
      </div>

      <nav
        aria-label="Prototype controls"
        className="flex h-12 shrink-0 items-center gap-3 border-t border-white/10 bg-gray-950 px-3 text-[12px] leading-[16px] sm:px-4"
      >
        <Link href={backHref} className="rounded-full px-3 py-1.5 text-gray-400 hover:bg-white/10 hover:text-gray-100">
          ← Nike
        </Link>
        <span className="hidden font-black text-gray-100 md:inline">{title}</span>

        {flows.length > 1 && (
          <div role="group" aria-label="Flow" className="ml-1 hidden rounded-full bg-white/5 p-0.5 sm:flex">
            {flows.map((flow) => (
              <button
                key={flow.id}
                type="button"
                aria-pressed={flow.id === screen.flow}
                onClick={() => go(flow.start)}
                className={`rounded-full px-3 py-1 ${
                  flow.id === screen.flow ? "bg-white/15 text-gray-50" : "text-gray-400 hover:text-gray-100"
                }`}
              >
                {flow.title}
              </button>
            ))}
          </div>
        )}

        <div className="ml-auto flex items-center gap-1">
          <span className="mr-2 hidden tabular-nums text-gray-400 lg:inline">
            {screen.label}
            <span className="ml-2 text-gray-600">
              {index + 1} / {screens.length}
            </span>
          </span>
          <ToolbarButton label="Previous screen" onClick={() => step(-1)} disabled={index === 0}>
            ‹
          </ToolbarButton>
          <ToolbarButton label="Next screen" onClick={() => step(1)} disabled={index === screens.length - 1}>
            ›
          </ToolbarButton>
          <ToolbarButton
            label="Show hotspots (H, or hold Shift)"
            onClick={() => setShowHotspots((value) => !value)}
            pressed={showHotspots}
          >
            <span className="inline-block h-3 w-3 rounded-[3px] border-[1.5px] border-current" />
          </ToolbarButton>
          <ToolbarButton label="All screens" onClick={() => setGridOpen((value) => !value)} pressed={gridOpen}>
            <span className="grid grid-cols-2 gap-[2px]">
              {[0, 1, 2, 3].map((cell) => (
                <span key={cell} className="h-[5px] w-[5px] rounded-[1px] bg-current" />
              ))}
            </span>
          </ToolbarButton>
        </div>
      </nav>
    </div>
  );
}

function ToolbarButton({
  label,
  onClick,
  disabled,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-full text-[18px] leading-none disabled:opacity-30 ${
        pressed ? "bg-white/15 text-gray-50" : "text-gray-400 hover:bg-white/10 hover:text-gray-100"
      }`}
    >
      {children}
    </button>
  );
}

function ScreenGrid({
  size,
  flows,
  screens,
  currentId,
  src,
  onSelect,
  onClose,
}: {
  size: Prototype["size"];
  flows: PrototypeFlow[];
  screens: PrototypeScreen[];
  currentId: string;
  src: (id: string) => string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-label="All screens"
      className="absolute inset-0 overflow-y-auto bg-black/90 px-6 py-8 backdrop-blur-sm sm:px-10"
      onClick={onClose}
    >
      {flows.map((flow) => (
        <section key={flow.id} className="mx-auto mb-10 max-w-[1600px]">
          {flows.length > 1 && (
            <h2 className="mb-4 text-[13px] font-black uppercase tracking-[0.08em] text-gray-400">{flow.title}</h2>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {screens
              .filter((screen) => screen.flow === flow.id)
              .map((screen) => (
                <button
                  key={screen.id}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(screen.id);
                  }}
                  className="group text-left"
                >
                  <img
                    src={src(screen.id)}
                    alt=""
                    loading="lazy"
                    className={`w-full rounded-[6px] ring-2 transition ${
                      screen.id === currentId ? "ring-[#3d8eff]" : "ring-transparent group-hover:ring-white/40"
                    }`}
                    style={{ aspectRatio: `${size.width} / ${size.height}` }}
                  />
                  <span className="mt-2 block text-[12px] leading-[16px] text-gray-400 group-hover:text-gray-100">
                    {screen.label}
                  </span>
                </button>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
