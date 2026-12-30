"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { siteConfig, type GalleryProject } from "@/data/projects";
import { SmartLineArtTrail } from "@/components/SmartLineArtTrail";

const PROJECT = "designing-for-designers";

const TONES = {
  black: { bg: "rgb(10, 10, 10)", fg: "rgb(255, 255, 255)", muted: "rgb(163, 163, 163)", ink: "#ffffff" },
  volt: { bg: "rgb(207, 255, 94)", fg: "rgb(10, 10, 10)", muted: "rgb(25, 25, 25)", ink: "#0a0a0a" },
  white: { bg: "rgb(255, 255, 255)", fg: "rgb(10, 10, 10)", muted: "rgb(64, 64, 64)", ink: "#0a0a0a" },
} as const;

type Tone = keyof typeof TONES;

function media(file: string) {
  return `/nike/media/${PROJECT}/${file}`;
}

export function DesigningForDesignersLayout({ project }: { project: GalleryProject }) {
  const rootRef = useRef<HTMLElement>(null);
  const [pageBg, setPageBg] = useState("rgb(10, 10, 10)");
  const [pageFg, setPageFg] = useState("rgb(255, 255, 255)");
  const [pageMuted, setPageMuted] = useState("rgb(163, 163, 163)");
  const [backInk, setBackInk] = useState("#ffffff");
  const [footerInk, setFooterInk] = useState("#ffffff");
  const [nameInk, setNameInk] = useState("#ffffff");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const html = document.documentElement;
    const body = document.body;
    const previousHtml = html.style.backgroundColor;
    const previousBody = body.style.backgroundColor;

    const previousHtmlTransition = html.style.transition;
    const previousBodyTransition = body.style.transition;
    html.style.transition = "none";
    body.style.transition = "none";

    const syncSurfaces = () => {
      const color = getComputedStyle(root).backgroundColor;
      html.style.backgroundColor = color;
      body.style.backgroundColor = color;
    };

    const covering = (el: HTMLElement | null, edge = 120) => {
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.top <= edge && rect.bottom > edge;
    };

    const update = () => {
      const sections = [...root.querySelectorAll<HTMLElement>("[data-tone]")];
      if (!sections.length) return;

      const stops = sections.filter(
        (section, index) => index === 0 || section.dataset.tone !== sections[index - 1].dataset.tone,
      );
      // Match Instrument: switch when the next color boundary crosses the viewport midpoint,
      // then let CSS ease the background and text over 0.35s.
      const midpoint = window.innerHeight / 2;
      let tone = (stops[0].dataset.tone as Tone) || "black";
      for (let i = 1; i < stops.length; i += 1) {
        const hardEdge =
          stops[i].hasAttribute("data-protect-panel") ||
          stops[i].hasAttribute("data-smart-line-art") ||
          stops[i].hasAttribute("data-my-role") ||
          stops[i].hasAttribute("data-creative-environment") ||
          stops[i].hasAttribute("data-challenge");
        const edge = hardEdge ? 120 : midpoint;
        if (stops[i].getBoundingClientRect().top <= edge) {
          tone = (stops[i].dataset.tone as Tone) || tone;
        } else {
          break;
        }
      }

      const myRole = root.querySelector<HTMLElement>("[data-my-role]");
      const creative = root.querySelector<HTMLElement>("[data-creative-environment]");
      const protectPanel = root.querySelector<HTMLElement>("[data-protect-panel]");
      const smartLineArt = root.querySelector<HTMLElement>("[data-smart-line-art]");
      const closing = root.querySelector<HTMLElement>("[data-closing]");
      const challenge = root.querySelector<HTMLElement>("[data-challenge]");
      const myRoleRect = myRole?.getBoundingClientRect();
      const creativeRect = creative?.getBoundingClientRect();
      const protectRect = protectPanel?.getBoundingClientRect();
      const smartLineArtRect = smartLineArt?.getBoundingClientRect();
      const closingRect = closing?.getBoundingClientRect();
      const challengeRect = challenge?.getBoundingClientRect();
      // Keep the page white while My Role is on screen, then cut to black
      // once that panel has almost left.
      if (myRoleRect && creativeRect && myRoleRect.bottom <= 120 && creativeRect.bottom > 120) {
        tone = "black";
      } else if (myRoleRect && myRoleRect.top <= 120 && myRoleRect.bottom > 120) {
        tone = "white";
      }

      // Keep the page volt while Protect slides over hours so the rounded-corner
      // cutouts stay volt. Switch to white only after the panel fully covers,
      // then cut to black once Protect leaves and Smart Line Art is revealed.
      if (protectRect && smartLineArtRect && protectRect.bottom <= 120 && smartLineArtRect.bottom > 120) {
        tone = "black";
      } else if (protectRect && protectRect.top <= -20 && protectRect.bottom > 120) {
        tone = "white";
      } else if (protectRect && protectRect.top < window.innerHeight && protectRect.bottom > 120) {
        tone = "volt";
      }

      const roleHandoff = Boolean(
        myRoleRect && myRoleRect.top <= 120 && myRoleRect.bottom > 120,
      );
      const creativeHandoff = Boolean(
        myRoleRect &&
          creativeRect &&
          creativeRect.top < window.innerHeight &&
          myRoleRect.bottom > 0,
      );
      const challengeHandoff = Boolean(
        challengeRect &&
          challengeRect.top < window.innerHeight &&
          challengeRect.bottom > 0,
      );
      const protectHandoff = Boolean(
        protectRect &&
          smartLineArtRect &&
          smartLineArtRect.top < window.innerHeight &&
          protectRect.bottom > 0,
      );
      const closingHandoff = Boolean(
        smartLineArtRect &&
          closingRect &&
          closingRect.top < window.innerHeight &&
          smartLineArtRect.bottom > 0,
      );
      // Keep the page black while The Challenge slides over. Its own volt fill
      // is the color change; switch the page only after the rounded panel
      // has fully covered the hero, including the 20px corners.
      if (challengeHandoff && challengeRect) {
        tone = challengeRect.top <= -20 ? "volt" : "black";
      }

      const hard =
        roleHandoff ||
        creativeHandoff ||
        covering(protectPanel) ||
        protectHandoff ||
        closingHandoff ||
        challengeHandoff;
      root.toggleAttribute("data-hard-tone", hard);
      html.toggleAttribute("data-hard-tone", hard);
      body.toggleAttribute("data-hard-tone", hard);

      const next = TONES[tone];
      setPageBg(next.bg);
      setPageFg(next.fg);
      setPageMuted(next.muted);
      syncSurfaces();
      if (challengeHandoff && challengeRect) {
        const topCovered = challengeRect.top <= 120;
        const footerCovered = challengeRect.top <= window.innerHeight - 80;
        setNameInk(topCovered ? TONES.volt.ink : TONES.black.ink);
        setBackInk(topCovered ? TONES.volt.ink : TONES.black.ink);
        setFooterInk(footerCovered ? TONES.volt.ink : TONES.black.ink);
      } else {
        setNameInk(next.ink);
        setBackInk(next.ink);
        setFooterInk(next.ink);
      }
    };

    let frame = 0;
    const followPage = () => {
      syncSurfaces();
      frame = requestAnimationFrame(followPage);
    };

    const syncCreativePin = () => {
      const myRole = root.querySelector<HTMLElement>("[data-my-role]");
      const reveal = root.querySelector<HTMLElement>(".creative-reveal");
      const hold = root.querySelector<HTMLElement>(".creative-reveal-hold");
      if (!myRole || !reveal || !hold) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        reveal.style.marginTop = "";
        hold.style.height = "";
        return;
      }
      // Keep Designing pinned under My Role, then release as soon as My Role leaves.
      const roleHeight = myRole.offsetHeight;
      reveal.style.marginTop = `${-roleHeight}px`;
      hold.style.height = `${roleHeight}px`;
    };

    update();
    syncCreativePin();
    frame = requestAnimationFrame(followPage);
    const myRole = root.querySelector<HTMLElement>("[data-my-role]");
    const roleObserver = myRole ? new ResizeObserver(syncCreativePin) : null;
    if (myRole && roleObserver) roleObserver.observe(myRole);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("resize", syncCreativePin);
    return () => {
      cancelAnimationFrame(frame);
      roleObserver?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("resize", syncCreativePin);
      html.style.backgroundColor = previousHtml;
      body.style.backgroundColor = previousBody;
      html.style.transition = previousHtmlTransition;
      body.style.transition = previousBodyTransition;
      html.removeAttribute("data-hard-tone");
      body.removeAttribute("data-hard-tone");
      root.removeAttribute("data-hard-tone");
    };
  }, []);

  return (
    <article
      ref={rootRef}
      className="designers-case relative min-h-screen font-inter"
      style={{ backgroundColor: pageBg, color: pageFg }}
    >
      <div data-case-chrome className="designers-chrome-top pointer-events-none fixed z-40 flex flex-col items-start">
        <Link
          href="/"
          data-case-name
          className="site-name pointer-events-auto inline-block font-display text-[20px] leading-[24px] transition-[color] duration-[350ms] ease-in-out"
          style={{ color: nameInk }}
        >
          {siteConfig.name}
        </Link>
        <Link
          href="/nike"
          data-case-back
          aria-label="Nike"
          className="pointer-events-auto mt-6 flex h-[38px] w-[38px] items-center justify-center rounded-full border transition-[color,border-color] duration-[350ms] ease-in-out"
          style={{ color: backInk, borderColor: backInk }}
        >
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden>
            <path d="M23 10.5L15 18.8731L23 27.5" stroke="currentColor" strokeLinecap="round" />
          </svg>
        </Link>
      </div>

      <div
        data-case-chrome
        data-case-footer
        className="designers-chrome-footer pointer-events-none fixed z-40 transition-[color] duration-[350ms] ease-in-out"
        style={{ color: footerInk }}
      >
        <div className="pointer-events-auto w-fit">
          <CaseFooter />
        </div>
      </div>

      <HeroHandoff pageMuted={pageMuted} />

      <div className="my-role-handoff relative">
        <HoursStatement />
        <MyRoleSection />
      </div>

      <div className="creative-reveal relative">
        <section
          data-tone="black"
          data-creative-environment
          className="creative-environment bg-[#0a0a0a] text-white"
        >
          <div className="designers-frame mx-auto pt-[310px] pb-16 lg:pt-[500px] lg:pb-[100px]">
            <SectionCopy
              title="Designing for the Creative Environment"
              heading="Native by design"
              body="Embracing Adobe's existing interface patterns with subtle touches of Nike's identity, we brought footwear artwork, color libraries and product data directly into the designer's creative environment."
            />
            <CreativeCollage />
          </div>
        </section>
        <div className="creative-reveal-hold" aria-hidden />
      </div>

      <section data-tone="black" className="designing-with">
        <div className="designers-frame mx-auto pt-28 pb-16 lg:pt-[260px] lg:pb-[100px]">
          <SectionCopy
            title="Designing With Designers"
            heading="Connecting with the design community"
            body="Through regular office hours and close collaboration with Design Ops, we created an open space for feedback, support and collaboration. Working directly with color and material designers helped us uncover everyday challenges and evolve the product around the way they worked."
          />
          <CommunityGraphic />
        </div>
      </section>

      <section
        data-tone="white"
        data-feature-spotlight
        className="feature-spotlight designers-frame mx-auto pt-28 pb-16 lg:pt-[260px] lg:pb-[140px]"
      >
        <SectionCopy
          title="Feature Spotlight"
          heading="Capturing data without data entry"
          body="We introduced standardized gate flags to capture important product creation milestones directly from footwear artwork. While this simplified data capture, it uncovered another challenge: designers still had to open and reupload hundreds of individual files just to update a milestone."
        />
        <FeatureSpotlightStage />
      </section>

      <ImpactSection project={project} />

      <div className="sla-reveal relative">
        <SmartLineArtSection />
        <div className="sla-reveal-hold" aria-hidden />
      </div>

      <div className="closing-reveal relative">
        <ClosingSection />
        <div className="closing-reveal-hold" aria-hidden />
      </div>
    </article>
  );
}

