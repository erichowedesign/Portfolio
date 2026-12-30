"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { ColorSwatch, ShoeModel, ShoePart } from "@/data/smartLineArt";

type Props = {
  shoe: ShoeModel;
  embedded?: boolean;
};

type Colors = Record<string, ColorSwatch>;

/** The design frame; every position below is in these pixels and the frame scales to fit. */
const FRAME = { width: 1920, height: 1080 };
const SHOE = { x: 540, y: 250, width: 1000, height: 546 };
const ICON_SCALE = 1.3;
const ANGLE_SCALE = 1.25;
const HIGHLIGHT = "#43FF9F";
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 4;
const ZOOM_STEP = 1.25;
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const ANGLE_X = [12, 99, 159, 222, 282];
const VIEW_KEY = "smart-line-art:view";

type View = { zoom: number; x: number; y: number };
const DEFAULT_VIEW: View = { zoom: 1, x: 0, y: 0 };

export function SmartLineArtWorkspace({ shoe, embedded = false }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const initialColors = useMemo(
    () => Object.fromEntries(shoe.parts.map((part) => [part.id, part.color])) as Colors,
    [shoe.parts],
  );
  const [colors, setColors] = useState<Colors>(initialColors);
  const [undoStack, setUndoStack] = useState<Colors[]>([]);
  const [redoStack, setRedoStack] = useState<Colors[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showAllParts, setShowAllParts] = useState(true);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const frame = useFrameFit(embedded, stageRef);

  const selected = shoe.parts.find((part) => part.id === selectedId) ?? null;

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    setShowAllParts(!id);
    if (id) {
      window.clearTimeout(noticeTimer.current);
      setNotice(null);
    }
  }, []);

  const applyColor = (swatch: ColorSwatch) => {
    if (!selected) {
      window.clearTimeout(noticeTimer.current);
      setNotice("Select a part on the shoe first");
      noticeTimer.current = window.setTimeout(() => setNotice(null), 2000);
      return;
    }
    if (colors[selected.id].hex === swatch.hex && colors[selected.id].code === swatch.code) return;
    setUndoStack((stack) => [...stack, colors]);
    setRedoStack([]);
    setColors({ ...colors, [selected.id]: swatch });
  };

  const undo = useCallback(() => {
    if (!undoStack.length) return;
    setRedoStack((stack) => [...stack, colors]);
    setColors(undoStack[undoStack.length - 1]);
    setUndoStack((stack) => stack.slice(0, -1));
  }, [colors, undoStack]);

  const redo = useCallback(() => {
    if (!redoStack.length) return;
    setUndoStack((stack) => [...stack, colors]);
    setColors(redoStack[redoStack.length - 1]);
    setRedoStack((stack) => stack.slice(0, -1));
  }, [colors, redoStack]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "Escape") select(null);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo, select]);

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  return (
    <div
      ref={stageRef}
      className={
        embedded
          ? "relative h-full w-full overflow-hidden bg-white text-[#111111] antialiased"
          : "prototype-stage fixed inset-0 z-[60] overflow-hidden bg-white text-[#111111] antialiased"
      }
    >
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          width: frame?.width ?? FRAME.width,
          height: FRAME.height,
          fontFamily: FONT,
          transform: `translate(-50%, -50%) scale(${frame?.scale ?? 1})`,
          visibility: frame === null ? "hidden" : undefined,
        }}
      >
        <Canvas
          shoe={shoe}
          colors={colors}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onHover={setHoveredId}
          onSelect={select}
          stageWidth={frame?.width ?? FRAME.width}
          embedded={embedded}
        />

        <svg
          viewBox={`0 0 ${shoe.swoosh.width} ${shoe.swoosh.height}`}
          width={shoe.swoosh.width * 1.5}
          height={shoe.swoosh.height * 1.5}
          className="absolute left-[60px] top-[60px]"
          role="img"
          aria-label="Nike"
        >
          <path d={shoe.swoosh.path} fill="#000000" />
        </svg>

        <header className="absolute left-[60px] top-[128px] w-[420px]">
          <h1 className="text-[28px] font-bold leading-[34px] text-[#111111]">{shoe.model.name}</h1>
          <p className="mt-[6px] text-[20px] leading-[24px] text-[#8D8D8D]">{shoe.model.season}</p>
        </header>

        <PartsPanel
          parts={shoe.parts}
          colors={colors}
          selected={selected}
          showAll={showAllParts}
          onToggleShowAll={() => setShowAllParts((value) => !value)}
          onSelect={select}
        />

        <ColorPanel
          palette={shoe.palette}
          current={selected ? colors[selected.id] : null}
          query={query}
          onQuery={setQuery}
          notice={notice}
          onPick={applyColor}
        />
      </div>
    </div>
  );
}