function HeroHandoff({ pageMuted }: { pageMuted: string }) {
  const heroRef = useRef<HTMLElement>(null);
  const heroFadeRef = useRef<HTMLDivElement>(null);
  const challengeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const fade = heroFadeRef.current;
    const challenge = challengeRef.current;
    if (!hero || !fade || !challenge) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    const update = () => {
      frame = 0;
      hero.style.opacity = "1";
      if (reduceMotion) {
        hero.style.removeProperty("--hero-stick-top");
        fade.style.opacity = "1";
        return;
      }

      const stickTop = Math.min(0, window.innerHeight - hero.offsetHeight);
      hero.style.setProperty("--hero-stick-top", `${stickTop}px`);

      const vh = window.innerHeight;
      const top = challenge.getBoundingClientRect().top;
      // Finish the content fade before The Challenge fully covers the hero.
      const fadeDistance = vh * 0.7;
      const progress = Math.min(1, Math.max(0, (vh - top) / fadeDistance));
      fade.style.opacity = (1 - progress).toFixed(3);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      hero.style.removeProperty("--hero-stick-top");
      hero.style.opacity = "";
      fade.style.opacity = "";
    };
  }, []);

  return (
    <div className="hero-handoff relative">
      <section
        ref={heroRef}
        data-tone="black"
        data-hero
        className="hero-pin motion-reduce:static"
      >
        <div ref={heroFadeRef} className="hero-fade designers-frame mx-auto pb-24 pt-[148px] lg:pb-32 lg:pt-[84px]">
          <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-x-5 lg:gap-y-0">
            <div className="lg:col-span-4 lg:pt-8">
              <img src={media("swoosh.svg")} alt="" width={219} height={75} className="h-auto w-[clamp(140px,11.4vw,219px)]" />
              <h1 className="mt-5 text-[clamp(40px,4.1667vw,80px)] font-extrabold leading-[1.15]">
                Designing <span className="text-[#cfff5e]">for </span>Designers
              </h1>
              <div className="mt-10">
                <p className="text-[clamp(20px,1.6146vw,31px)] font-normal leading-[1.2903] tracking-[0.03em]">
                  Bridging creative exploration with footwear manufacturing at Nike
                </p>
                <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-6 tracking-[0.03em] lg:mt-[200px]">
                  <Meta label="Role" value="UX / Product Designer" muted={pageMuted} />
                  <Meta label="Platform" value="Adobe Illustrator & InDesign" muted={pageMuted} />
                  <Meta
                    label="Responsibilities"
                    value="UI, Interaction Design, Workflow Design, Product Vision"
                    muted={pageMuted}
                  />
                  <Meta label="Users" value="Footwear Color & Material Designers" muted={pageMuted} />
                </dl>
              </div>
            </div>
            <div className="lg:col-span-8 lg:flex lg:justify-end lg:pt-[4.51vw]">
              <div className="w-full lg:w-[min(100%,49.32vw)] lg:translate-x-[clamp(20px,2.8vw,52px)]">
                <HeroPrototype />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        ref={challengeRef}
        data-tone="volt"
        data-challenge
        className="challenge-panel"
      >
        <div className="designers-frame mx-auto pt-28 lg:pt-[260px]">
          <h2 className="-ml-[0.047em] text-[clamp(36px,3.33vw,64px)] font-bold leading-[1.1875]">The Challenge</h2>
          <div className="mt-8 grid gap-6 lg:mt-[80px] lg:grid-cols-2 lg:gap-5">
            <h3 className="-ml-[0.042em] text-[24px] font-bold">Two Worlds, Disconnected</h3>
            <p className="text-[20px] font-light leading-[32px]">
              Footwear designers worked in Adobe, while Nike relied on structured product data to manufacture shoes. Connecting the two meant managing hundreds of files, following strict naming conventions and manually uploading artwork across multiple seasons.
            </p>
          </div>
          <div data-challenge-images className="mt-12 grid gap-5 lg:mt-[140px] lg:grid-cols-2 lg:gap-[19px]">
            <img
              src={media("challenge-illustrator.png")}
              alt=""
              className="h-auto w-full rounded-[25px]"
            />
            <img
              src={media("challenge-spreadsheets.png")}
              alt=""
              className="h-auto w-full rounded-[25px]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function Meta({ label, value, muted }: { label: string; value: string; muted: string }) {
  return (
    <div>
      <dt className="text-[12px] font-light leading-[12px] tracking-[0.03em] transition-[color] duration-[350ms] ease-in-out" style={{ color: muted }}>
        {label}
      </dt>
      <dd className="mt-2 text-[15px] font-medium leading-[25px] tracking-[0.03em]">{value}</dd>
    </div>
  );
}