/** Scales the frame to fit, then widens it to the window so the side panels stay on the edges. */
function useFrameFit(embedded: boolean, stageRef: RefObject<HTMLDivElement | null>) {
  const [fit, setFit] = useState<{ scale: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const update = () => {
      const stage = stageRef.current;
      const width = embedded && stage ? stage.clientWidth : window.innerWidth;
      const height = embedded && stage ? stage.clientHeight : window.innerHeight;
      if (width <= 0 || height <= 0) return;
      const scale = Math.min(width / FRAME.width, height / FRAME.height);
      setFit({ scale, width: width / scale });
    };
    update();
    window.addEventListener("resize", update);
    const stage = stageRef.current;
    const observer = embedded && stage ? new ResizeObserver(update) : null;
    if (stage && observer) observer.observe(stage);
    return () => {
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [embedded, stageRef]);
  return fit;
}

function PartsPanel({
  parts,
  colors,
  selected,
  showAll,
  onToggleShowAll,
  onSelect,
}: {
  parts: ShoePart[];
  colors: Colors;
  selected: ShoePart | null;
  showAll: boolean;
  onToggleShowAll: () => void;
  onSelect: (id: string) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selected || !showAll) return;
    listRef.current
      ?.querySelector(`[data-part="${selected.id}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected, showAll]);

  const toggle = (
    <button
      type="button"
      onClick={onToggleShowAll}
      className={`${showAll ? "absolute bottom-0 left-0 text-[#8D8D8D]" : "mt-[48px] block text-[#AAAAAA]"} text-[18px] font-light italic leading-[22px] hover:text-[#111111]`}
    >
      {showAll ? "Hide Parts" : "show all"}
    </button>
  );

  return (
    <section aria-label="Parts" className="absolute left-[60px] top-[240px] h-[780px] w-[420px]">
      {showAll ? (
        <ScrollArea
          ref={listRef}
          className="absolute left-0 top-0 h-[730px] w-[420px]"
          thumb={{ left: 412, width: 8, height: 200, radius: 4 }}
        >
          <ul className="w-[386px] pb-[8px]">
            {parts.map((part, index) => (
              <li key={part.id} data-part={part.id} className={index > 0 ? "mt-[32px]" : undefined}>
                <PartEntry part={part} color={colors[part.id]} active={part.id === selected?.id} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        </ScrollArea>
      ) : selected ? (
        <PartEntry part={selected} color={colors[selected.id]} active onSelect={onSelect} />
      ) : (
        <div>
          <p className="text-[22px] font-bold leading-[26px] text-[#CCCCCC]">Select Part</p>
          <EmptyRow label="No Color Applied" className="mt-[16px]" />
          <EmptyRow label="No Material Applied" className="mt-[14px]" />
        </div>
      )}
      {toggle}
    </section>
  );
}

function PartEntry({
  part,
  color,
  active,
  onSelect,
}: {
  part: ShoePart;
  color: ColorSwatch;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="relative">
      {active && (
        <span
          aria-hidden
          className="absolute -left-[20px] top-0 h-[26px] w-[4px] rounded-full"
          style={{ background: HIGHLIGHT }}
        />
      )}
      <button
        type="button"
        aria-pressed={active}
        onClick={() => onSelect(part.id)}
        className="block text-left text-[22px] font-bold leading-[26px] text-[#111111] hover:underline"
      >
        {part.name}
      </button>
      <div className="mt-[16px] flex h-[30px] items-center text-[20px] leading-[24px] text-[#6F6F6F]">
        <span
          className="h-[30px] w-[30px] shrink-0 rounded-full"
          style={{ background: color.hex, boxShadow: isLight(color.hex) ? "inset 0 0 0 1px #E5E5E5" : undefined }}
        />
        <span className="ml-[14px] w-[96px] shrink-0 tabular-nums">{color.code ?? color.hex}</span>
        {color.name ? <span>{color.name}</span> : <span className="italic text-[#AAAAAA]">Unnamed color</span>}
      </div>
      {part.material ? (
        <div className="mt-[14px] flex items-start text-[20px] leading-[30px] text-[#6F6F6F]">
          <span className="h-[30px] w-[30px] shrink-0 overflow-hidden rounded-full bg-[#A3A3A3]">
            {part.material.thumbnail && (
              <img src={part.material.thumbnail} alt="" className="h-full w-full object-cover" />
            )}
          </span>
          <span className="ml-[14px] w-[96px] shrink-0 tabular-nums">{part.material.code}</span>
          <span className="min-w-0 flex-1">{part.material.name}</span>
        </div>
      ) : (
        <EmptyRow label="No Material Applied" className="mt-[14px]" />
      )}
    </div>
  );
}

function EmptyRow({ label, className }: { label: string; className?: string }) {
  return (
    <div className={`flex h-[30px] items-center text-[20px] italic leading-[24px] text-[#AAAAAA] ${className ?? ""}`}>
      <span className="h-[30px] w-[30px] shrink-0 rounded-full border border-[#E5E5E5]" />
      <span className="ml-[14px]">{label}</span>
    </div>
  );
}

type Thumb = { left: number; top?: number; width: number; height: number; radius: number };

/** Native scrolling with the design's fixed-size thumb in place of the system scrollbar. */
function ScrollArea({
  ref,
  className,
  thumb,
  children,
}: {
  ref?: React.Ref<HTMLDivElement>;
  className: string;
  thumb: Thumb;
  children: React.ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ ratio: 0, scrollable: false, track: 0 });
  const drag = useRef<{ y: number; scrollTop: number } | null>(null);

  const measure = useCallback(() => {
    const el = viewport.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setState({ ratio: max > 0 ? el.scrollTop / max : 0, scrollable: max > 1, track: el.clientHeight });
  }, []);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  const setRefs = (node: HTMLDivElement | null) => {
    viewport.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) (ref as React.RefObject<HTMLDivElement | null>).current = node;
  };

  const top = thumb.top ?? 0;
  const travel = Math.max(0, state.track - top - thumb.height);

  return (
    <div className={className}>
      <div
        ref={setRefs}
        onScroll={measure}
        className="h-full w-full overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {state.scrollable && (
        <div
          aria-hidden
          className="absolute cursor-grab bg-[#E5E5E5] active:cursor-grabbing"
          style={{
            left: thumb.left,
            top: top + state.ratio * travel,
            width: thumb.width,
            height: thumb.height,
            borderRadius: thumb.radius,
          }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { y: event.clientY, scrollTop: viewport.current?.scrollTop ?? 0 };
          }}
          onPointerMove={(event) => {
            const el = viewport.current;
            if (!drag.current || !el || travel === 0) return;
            const frameScale = el.getBoundingClientRect().height / el.clientHeight;
            const dy = (event.clientY - drag.current.y) / frameScale;
            el.scrollTop = drag.current.scrollTop + (dy / travel) * (el.scrollHeight - el.clientHeight);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      )}
    </div>
  );
}

function Canvas({
  shoe,
  colors,
  selectedId,
  hoveredId,
  onHover,
  onSelect,
  stageWidth,
  embedded,
}: {
  shoe: ShoeModel;
  colors: Colors;
  selectedId: string | null;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  stageWidth: number;
  embedded: boolean;
}) {
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const { zoom } = view;
  const [pxPerUnit, setPxPerUnit] = useState(1);
  const svgRef = useRef<SVGSVGElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const [vbX, vbY, vbWidth, vbHeight] = shoe.viewBox;

  const clip = { left: 500, top: 0, right: stageWidth - 380, bottom: 870 };
  const center = (clip.left + clip.right) / 2;
  const shoeBox = { left: center - SHOE.width / 2 - clip.left, top: SHOE.y - clip.top };
  const shoeCenter = { x: shoeBox.left + SHOE.width / 2, y: shoeBox.top + SHOE.height / 2 };

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(VIEW_KEY) ?? "null");
      if (saved && typeof saved.zoom === "number") setView({ ...saved, zoom: clampZoom(saved.zoom) });
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, JSON.stringify(view));
  }, [view]);

  useEffect(() => {
    const el = clipRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      const zooming = event.ctrlKey || event.metaKey;
      if (embedded && !zooming) return;
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const frameScale = rect.width / el.offsetWidth;
      if (zooming) {
        const mx = (event.clientX - rect.left) / frameScale - shoeCenter.x;
        const my = (event.clientY - rect.top) / frameScale - shoeCenter.y;
        setView((current) => {
          const next = clampZoom(current.zoom * Math.exp(-event.deltaY * 0.01));
          const ratio = next / current.zoom;
          return { zoom: next, x: mx - (mx - current.x) * ratio, y: my - (my - current.y) * ratio };
        });
      } else {
        setView((current) => ({
          ...current,
          x: current.x - event.deltaX / frameScale,
          y: current.y - event.deltaY / frameScale,
        }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [embedded, shoeCenter.x, shoeCenter.y]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const update = () => setPxPerUnit(svg.getBoundingClientRect().width / zoomOf(svg) / vbWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [vbWidth]);

  const zoomBy = (factor: number) =>
    setView((current) => {
      const next = clampZoom(current.zoom * factor);
      const ratio = next / current.zoom;
      return { zoom: next, x: current.x * ratio, y: current.y * ratio };
    });
  const isDefault = view.zoom === 1 && view.x === 0 && view.y === 0;

  const onPointerDown = (event: React.PointerEvent) => {
    drag.current = { x: event.clientX, y: event.clientY, panX: view.x, panY: view.y, moved: false };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    const frameScale = event.currentTarget.getBoundingClientRect().width / event.currentTarget.offsetWidth;
    const dx = (event.clientX - start.x) / frameScale;
    const dy = (event.clientY - start.y) / frameScale;
    if (!start.moved && Math.hypot(dx, dy) < 4) return;
    if (!start.moved) event.currentTarget.setPointerCapture(event.pointerId);
    start.moved = true;
    setView((current) => ({ ...current, x: start.panX + dx, y: start.panY + dy }));
  };
  const endDrag = () => {
    window.setTimeout(() => (drag.current = null));
  };
  const wasDrag = () => drag.current?.moved === true;

  const outlineWidth = (px: number) => px / (pxPerUnit * zoom);
  const airbag = colors.AIRBAG?.hex ?? "#29699B";
  const drawOrder = [...shoe.parts].reverse();

  return (
    <>
      <div
        ref={clipRef}
        className="absolute cursor-grab overflow-hidden active:cursor-grabbing"
        style={{
          left: clip.left,
          top: clip.top,
          width: clip.right - clip.left,
          height: clip.bottom - clip.top,
          touchAction: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={() => !wasDrag() && onSelect(null)}
      >
        <div
          className="absolute"
          data-zoom={zoom}
          style={{
            left: shoeBox.left,
            top: shoeBox.top,
            width: SHOE.width,
            height: SHOE.height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${zoom})`,
          }}
        >
          <svg
            ref={svgRef}
            viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
            width={SHOE.width}
            height={SHOE.height}
            overflow="visible"
            aria-label={`${shoe.model.name} line art`}
            role="img"
          >
            <defs>
              <linearGradient id="sla-airbag" gradientUnits="userSpaceOnUse" {...pick(shoe.gradient)}>
                {shoe.gradient.stops.map(([offset, stop], index) => (
                  <stop key={index} offset={offset} stopColor={stop.toUpperCase() === "#FFFFFF" ? "#FFFFFF" : airbag} />
                ))}
              </linearGradient>
            </defs>

            {drawOrder.map((part) => {
              const hex = colors[part.id].hex;
              const paint =
                part.kind === "stroke"
                  ? { fill: "none", stroke: hex, strokeWidth: 0.5 }
                  : { fill: part.kind === "gradient" ? "url(#sla-airbag)" : hex };
              return (
                <g
                  key={part.id}
                  {...paint}
                  className="cursor-pointer"
                  onPointerEnter={() => onHover(part.id)}
                  onPointerLeave={() => onHover(null)}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (!wasDrag()) onSelect(part.id);
                  }}
                >
                  <g id={`sla-${part.id}`} dangerouslySetInnerHTML={{ __html: part.markup }} />
                  {part.kind === "stroke" && (
                    <use href={`#sla-${part.id}`} stroke="transparent" strokeWidth={outlineWidth(10)} />
                  )}
                </g>
              );
            })}

            <g pointerEvents="none" dangerouslySetInnerHTML={{ __html: shoe.wireframe }} />

            {hoveredId && hoveredId !== selectedId && (
              <use
                href={`#sla-${hoveredId}`}
                fill="none"
                stroke={HIGHLIGHT}
                strokeOpacity={0.6}
                strokeWidth={outlineWidth(8)}
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
            {selectedId && (
              <use
                href={`#sla-${selectedId}`}
                fill="none"
                stroke={HIGHLIGHT}
                strokeWidth={outlineWidth(8)}
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
          </svg>
        </div>
      </div>

      <IconButton label="Reset view" x={center - 66} size={24} onClick={() => setView(DEFAULT_VIEW)} disabled={isDefault}>
        <path d="M1 8V1h7M16 1h7v7M23 16v7h-7M8 23H1v-7" />
      </IconButton>
      <IconButton label="Zoom in" x={center - 12} size={22} onClick={() => zoomBy(ZOOM_STEP)} disabled={zoom >= MAX_ZOOM}>
        <circle cx="9" cy="9" r="7.5" />
        <path d="M14.5 14.5 21 21M9 5v8M5 9h8" />
      </IconButton>
      <IconButton label="Zoom out" x={center + 38} size={22} onClick={() => zoomBy(1 / ZOOM_STEP)} disabled={zoom <= MIN_ZOOM}>
        <circle cx="9" cy="9" r="7.5" />
        <path d="M14.5 14.5 21 21M5 9h8" />
      </IconButton>

      <AnglePicker angles={shoe.angles} left={center - 203} />
    </>
  );
}

function clampZoom(zoom: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Rendered width includes both the frame scale and the canvas zoom; outlines only undo the zoom here. */
function zoomOf(svg: SVGSVGElement) {
  return Number(svg.parentElement?.dataset.zoom ?? 1);
}

function IconButton({
  label,
  x,
  size,
  onClick,
  disabled,
  children,
}: {
  label: string;
  x: number;
  size: number;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="absolute text-[#CCCCCC] transition-colors hover:text-[#8D8D8D] disabled:cursor-default disabled:hover:text-[#CCCCCC]"
      style={{ left: x, top: 886 + ((24 - size) * ICON_SCALE) / 2, width: size * ICON_SCALE, height: size * ICON_SCALE }}
    >
      <svg width={size * ICON_SCALE} height={size * ICON_SCALE} viewBox={`0 0 ${size} ${size}`} fill="none" stroke="currentColor" strokeWidth="1.6">
        {children}
      </svg>
    </button>
  );
}

function ColorPanel({
  palette,
  current,
  query,
  onQuery,
  notice,
  onPick,
}: {
  palette: ColorSwatch[];
  current: ColorSwatch | null;
  query: string;
  onQuery: (value: string) => void;
  notice: string | null;
  onPick: (swatch: ColorSwatch) => void;
}) {
  const term = query.trim().toLowerCase();
  const swatches = term
    ? palette.filter((swatch) =>
        [swatch.code, swatch.name, swatch.hex].some((value) => value?.toLowerCase().includes(term)),
      )
    : palette;

  return (
    <section aria-label="Color" className="absolute right-[60px] top-0 h-full w-[300px]">
      <div role="tablist" className="absolute left-0 top-[60px] h-[46px] w-[290px]">
        <button
          type="button"
          role="tab"
          aria-selected
          className="absolute left-0 top-0 h-[46px] w-[108px] rounded-[23px] bg-[#F7F7F7] text-center text-[22px] font-bold leading-[46px] text-[#111111]"
        >
          Color
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={false}
          disabled
          title="Materials aren't part of this prototype"
          className="absolute left-[132px] top-0 h-[46px] text-[22px] font-bold leading-[46px] text-[#CCCCCC]"
        >
          Material
        </button>
      </div>

      <label className="absolute left-[16px] top-[132px] flex h-[26px] w-[272px] items-center">
        <svg width="18" height="20" viewBox="0 0 12 13" fill="none" stroke="#8D8D8D" strokeWidth="1.2" aria-hidden>
          <circle cx="5" cy="5" r="4.4" />
          <path d="M8.2 8.7 11 12" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search"
          aria-label="Search colors"
          className="ml-[12px] w-full bg-transparent text-[18px] leading-[26px] text-[#111111] outline-none placeholder:text-[#AAAAAA]"
        />
      </label>

      <p
        aria-live="polite"
        className="absolute left-[16px] top-[172px] w-[280px] truncate text-[18px] italic leading-[22px] text-[#6F6F6F]"
      >
        {notice ?? (current ? `${current.code ?? current.hex}${current.name ? ` ${current.name}` : ""}` : "")}
      </p>

      <ScrollArea
        className="absolute left-[16px] top-[214px] h-[806px] w-[284px]"
        thumb={{ left: 276, width: 8, height: 200, radius: 4 }}
      >
        <div className="grid w-[264px] grid-cols-6">
          {swatches.map((swatch, index) => {
            const label = swatch.code ? `${swatch.code} ${swatch.name}` : swatch.hex;
            const isCurrent = current?.hex === swatch.hex && current?.code === swatch.code;
            return (
              <button
                key={`${swatch.hex}-${index}`}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={isCurrent}
                onClick={() => onPick(swatch)}
                className="relative h-[44px] w-[44px] outline-none hover:z-10 hover:shadow-[0_0_0_2px_#FFFFFF,0_0_0_3px_#111111] focus-visible:z-10 focus-visible:shadow-[0_0_0_2px_#FFFFFF,0_0_0_3px_#111111]"
                style={{
                  background: swatch.hex,
                  boxShadow: isCurrent ? `inset 0 0 0 3px #FFFFFF, inset 0 0 0 6px ${HIGHLIGHT}` : undefined,
                }}
              />
            );
          })}
        </div>
        {swatches.length === 0 && <p className="text-[18px] italic text-[#AAAAAA]">No colors match</p>}
      </ScrollArea>
    </section>
  );
}

function AnglePicker({ angles, left }: { angles: ShoeModel["angles"]; left: number }) {
  return (
    <div role="group" aria-label="View angle" className="absolute top-[938px] h-[82px] w-[406px]" style={{ left }}>
      <span aria-hidden className="absolute left-0 top-0 h-[82px] w-[82px] rounded-full bg-[#F7F7F7]" />
      {angles.map((angle, index) => {
        const active = index === 0;
        const width = angle.width * ANGLE_SCALE;
        const height = angle.height * ANGLE_SCALE;
        return (
          <button
            key={angle.id}
            type="button"
            aria-pressed={active}
            disabled={!active}
            title={active ? `${angle.label} view` : `${angle.label} view isn't drawn yet`}
            className="absolute"
            style={{ left: ANGLE_X[index] * ANGLE_SCALE, top: (82 - height) / 2, width, height }}
          >
            <img src={angle.src} alt={`${angle.label} view`} width={width} height={height} />
          </button>
        );
      })}
    </div>
  );
}

function pick({ x1, y1, x2, y2 }: ShoeModel["gradient"]) {
  return { x1, y1, x2, y2 };
}

function isLight(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 225;
}