const MODEL_STACK = [
  { left: "0%", top: "0%", fill: "#cfff5e", border: true },
  { left: "6.757%", top: "3.499%", fill: "#cfff5e", border: true },
  { left: "12.162%", top: "7.873%", fill: "#cfff5e", border: true },
  { left: "18.919%", top: "12.247%", fill: "#cfff5e", border: true },
  { left: "25.676%", top: "15.745%", fill: "#111111", border: false },
] as const;

function HoursModels() {
  return (
    <div
      className="grid w-full grid-cols-[repeat(16,minmax(0,1fr))]"
      style={{ columnGap: "1.2427%", rowGap: "1.6813cqw" }}
      aria-hidden
    >
      {Array.from({ length: 48 }, (_, index) => {
        const label = `Model ${String(index + 1).padStart(2, "0")}`;
        return (
          <div key={label} className="relative aspect-[69.5625/107.667]">
            {MODEL_STACK.map((card) => (
              <div
                key={`${card.left}-${card.top}`}
                className="absolute"
                style={{
                  left: card.left,
                  top: card.top,
                  width: "75.676%",
                  height: "64.732%",
                  backgroundColor: card.fill,
                  borderRadius: "0.292cqw",
                  border: card.border ? "0.146cqw solid #111111" : undefined,
                }}
              />
            ))}
            <img
              src={media("hours-model-shoe.png")}
              alt=""
              className="absolute"
              style={{ left: "37.838%", top: "38.489%", width: "51.351%", height: "18.369%" }}
            />
            <p
              className="absolute text-center font-bold leading-none text-[#111111]"
              style={{ left: "24.324%", top: "89.226%", width: "75.676%", fontSize: "0.731cqw" }}
            >
              {label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function ImpactSection({ project }: { project: GalleryProject }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const content = contentRef.current;
    if (!section || !sticky || !content) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      content.style.opacity = "1";
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;
      const spotlight = document.querySelector<HTMLElement>("[data-feature-spotlight]");
      if (!spotlight) return;

      const vh = window.innerHeight;
      const fadeInDistance = vh * 0.4;
      const holdDistance = vh * 0.4;
      const stickyHeight = sticky.offsetHeight;
      section.style.height = `${stickyHeight + fadeInDistance + holdDistance}px`;
      sticky.style.top = "0px";

      const spotlightBottom = spotlight.getBoundingClientRect().bottom;

      let opacity = 0;
      if (spotlightBottom <= 0) {
        opacity = Math.min(1, -spotlightBottom / fadeInDistance);
      }

      content.style.opacity = opacity.toFixed(3);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <section ref={sectionRef} data-tone="volt" className="impact-statement relative">
        <div
          ref={stickyRef}
          className="impact-statement-pin designers-frame sticky top-0 mx-auto flex min-h-screen flex-col motion-reduce:static"
        >
          <div ref={contentRef} className="flex w-full flex-1 flex-col" style={{ opacity: 0 }}>
            <div className="grid w-full max-w-[1501px] gap-6 lg:grid-cols-[minmax(0,560fr)_minmax(0,941fr)] lg:items-start lg:gap-0">
              <h2 className="text-[clamp(24px,1.67vw,32px)] font-light leading-[1.22] text-[#0a0a0a] lg:pt-[17px]">
                The Impact
              </h2>
              <div className="lg:w-full">
                <h3 className="text-[clamp(40px,5vw,96px)] font-bold leading-[1.21] text-[#1f1f1f]">
                  A Standing Ovation
                </h3>
                <p className="mt-6 max-w-[941px] text-[clamp(18px,1.25vw,24px)] font-light leading-[32px] text-[#1f1f1f] lg:mt-6">
                  When we demonstrated bulk gate management to a room of color designers, they stood up and cheered. It was a memorable reminder of how much a seemingly small improvement could impact someone&apos;s everyday work.
                </p>
              </div>
            </div>
            <div className="mt-10 grid grid-cols-3 items-end justify-items-center gap-3 lg:mt-[140px] lg:flex lg:flex-nowrap lg:justify-between lg:gap-0">
              <img src={media("clap-3.svg")} alt="" width={240} height={274} className="h-auto w-[clamp(64px,18vw,240px)] lg:w-[min(240px,14.65%)]" />
              <span className="inline-flex w-[clamp(64px,18vw,240px)] -scale-y-100 rotate-180 lg:w-[min(240px,14.65%)]">
                <img src={media("clap-6.svg")} alt="" width={240} height={274} className="h-auto w-full" />
              </span>
              <img src={media("clap-1.svg")} alt="" width={240} height={274} className="h-auto w-[clamp(64px,18vw,240px)] lg:w-[min(240px,14.65%)]" />
              <span className="inline-flex w-[clamp(64px,18vw,240px)] -scale-y-100 rotate-180 lg:w-[min(240px,14.65%)]">
                <img src={media("clap-5.svg")} alt="" width={240} height={274} className="h-auto w-full" />
              </span>
              <img src={media("clap-2.svg")} alt="" width={240} height={274} className="h-auto w-[clamp(64px,18vw,240px)] lg:w-[min(240px,14.65%)]" />
              <span className="inline-flex w-[clamp(64px,18vw,240px)] -scale-y-100 rotate-180 lg:w-[min(240px,14.65%)]">
                <img src={media("clap-4.svg")} alt="" width={240} height={274} className="h-auto w-full" />
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="protect-handoff relative">
        <section data-tone="volt" className="impact-hours designers-frame mx-auto bg-[#cfff5e] pb-28 pt-24 lg:pb-[300px] lg:pt-[300px]">
          <div className="grid items-start gap-10 lg:grid-cols-[395fr_1079fr] lg:gap-x-[clamp(40px,8.2vw,158px)]">
            <div className="max-w-[395px]">
              <h3 className="text-[24px] font-bold">From hours to minutes</h3>
              <p className="mt-8 text-[20px] font-light leading-[32px]">
                By bringing product data and workflows directly into Adobe, we reduced seasonal CAD
                upload work from hours to minutes, giving designers more time to focus on creating.
              </p>
            </div>
            <ImpactHoursWindow />
          </div>
          <p className="sr-only">{project.title}</p>
        </section>
        <ProtectSection />
      </div>
    </>
  );
}

function ProtectSection() {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const root = panel.closest<HTMLElement>(".designers-case");
    const hours = root?.querySelector<HTMLElement>(".impact-hours");

    const pinHours = () => {
      if (!hours) return;
      const stickTop = Math.min(0, window.innerHeight - hours.offsetHeight);
      hours.style.setProperty("--hours-stick-top", `${stickTop}px`);
    };

    pinHours();
    window.addEventListener("scroll", pinHours, { passive: true });
    window.addEventListener("resize", pinHours);
    return () => {
      window.removeEventListener("scroll", pinHours);
      window.removeEventListener("resize", pinHours);
      hours?.style.removeProperty("--hours-stick-top");
    };
  }, []);

  return (
    <div className="protect-track">
      <section
        ref={panelRef}
        data-tone="white"
        data-protect-panel
        className="protect-panel"
      >
        <div className="protect-copy designers-frame mx-auto flex h-full flex-col pt-[136px] lg:pt-[140px]">
          <SectionCopy
            title="Protecting the Creative Process"
            heading="Capturing data at the right moment"
            body="Designers need freedom to explore, while Nike needs structured data to manufacture shoes. As the business pushed to capture information earlier, it began to interfere with the creative process."
          />
          <div className="mt-10 grid gap-5 lg:mt-[140px] lg:grid-cols-2 lg:gap-5">
            <ProtectCard
              diagram="protect-left.svg"
              leftLabel="Creative Exploration"
              rightLabel="Product Creation"
              leftTone="white"
            >
              <div className="absolute left-[227px] top-[95px] h-[266px] w-[238px] bg-white opacity-[0.06]" />
              <GateMarks lefts={[531.767, 599.582, 667.395, 735.21]} />
              <p className="absolute left-[475px] top-[302px] w-[192px] text-[17.82px] font-normal leading-[22px] text-[#dddddd]">
                pressure to capture
                <br />
                data earlier
              </p>
            </ProtectCard>
            <ProtectCard
              diagram="protect-right.svg"
              leftLabel="Freedom to Explore"
              rightLabel="Structured Product Data"
              leftTone="volt"
              right
            >
              <GateMarks lefts={[555.056, 617.296, 679.536, 741.776]} />
              <div className="absolute left-[387px] top-[271px] flex h-[40px] w-[202px] items-center justify-center rounded-[19.44px] bg-[#ceff54] text-[19.44px] font-bold text-[#111111]">
                Capture decisions
              </div>
              <p className="absolute left-[32px] top-[357px] text-[17.82px] font-normal text-[#999999]">
                Explore · Iterate · Refine
              </p>
              <p className="absolute right-[32px] top-[357px] text-right text-[17.82px] font-normal text-[#999999]">
                Develop · Manufacture
              </p>
            </ProtectCard>
          </div>
        </div>
      </section>
    </div>
  );
}

function ProtectCard({
  diagram,
  leftLabel,
  rightLabel,
  leftTone,
  right = false,
  children,
}: {
  diagram: string;
  leftLabel: string;
  rightLabel: string;
  leftTone: "white" | "volt";
  right?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`protect-card relative aspect-[810/405] overflow-hidden rounded-[13px] bg-[#151515] ${right ? "protect-card-right" : ""}`}>
      <div className="protect-card-canvas absolute left-0 top-0">
        <img src={media(diagram)} alt="" width={right ? 811 : 810} height={405} className="absolute inset-0 h-full w-full" />
        {children}
        <p
          className={`absolute left-[32px] top-[32px] text-[22.68px] font-bold leading-[27px] ${
            leftTone === "volt" ? "text-[#ceff54]" : "text-white"
          }`}
        >
          {leftLabel}
        </p>
        <p className="absolute right-[24px] top-[32px] text-right text-[22.68px] font-bold leading-[27px] text-white">
          {rightLabel}
        </p>
      </div>
    </div>
  );
}

function GateMarks({ lefts }: { lefts: number[] }) {
  return (
    <>
      {lefts.map((left) => (
        <span
          key={left}
          className="absolute top-[194.8px] h-[32.4px] w-[22.6px] rounded-[3.24px] bg-[#eeeeee]"
          style={{ left }}
        />
      ))}
    </>
  );
}

function HoursStatement() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;
    if (!section || !content) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      content.style.opacity = "1";
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;
      const images = document.querySelector<HTMLElement>("[data-challenge-images]");
      if (!images) return;

      const vh = window.innerHeight;
      const imagesBottom = images.getBoundingClientRect().bottom;
      const fadeInDistance = vh * 0.4;

      let opacity = 0;
      if (imagesBottom <= 0) {
        opacity = Math.min(1, -imagesBottom / fadeInDistance);
      }

      content.style.opacity = opacity.toFixed(3);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={sectionRef} data-tone="volt" className="hours-statement relative bg-[#cfff5e] text-[#0a0a0a]">
      <div className="hours-pin designers-frame sticky top-0 mx-auto flex h-screen items-center justify-center bg-[#cfff5e]">
        <div ref={contentRef} className="w-full max-w-[1368px]" style={{ opacity: 0 }}>
          <h2 className="text-left text-[clamp(28px,3.33vw,64px)] font-bold leading-[1.25]">
            Hours spent managing files instead
            <br />
            of designing shoes
          </h2>
          <div className="mt-8 lg:mt-12" style={{ containerType: "inline-size" }}>
            <HoursModels />
          </div>
        </div>
      </div>
    </section>
  );
}

const ROLE_CARDS = [
  { file: "role-mvp.png", label: "MVP\nDesign", narrow: false, crop: true },
  { file: "role-implement.png", label: "Design + Implement", narrow: false, crop: false },
  { file: "role-future.png", label: "Future Concepts", narrow: true, crop: false },
] as const;

function MyRoleSection() {
  return (
    <section data-tone="white" data-my-role className="relative z-20 -mt-[100vh] text-[#0a0a0a]">
      <div className="my-role-track relative min-h-screen overflow-hidden rounded-[20px] bg-white">
        <div className="my-role-fit designers-frame mx-auto w-full pt-[120px] pb-32 lg:pt-[140px] lg:pb-[160px]">
          <div className="my-role-copy">
            <SectionCopy
              title="My Role"
              heading="From MVP to Future Product Vision"
              body="I joined the project in its earliest stages, establishing the visual and interactive experience across Adobe Illustrator and InDesign. Over the next few years, my role evolved from designing the core product to improving workflows, delivering new functionality and exploring future opportunities for automation."
            />
          </div>
          <div className="my-role-cards mt-2 grid grid-cols-1 items-start gap-8 pt-[46px] lg:mt-[32px] lg:grid-cols-[512fr_512fr_441fr] lg:gap-[clamp(24px,4.6vw,88px)] lg:pt-[70px]">
            {ROLE_CARDS.map((card) => (
              <div key={card.file}>
                <RoleCard file={card.file} label={card.label} narrow={card.narrow} crop={card.crop} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionCopy({
  title,
  heading,
  body,
}: {
  title?: string;
  heading: string;
  body: string;
}) {
  return (
    <div>
      {title && (
        <h2 className="text-[clamp(36px,3.33vw,64px)] font-bold leading-[1.15]">{title}</h2>
      )}
      <div className={`grid gap-6 lg:grid-cols-2 lg:gap-10 ${title ? "mt-10 lg:mt-16" : ""}`}>
        <h3 className="text-[24px] font-bold">{heading}</h3>
        <p className="max-w-[808px] text-[20px] font-light leading-[32px]">{body}</p>
      </div>
    </div>
  );
}

function HeroPrototype() {
  return (
    <div style={{ filter: "drop-shadow(8px 8px 40px rgba(0, 0, 0, 0.25))" }}>
      <div className="flex aspect-[505/306] w-full flex-col overflow-hidden rounded-[16px] bg-[#37383f] lg:rounded-[20px]">
        <div className="flex h-[7.19%] shrink-0 items-center gap-2 px-[3.2%] lg:gap-3">
          <img src={media("dot-red-lg.svg")} alt="" width={20} height={20} className="h-[10px] w-[10px] lg:h-[14px] lg:w-[14px]" />
          <img src={media("dot-yellow-lg.svg")} alt="" width={20} height={20} className="h-[10px] w-[10px] lg:h-[14px] lg:w-[14px]" />
          <img src={media("dot-green-lg.svg")} alt="" width={20} height={20} className="h-[10px] w-[10px] lg:h-[14px] lg:w-[14px]" />
        </div>
        <div className="relative min-h-0 flex-1 bg-white">
          <video
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden
          >
            <source src={media("sla-prototype.mp4")} type="video/mp4" />
          </video>
        </div>
      </div>
    </div>
  );
}

function RoleCard({
  file,
  label,
  narrow,
  crop,
}: {
  file: string;
  label: string;
  narrow: boolean;
  crop: boolean;
}) {
  return (
    <div className={`role-card relative pl-[46px] lg:pl-0 ${narrow ? "role-card-narrow" : ""}`}>
      <div className="role-card-frame relative z-0 aspect-[512/310] rounded-[10px] bg-[#111] p-3 lg:p-[30px]">
        <div className="relative h-full w-full overflow-hidden rounded-[8px]">
          <img
            src={media(file)}
            alt=""
            className={
              crop
                ? "absolute left-0 top-[-2.04%] h-[102.1%] w-full max-w-none"
                : "h-full w-full object-cover"
            }
          />
        </div>
      </div>
      <div className="role-card-star absolute left-0 top-[-46px] z-10 h-[96px] w-[96px] lg:left-[-70px] lg:top-[-70px] lg:h-[145px] lg:w-[145px]">
        <img src={media("star.svg")} alt="" width={134} height={134} className="absolute left-[3.84%] top-[3.84%] h-[92.32%] w-[92.32%]" />
        <p className="absolute inset-0 flex items-center justify-center whitespace-pre-line px-2 text-center text-[12px] font-extrabold leading-tight text-[#111] lg:px-4 lg:text-[16px]">
          {label}
        </p>
      </div>
    </div>
  );
}

function ImpactHoursWindow() {
  return (
    <div style={{ filter: "drop-shadow(8px 8px 40px rgba(0, 0, 0, 0.25))" }}>
      <div className="overflow-hidden rounded-[20px] bg-[#37383f]">
        <div className="flex h-[46px] items-center gap-3 px-[30px]">
          <img src={media("dot-red.svg")} alt="" width={14} height={14} />
          <img src={media("dot-yellow.svg")} alt="" width={14} height={14} />
          <img src={media("dot-green.svg")} alt="" width={14} height={14} />
        </div>
        <div className="relative aspect-[1078/608] overflow-hidden rounded-b-[20px] border-x-4 border-b-4 border-[#37383f] bg-[#1e1e1e]">
          <video
            className="absolute left-0 top-0 block h-auto w-full"
            style={{ marginTop: "calc(-72 / 1920 * 100%)" }}
            autoPlay
            muted
            loop
            playsInline
            poster={media("impact-screen.png")}
            preload="auto"
          >
            <source src={media("impact-hours.mp4")} type="video/mp4" />
          </video>
        </div>
      </div>
    </div>
  );
}

function WindowChrome({ large = false }: { large?: boolean }) {
  const size = large ? 20 : 14;
  const suffix = large ? "-lg" : "";
  return (
    <div className="flex h-[42px] items-center gap-3 rounded-t-[20px] bg-[#37383f] px-4">
      <img src={media(`dot-red${suffix}.svg`)} alt="" width={size} height={size} />
      <img src={media(`dot-yellow${suffix}.svg`)} alt="" width={size} height={size} />
      <img src={media(`dot-green${suffix}.svg`)} alt="" width={size} height={size} />
    </div>
  );
}

function PluginWindow({ file }: { file: string }) {
  return (
    <div style={{ filter: "drop-shadow(8px 8px 40px rgba(0, 0, 0, 0.25))" }}>
      <div className="overflow-hidden rounded-[20px] border-4 border-[#37383f] bg-[#37383f]">
        <div className="flex h-[48.48px] items-center gap-3 px-[14px]">
          <img src={media("dot-red-lg.svg")} alt="" width={20} height={20} />
          <img src={media("dot-yellow-lg.svg")} alt="" width={20} height={20} />
          <img src={media("dot-green-lg.svg")} alt="" width={20} height={20} />
        </div>
        <img src={media(file)} alt="" className="h-auto w-full" />
      </div>
    </div>
  );
}

function GateFlagCard({ label }: { label: string }) {
  return (
    <div className="relative h-[111.333px]">
      <div className="relative h-[89.598px] w-[71.707px]">
        <div className="absolute left-0 top-0 h-[72.068px] w-[55.028px] rounded-[4px] border-2 border-[#0a0a0a] bg-white" />
        <div className="absolute left-[3.904px] top-[3.896px] h-[72.068px] w-[54.045px] rounded-[4px] border-2 border-[#0a0a0a] bg-white" />
        <div className="absolute left-[7.834px] top-[8.765px] h-[72.068px] w-[55.028px] rounded-[4px] border-2 border-[#0a0a0a] bg-white" />
        <div className="absolute left-[12.748px] top-[13.635px] h-[72.068px] w-[54.045px] rounded-[4px] border-2 border-[#0a0a0a] bg-white" />
        <div className="absolute left-[17.662px] top-[17.53px] h-[72.068px] w-[54.045px] rounded-[4px] bg-[#0a0a0a]" />
        <img
          src={media("gate-shoe-base.png")}
          alt=""
          className="absolute left-[26.505px] top-[42.852px] h-[20.452px] w-[37.34px] object-cover"
        />
        <img
          src={media("gate-shoe-detail.png")}
          alt=""
          className="absolute left-[26.505px] top-[42.852px] h-[20.452px] w-[37.34px] object-cover"
        />
      </div>
      <p className="absolute left-[16.677px] top-[99.337px] w-[55.028px] text-center text-[10px] font-bold leading-none text-[#0a0a0a]">
        {label}
      </p>
    </div>
  );
}

function GateFlagGrid() {
  return (
    <div className="relative h-[783px] w-[701px]">
      <div className="grid h-[783px] w-[692.653px] grid-cols-8 grid-rows-6 gap-x-[17px] gap-y-[23px]">
        {Array.from({ length: 48 }, (_, index) => (
          <GateFlagCard key={index} label={`Model ${String(index + 1).padStart(2, "0")}`} />
        ))}
      </div>
      <div className="pointer-events-none absolute left-[45px] top-[20.985px] flex h-[688.505px] w-[656px] flex-col gap-[115px]">
        {Array.from({ length: 6 }, (_, row) => (
          <div key={row} className="flex gap-[48px]">
            {Array.from({ length: 8 }, (_, col) => (
              <div key={col} className="h-[19px] w-[40px] rounded-[4px] bg-[#cfff5e]" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function SpotlightVoltCard({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="rounded-[25px] bg-[#cfff5e] px-5 py-6 text-[#191919]">
        <p className="text-[15px] font-medium">Data Capture</p>
        <div className="relative mt-3">
          <img src={media("spotlight-20.png")} alt="" className="h-auto w-full rounded-[4px]" />
          <img
            src={media("ellipse-capture.svg")}
            alt=""
            width={92}
            height={84}
            className="absolute left-[44%] top-[46%] w-[20%]"
          />
        </div>
        <p className="mt-8 text-[15px] font-medium">Browse Thumbnail</p>
        <div className="relative mt-3 max-w-[221px]">
          <img src={media("spotlight-21.png")} alt="" className="h-auto w-full" />
          <img
            src={media("ellipse-browse.svg")}
            alt=""
            width={72}
            height={66}
            className="absolute left-[10%] top-[76%] w-[32%]"
          />
        </div>
        <p className="mt-8 text-[15px] font-medium">Color CAD</p>
        <div className="relative mt-3">
          <img src={media("spotlight-artboard.png")} alt="" className="h-auto w-full bg-white" />
          <img
            src={media("ellipse-cad.svg")}
            alt=""
            width={122}
            height={112}
            className="absolute right-[-2%] top-[-8%] w-[28%]"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      data-parallax-depth="0.85"
      className="absolute left-0 top-0 z-[2] h-[820px] w-[1084px] rounded-[25px] bg-[#cfff5e] text-[#191919] will-change-transform"
    >
      <p className="absolute left-[66px] top-[80px] text-[15px] font-medium leading-none">Data Capture</p>
      <img
        src={media("spotlight-20.png")}
        alt=""
        className="absolute left-[66px] top-[112px] h-[628px] w-[448px] rounded-[4px] object-cover"
      />
      <img
        src={media("ellipse-capture.svg")}
        alt=""
        width={92}
        height={84}
        className="absolute left-[265px] top-[403px]"
      />
      <p className="absolute left-[565px] top-[80px] text-[15px] font-medium leading-none">Browse Thumbnail</p>
      <img
        src={media("spotlight-21.png")}
        alt=""
        className="absolute left-[565px] top-[112px] h-[239px] w-[221px] object-cover"
      />
      <img
        src={media("ellipse-browse.svg")}
        alt=""
        width={72}
        height={66}
        className="absolute left-[586px] top-[295px]"
      />
      <p className="absolute left-[564px] top-[392px] text-[15px] font-medium leading-none">Color CAD</p>
      <img
        src={media("spotlight-artboard.png")}
        alt=""
        className="absolute left-[564px] top-[424px] h-[316.368px] w-[409.965px] bg-white object-cover"
      />
      <img
        src={media("ellipse-cad.svg")}
        alt=""
        width={122}
        height={112}
        className="absolute left-[890px] top-[389px]"
      />
    </div>
  );
}

function FeatureSpotlightStage() {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;

    const mouse = { x: 0, y: 0 };
    const layers = [...stage.querySelectorAll<HTMLElement>("[data-parallax-depth]")].map((el) => ({
      el,
      depth: Number(el.dataset.parallaxDepth) || 1,
      x: 0,
      y: 0,
    }));

    const onMove = (event: MouseEvent) => {
      const rect = stage.getBoundingClientRect();
      const visLeft = Math.max(rect.left, 0);
      const visRight = Math.min(rect.right, window.innerWidth);
      const visTop = Math.max(rect.top, 0);
      const visBottom = Math.min(rect.bottom, window.innerHeight);
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;

      if (!inside || visRight <= visLeft || visBottom <= visTop) {
        mouse.x = 0;
        mouse.y = 0;
        return;
      }

      mouse.x = event.clientX - (visLeft + visRight) / 2;
      mouse.y = event.clientY - (visTop + visBottom) / 2;
    };

    const onLeave = () => {
      mouse.x = 0;
      mouse.y = 0;
    };

    const clamp = (value: number, max: number) => Math.max(-max, Math.min(max, value));

    let frame = 0;
    const tick = () => {
      const canvas = stage.querySelector<HTMLElement>(".feature-spotlight-canvas");
      const scale = canvas ? canvas.getBoundingClientRect().width / 1640 : 1;

      for (const layer of layers) {
        const factor = (layer.depth * -1) / 20;
        const maxShift = 28 * layer.depth;
        const targetX = clamp((mouse.x * factor) / scale, maxShift);
        const targetY = clamp((mouse.y * factor) / scale, maxShift);
        layer.x += (targetX - layer.x) * 0.05;
        layer.y += (targetY - layer.y) * 0.05;
        layer.el.style.transform = `translate3d(${layer.x}px, ${layer.y}px, 0)`;
      }
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeave);
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(frame);
      for (const layer of layers) layer.el.style.transform = "";
    };
  }, []);

  return (
    <>
      <div className="mt-10 flex flex-col gap-10 lg:hidden">
        <SpotlightVoltCard compact />
        <div className="gate-flags-mobile relative w-full overflow-hidden">
          <div className="gate-flags-canvas absolute left-0 top-0">
            <GateFlagGrid />
          </div>
        </div>
        <PluginWindow file="spotlight-22.png" />
        <PluginWindow file="spotlight-23.png" />
        <div>
          <h3 className="text-[24px] font-bold">One action instead of hundreds</h3>
          <p className="mt-4 text-[20px] font-light leading-[32px]">
            I designed a bulk management experience that allowed designers to update gate flags
            directly from the CAD browser, automatically updating both the artwork and its
            associated product data.
          </p>
        </div>
      </div>

      <div ref={stageRef} className="feature-spotlight-stage relative mt-[140px] hidden w-full lg:block">
        <div className="feature-spotlight-canvas">
          <SpotlightVoltCard />
          <div
            data-parallax-depth="0.6"
            className="absolute left-[939px] top-[289px] z-[1] will-change-transform"
          >
            <GateFlagGrid />
          </div>
          <div
            data-parallax-depth="1.2"
            className="absolute left-[138px] top-[980px] z-[3] w-[443.735px] will-change-transform"
          >
            <PluginWindow file="spotlight-22.png" />
          </div>
          <div
            data-parallax-depth="1.45"
            className="absolute left-[367.865px] top-[1192.438px] z-[4] w-[443.134px] will-change-transform"
          >
            <PluginWindow file="spotlight-23.png" />
          </div>
          <div className="absolute left-[957px] top-[1420px] w-[533px]">
            <h3 className="text-[24px] font-bold leading-none">One action instead of hundreds</h3>
            <p className="mt-8 text-[20px] font-light leading-[32px]">
              I designed a bulk management experience that allowed designers to update gate flags
              directly from the CAD browser, automatically updating both the artwork and its
              associated product data.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function CreativeCollage() {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;

    const mouse = { x: 0, y: 0 };
    const layers = [...box.querySelectorAll<HTMLElement>("[data-parallax-depth]")].map((el) => ({
      el,
      depth: Number(el.dataset.parallaxDepth) || 1,
      x: 0,
      y: 0,
    }));

    const onMove = (event: MouseEvent) => {
      const rect = box.getBoundingClientRect();
      const visLeft = Math.max(rect.left, 0);
      const visRight = Math.min(rect.right, window.innerWidth);
      const visTop = Math.max(rect.top, 0);
      const visBottom = Math.min(rect.bottom, window.innerHeight);
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;

      if (!inside || visRight <= visLeft || visBottom <= visTop) {
        mouse.x = 0;
        mouse.y = 0;
        return;
      }

      mouse.x = event.clientX - (visLeft + visRight) / 2;
      mouse.y = event.clientY - (visTop + visBottom) / 2;
    };

    const onLeave = () => {
      mouse.x = 0;
      mouse.y = 0;
    };

    let frame = 0;
    const tick = () => {
      for (const layer of layers) {
        const factor = (layer.depth * -1) / 20;
        const targetX = mouse.x * factor;
        const targetY = mouse.y * factor;
        layer.x += (targetX - layer.x) * 0.05;
        layer.y += (targetY - layer.y) * 0.05;
        layer.el.style.transform = `translate3d(${layer.x}px, ${layer.y}px, 0)`;
      }
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeave);
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(frame);
      for (const layer of layers) layer.el.style.transform = "";
    };
  }, []);

  return (
    <div
      ref={boxRef}
      className="creative-collage relative mt-16 flex flex-col gap-4 overflow-hidden rounded-[25px] bg-[#cfff5e] p-4 lg:mt-[140px] lg:block lg:aspect-[1640/1566] lg:p-0"
    >
      <CreativePlugin
        file="creative-main.png"
        depth={0.45}
        className="lg:absolute lg:left-[16.585%] lg:top-[5.939%] lg:z-[1] lg:h-[48.078%] lg:w-[75.854%]"
        headerClassName="lg:h-[7.067%]"
        dotsClassName="lg:left-[3.15%]"
        bordered
        imageClassName="absolute left-[-2.15%] top-[-2.7%] h-[107.74%] w-[104.3%] max-w-none"
      />
      <CreativePlugin
        file="creative-26.png"
        depth={0.85}
        className="lg:absolute lg:left-[32.012%] lg:top-[56.130%] lg:z-[2] lg:h-[37.484%] lg:w-[36.003%]"
        headerClassName="lg:h-[6.167%]"
        dotsClassName="lg:left-[2.73%]"
        imageClassName="absolute left-[-1.02%] top-0 h-full w-[101.02%] max-w-none"
      />
      <CreativePlugin
        file="creative-11.png"
        depth={1.15}
        className="lg:absolute lg:left-[5.610%] lg:top-[58.429%] lg:z-[3] lg:h-[29.374%] lg:w-[23.440%]"
        headerClassName="lg:h-[9.130%]"
        dotsClassName="lg:left-[6.25%]"
        bordered
        imageClassName="absolute left-0 top-[-0.099%] h-[100.198%] w-full max-w-none"
      />
      <CreativePlugin
        file="creative-09.png"
        depth={1.25}
        className="lg:absolute lg:left-[69.695%] lg:top-[62.261%] lg:z-[4] lg:h-[29.630%] lg:w-[23.415%]"
        headerClassName="lg:h-[9.052%]"
        dotsClassName="lg:left-[6.25%]"
        bordered
        imageClassName="absolute left-0 top-[-13.546%] h-[127.092%] w-full max-w-none"
      />
      <CreativePlugin
        file="creative-08.png"
        depth={1.45}
        className="lg:absolute lg:left-[79.939%] lg:top-[24.266%] lg:z-[5] lg:h-[35.504%] lg:w-[15.183%]"
        headerClassName="lg:h-[7.554%]"
        dotsClassName="lg:left-[9.64%]"
        bordered
        imageClassName="h-full w-full object-cover"
      />
      <CreativePlugin
        file="creative-27.png"
        depth={1.35}
        className="lg:absolute lg:left-[4.878%] lg:top-[13.857%] lg:z-[6] lg:h-[41.124%] lg:w-[23.415%]"
        headerClassName="lg:h-[6.522%]"
        dotsClassName="lg:left-[6.25%]"
        bordered
        imageClassName="h-full w-full object-cover"
      />
    </div>
  );
}

function CreativePlugin({
  file,
  className,
  headerClassName,
  dotsClassName,
  imageClassName,
  bordered = false,
  depth,
}: {
  file: string;
  className: string;
  headerClassName: string;
  dotsClassName: string;
  imageClassName: string;
  bordered?: boolean;
  depth: number;
}) {
  return (
    <div
      data-parallax-depth={depth}
      className={`relative flex flex-col overflow-hidden rounded-[20px] shadow-[8px_8px_40px_rgba(0,0,0,0.25)] will-change-transform ${className}`}
    >
      <div className={`relative flex h-[42px] shrink-0 items-center bg-[#37383f] ${headerClassName}`}>
        <div className={`absolute left-6 flex items-center gap-3 ${dotsClassName}`}>
          <img src={media("dot-red.svg")} alt="" width={14} height={14} className="h-[14px] w-[14px]" />
          <img src={media("dot-yellow.svg")} alt="" width={14} height={14} className="h-[14px] w-[14px]" />
          <img src={media("dot-green.svg")} alt="" width={14} height={14} className="h-[14px] w-[14px]" />
        </div>
      </div>
      <div className={`relative min-h-0 flex-1 overflow-hidden bg-[#2b2b2b] ${bordered ? "border-x-4 border-b-4 border-[#37383f]" : ""}`}>
        <div className="relative aspect-[4/3] lg:aspect-auto lg:h-full">
          <img src={media(file)} alt="" className={imageClassName} />
        </div>
      </div>
    </div>
  );
}

function CommunityGraphic() {
  return (
    <div className="community-card relative mt-16 w-full overflow-hidden rounded-[25px] bg-white lg:mt-[140px]">
      <div className="community-mobile px-5 py-8 lg:hidden">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8">
          <CommunityPerson file="community-color.svg" width={171.671} height={191.015} label={"Color\nDesign"} />
          <CommunityPerson file="community-material.svg" width={170.894} height={192.568} label={"Material\nDesign"} />
        </div>
        <div className="relative mx-auto my-8 h-[168px] w-[168px]">
          <img src={media("community-center.svg")} alt="" width={267.804} height={267.698} className="h-full w-full" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-[#cfff5e]">
            <p className="text-[18px] font-bold leading-none">Office Hours</p>
            <p className="mt-2 text-[16px] font-light leading-[22px]">UX Design</p>
            <p className="text-[16px] font-light leading-[22px]">Product</p>
            <p className="text-[16px] font-light leading-[22px]">Technology</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8">
          <CommunityPerson file="community-ops.svg" width={172.119} height={190.905} label={"Design\nOps"} />
          <CommunityPerson file="community-dev.svg" width={170.598} height={189.379} label={"Footwear\nDev"} />
        </div>
      </div>
      <div className="community-graphic hidden lg:block">
        <img
          src={media("community-lines.svg")}
          alt=""
          width={751.344}
          height={306.527}
          className="absolute left-[167.217px] top-[142.059px]"
        />
        <img
          src={media("community-color.svg")}
          alt=""
          width={171.671}
          height={191.015}
          className="absolute left-[1px] top-[1.999px]"
        />
        <img
          src={media("community-material.svg")}
          alt=""
          width={170.894}
          height={192.568}
          className="absolute left-[912.883px] top-0"
        />
        <img
          src={media("community-ops.svg")}
          alt=""
          width={172.119}
          height={190.905}
          className="absolute left-[-0.224px] top-[397.428px]"
        />
        <img
          src={media("community-dev.svg")}
          alt=""
          width={170.598}
          height={189.379}
          className="absolute left-[915.642px] top-[397.414px]"
        />
        <img
          src={media("community-center.svg")}
          alt=""
          width={267.804}
          height={267.698}
          className="absolute left-[410.989px] top-[146.454px]"
        />
        <p className="absolute left-[196.959px] top-[54.967px] w-[123.975px] text-[24px] font-bold leading-[28px] text-[#0a0a0a]">
          Color
          <br />
          Design
        </p>
        <p className="absolute left-[726.851px] top-[54.967px] w-[164.966px] text-right text-[24px] font-bold leading-[28px] text-[#0a0a0a]">
          Material
          <br />
          Design
        </p>
        <p className="absolute left-[196.959px] top-[463.721px] w-[123.975px] text-[24px] font-bold leading-[30px] text-[#0a0a0a]">
          Design
          <br />
          Ops
        </p>
        <p className="absolute left-[727.851px] top-[463.721px] w-[163.966px] text-right text-[24px] font-bold leading-[28px] text-[#0a0a0a]">
          Footwear
          <br />
          Dev
        </p>
        <p className="absolute left-[469.904px] top-[214.871px] w-[148.969px] text-[24px] font-bold leading-normal text-[#cfff5e]">
          Office Hours
        </p>
        <div className="absolute left-[469.904px] top-[255.846px] w-[148.969px] text-[24px] font-light leading-[32px] text-[#cfff5e]">
          <p>UX Design</p>
          <p>Product</p>
          <p>Technology</p>
        </div>
      </div>
    </div>
  );
}

function CommunityPerson({
  file,
  width,
  height,
  label,
}: {
  file: string;
  width: number;
  height: number;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <img src={media(file)} alt="" width={width} height={height} className="h-[88px] w-auto" />
      <p className="whitespace-pre-line text-[16px] font-bold leading-[20px] text-[#0a0a0a]">{label}</p>
    </div>
  );
}

function SmartLineArtSection() {
  return (
    <section
      data-tone="black"
      data-smart-line-art
      className="smart-line-art bg-[#0a0a0a] pt-[310px] pb-0 text-white lg:pt-[min(500px,calc(100vh-500px))]"
    >
      <div className="designers-frame mx-auto">
        <div>
          <h2 className="text-[clamp(36px,3.33vw,64px)] font-bold leading-[1.15]">Smart Line Art</h2>
          <div className="mt-10 grid gap-6 lg:mt-16 lg:grid-cols-2 lg:gap-10">
            <h3 className="text-[24px] font-bold">What if the artwork was the data?</h3>
            <div className="max-w-[808px] text-[20px] font-light leading-[32px]">
              <p>
                Footwear developers manually translated finished artwork into component-level color
                information for the bill of materials, duplicating decisions designers had already made.
              </p>
              <p className="mt-8">
                Working with Adobe, we explored a concept that connected identifiable parts within
                footwear line art to structured product data. As designers colored the shoe, the
                system could capture those decisions, eliminating redundant data entry and supporting
                downstream development and 3D workflows.
              </p>
            </div>
          </div>
        </div>
        <SmartLineArtGraphic />
      </div>
    </section>
  );
}

function SmartLineArtGraphic() {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;

    const pointer = { x: 0, y: 0, active: false };
    const layers = [...box.querySelectorAll<HTMLElement>("[data-parallax-depth]")].map((el) => ({
      el,
      depth: Number(el.dataset.parallaxDepth) || 1,
      x: 0,
      y: 0,
    }));

    const onMove = (event: MouseEvent) => {
      const rect = box.getBoundingClientRect();
      const visLeft = Math.max(rect.left, 0);
      const visRight = Math.min(rect.right, window.innerWidth);
      const visTop = Math.max(rect.top, 0);
      const visBottom = Math.min(rect.bottom, window.innerHeight);
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom &&
        visRight > visLeft &&
        visBottom > visTop;

      pointer.active = inside;
      if (!inside) return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };

    const onLeave = () => {
      pointer.active = false;
    };

    const clamp = (value: number, max: number) => Math.max(-max, Math.min(max, value));

    let frame = 0;
    const tick = () => {
      const boxRect = box.getBoundingClientRect();
      const visLeft = Math.max(boxRect.left, 0);
      const visRight = Math.min(boxRect.right, window.innerWidth);
      const visTop = Math.max(boxRect.top, 0);
      const visBottom = Math.min(boxRect.bottom, window.innerHeight);
      const sharedX = pointer.active ? pointer.x - (visLeft + visRight) / 2 : 0;
      const sharedY = pointer.active ? pointer.y - (visTop + visBottom) / 2 : 0;

      for (const layer of layers) {
        let targetX = 0;
        let targetY = 0;
        if (pointer.active) {
          const rect = layer.el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2 - layer.x;
          const cy = rect.top + rect.height / 2 - layer.y;
          const localX = pointer.x - cx;
          const localY = pointer.y - cy;
          const maxShift = 26 * layer.depth;
          // Shared motion keeps every box moving; local motion separates each box.
          targetX = clamp(sharedX * layer.depth * -0.05 + localX * layer.depth * -0.04, maxShift);
          targetY = clamp(sharedY * layer.depth * -0.05 + localY * layer.depth * -0.04, maxShift);
        }
        layer.x += (targetX - layer.x) * 0.08;
        layer.y += (targetY - layer.y) * 0.08;
        layer.el.style.transform = `translate3d(${layer.x}px, ${layer.y}px, 0)`;
      }
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeave);
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(frame);
      for (const layer of layers) layer.el.style.transform = "";
    };
  }, []);

  return (
    <div
      ref={boxRef}
      className="smart-line-art-graphic relative mt-16 flex flex-col gap-4 overflow-hidden rounded-[25px] bg-[#cfff5e] p-4 lg:mt-[140px] lg:block lg:aspect-[1640/2700] lg:p-0"
    >
      <div className="grid grid-cols-2 gap-3 lg:contents">
        <SmartLineArtCard
          file="sla-airmax95.png"
          alt="Air Max 95 line art"
          depth={1.35}
          radiusClassName="rounded-[10px]"
          className="lg:absolute lg:left-[8.537%] lg:top-[11.037%] lg:z-[1] lg:h-[10.074%] lg:w-[16.585%]"
        />
        <SmartLineArtCard
          file="sla-airmaxplus.png"
          alt="Air Max Plus line art"
          depth={1.45}
          radiusClassName="rounded-[10px]"
          className="lg:absolute lg:left-[8.537%] lg:top-[22.963%] lg:z-[2] lg:h-[10.074%] lg:w-[16.585%]"
        />
        <SmartLineArtCard
          file="sla-airmax97.png"
          alt="Air Max 97 line art"
          depth={1.15}
          radiusClassName="rounded-[10px]"
          className="lg:absolute lg:left-[21.341%] lg:top-[5.185%] lg:z-[3] lg:h-[10.074%] lg:w-[16.585%]"
        />
        <SmartLineArtCard
          file="sla-airmax90.png"
          alt="Air Max 90 line art"
          depth={1.25}
          radiusClassName="rounded-[10px]"
          className="lg:absolute lg:left-[21.402%] lg:top-[17.852%] lg:z-[4] lg:h-[10.074%] lg:w-[16.585%]"
        />
      </div>
      <SmartLineArtCard
        file="sla-react.png"
        alt="Air Max 270 React line art with labeled parts"
        depth={0.55}
        radiusClassName="rounded-[6px]"
        className="lg:absolute lg:left-[40.610%] lg:top-[8.667%] lg:z-[5] lg:h-[20.889%] lg:w-[51.098%]"
      />
      <div
        className="relative lg:absolute lg:left-[8.537%] lg:top-[38.222%] lg:z-[6] lg:h-[30.556%] lg:w-[83.171%]"
        style={{ filter: "drop-shadow(8px 8px 40px rgba(0, 0, 0, 0.25))" }}
      >
        <div className="flex h-full flex-col overflow-hidden rounded-[20px]">
          <div className="flex h-[42px] shrink-0 items-center gap-3 bg-[#37383f] px-[21px] lg:h-[7.069%]">
            <img src={media("dot-red-lg.svg")} alt="" width={20} height={20} className="h-[14px] w-[14px] lg:h-[20px] lg:w-[20px]" />
            <img src={media("dot-yellow-lg.svg")} alt="" width={20} height={20} className="h-[14px] w-[14px] lg:h-[20px] lg:w-[20px]" />
            <img src={media("dot-green-lg.svg")} alt="" width={20} height={20} className="h-[14px] w-[14px] lg:h-[20px] lg:w-[20px]" />
          </div>
          <div className="relative aspect-[1364/767] overflow-hidden bg-white lg:aspect-auto lg:min-h-0 lg:flex-1">
            <video
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
            >
              <source src={media("sla-prototype.mp4")} type="video/mp4" />
            </video>
          </div>
        </div>
      </div>
      <SmartLineArtTrail />
    </div>
  );
}

function SmartLineArtCard({
  file,
  alt,
  depth,
  radiusClassName,
  className,
}: {
  file: string;
  alt: string;
  depth: number;
  radiusClassName: string;
  className: string;
}) {
  return (
    <div
      data-parallax-depth={depth}
      className={`relative will-change-transform ${className}`}
      style={{ filter: "drop-shadow(8px 8px 40px rgba(0, 0, 0, 0.25))" }}
    >
      <img src={media(file)} alt={alt} className={`block h-auto w-full lg:h-full lg:object-cover ${radiusClassName}`} />
    </div>
  );
}

function ClosingSection() {
  return (
    <section
      data-tone="black"
      data-closing
      className="closing-statement flex min-h-screen items-center justify-center bg-[#0a0a0a] px-6 py-24"
    >
      <div className="flex w-full max-w-[641px] flex-col items-center text-center">
        <img src={media("swoosh.svg")} alt="" width={219} height={75} className="h-[75px] w-[219px]" />
        <h2 className="mt-[52px] text-[clamp(36px,4.2vw,64px)] font-extrabold leading-[1.203] text-white">
          More Time to Create
        </h2>
        <p className="mt-[23px] max-w-[534px] text-[20px] font-light leading-[32px] text-white">
          Our goal wasn&apos;t to change how designers designed shoes. It was to change how Nike
          captured the decisions they were already making.
        </p>
        <a
          href={`mailto:${siteConfig.email}`}
          className="btn-glow mt-16 inline-flex items-center justify-center rounded-[145px] border border-white px-10 py-5 font-inter text-[20px] font-extrabold leading-[24px] text-white lg:mt-[140px] lg:px-16 lg:py-6 lg:text-[24px]"
        >
          Get In Touch
        </a>
      </div>
    </section>
  );
}

const caseFooterReveal =
  "max-w-0 overflow-hidden whitespace-nowrap text-[12px] font-normal leading-[24px] opacity-0 transition-[max-width,opacity,margin] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:ml-2.5 group-hover:max-w-[8rem] group-hover:opacity-100 group-focus-visible:ml-2.5 group-focus-visible:max-w-[8rem] group-focus-visible:opacity-100";

function CaseFooter() {
  return (
    <div className="contact-dock flex items-center gap-3 font-inter">
      <a
        href={`mailto:${siteConfig.email}`}
        aria-label="Email Me"
        className="btn-glow group inline-flex h-[38px] items-center justify-center rounded-[25px] border border-current px-[6px] font-inter text-[12px] font-normal leading-[24px] hover:px-[17px] focus-visible:px-[17px]"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
          <path
            d="M5 5H19C20.1046 5 21 5.89543 21 7V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7C3 5.89543 3.89543 5 5 5Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M3 7L12 13L21 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className={caseFooterReveal}>Email Me</span>
      </a>
      <a
        href={siteConfig.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="LinkedIn"
        className="btn-glow group inline-flex h-[38px] items-center justify-center rounded-[25px] border border-current px-[10px] hover:px-[17px] focus-visible:px-[17px]"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
          <path
            d="M0 1.14614C0 0.513313 0.526012 0 1.17491 0H14.8251C15.474 0 16 0.513315 16 1.14614V14.8539C16 15.4869 15.474 16 14.8251 16L1.17491 16C0.526012 16 0 15.4869 0 14.8539V1.14614ZM4.94338 13.3937V6.16876H2.54196V13.3937H4.94338ZM3.74266 5.18232C4.58008 5.18232 5.10131 4.62753 5.10131 3.9342C5.0857 3.22527 4.58008 2.68587 3.75854 2.68587C2.93709 2.68587 2.4 3.22527 2.4 3.9342C2.4 4.62753 2.92112 5.18232 3.72701 5.18232H3.74266ZM8.6514 13.3937V9.35897C8.6514 9.14304 8.667 8.92732 8.73042 8.77296C8.90401 8.34153 9.29915 7.89471 9.96255 7.89471C10.8315 7.89471 11.1791 8.55725 11.1791 9.52851V13.3937H13.5803V9.251C13.5803 7.03184 12.3956 5.99922 10.8156 5.99922C9.54177 5.99922 8.9706 6.69937 8.65146 7.19167V7.21656H8.63543C8.6407 7.20832 8.64605 7.20003 8.65146 7.19167V6.16876H6.25007C6.28158 6.8467 6.25007 13.3937 6.25007 13.3937H8.6514Z"
            fill="currentColor"
          />
        </svg>
        <span className={caseFooterReveal}>LinkedIn</span>
      </a>
    </div>
  );
}
