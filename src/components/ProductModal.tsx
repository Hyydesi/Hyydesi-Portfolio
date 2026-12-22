"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LoopVideo } from "@/components/LoopVideo";
import { type ProductFlow, workStories } from "@/data/projects";

/**
 * A flow opened large from /work/product-design (after the reference in
 * Figma 473:27774): the page blurred behind, the plate big on the left with
 * its place in the run and the arrows over its top, and a card on the right
 * with the flow's name, its project, what the project is, a row per fact,
 * a download of the clip or still, and the way on to the project's own page. Square-cornered, as the plates
 * are.
 *
 * Esc or a click on the blur closes it, the arrow keys go through the flows,
 * the page under it stays put, and focus comes back to the plate it was
 * opened from.
 */
export function ProductModal({
  flows,
  index,
  onStep,
  onClose,
}: {
  flows: ProductFlow[];
  index: number;
  /** Go `by` flows on (back, when negative), round the run. */
  onStep: (by: number) => void;
  onClose: () => void;
}) {
  const flow = flows[index];
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  const count = flows.length;
  const step = onStep;

  // In on the next frame, so it eases in rather than appearing.
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
      from?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStep, onClose]);

  if (!flow) return null;
  const [project, ...platforms] = flow.label?.tags ?? [];
  const story = project
    ? workStories.find((s) => s.name.toLowerCase().startsWith(project.toLowerCase()))
    : undefined;
  const name = flow.label?.name ?? flow.title ?? "";
  const facts = [
    ["Project", story?.name ?? project],
    ["Platform", platforms.join(", ")],
    ["Year", story?.year],
  ].filter((fact): fact is [string, string] => !!fact[1]);
  const place = `${String(index + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
  // What Download saves: the clip at full size, or the still.
  const file = flow.video?.src ?? flow.image;
  const fileName = file
    ? `${[project, name].filter(Boolean).join(" - ")}${file.slice(file.lastIndexOf("."))}`
    : undefined;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={name}
      className={`fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto p-4 transition-opacity duration-300 ease-out md:p-8 ${
        shown ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* The page, blurred and washed out behind. */}
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-canvas/70 backdrop-blur-xl"
      />

      <div
        // As large as the window allows: up to 1480 wide, and no wider than
        // keeps the plate (573.18:374) within the window's height.
        style={{ maxWidth: "min(1480px, calc((100vh - 4rem) * 1.5326 + 372px))" }}
        className={`relative flex w-full flex-col gap-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex-row ${
          shown ? "translate-y-0 scale-100" : "translate-y-3 scale-[0.98]"
        }`}
      >
        {/* The plate, large. */}
        <div className="relative isolate aspect-[573.18/374] w-full min-w-0 self-start overflow-hidden bg-[#f8f8f8] lg:w-auto lg:flex-1">
          {flow.video ? (
            <LoopVideo
              key={flow.video.src}
              src={flow.video.src}
              small={flow.video.small}
              poster={flow.video.poster}
              className="pointer-events-none absolute inset-0 size-full object-cover"
            />
          ) : null}
          {flow.image ? (
            <Image
              key={flow.image}
              src={flow.image}
              alt={name}
              fill
              sizes="(min-width: 768px) 70vw, 100vw"
              className="pointer-events-none object-cover"
            />
          ) : null}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 font-text text-[13px] leading-[13px] text-strong uppercase">
            <p className="bg-white px-3 py-2 tabular-nums">{place}</p>
            <div className="flex gap-1 tab:gap-3">
              <Arrow label="Previous flow" flip onClick={() => step(-1)} />
              <Arrow label="Next flow" onClick={() => step(1)} />
            </div>
          </div>
        </div>

        {/* The card. */}
        <aside className="flex w-full shrink-0 flex-col gap-5 bg-white p-6 lg:w-[360px]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-sans text-[18px] leading-[1.2] font-semibold text-strong">{name}</h2>
              {project ? <p className="font-sans text-[14px] text-muted">{story?.name ?? project}</p> : null}
            </div>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="tap grid size-9 shrink-0 place-items-center rounded-full bg-[#eeeeee] text-strong transition-colors hover:bg-[#e2e2e2]"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden>
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
              </svg>
            </button>
          </div>

          {story?.about ? (
            <p className="font-sans text-[14px] leading-[1.5] text-muted">{story.about}</p>
          ) : null}

          <dl className="flex flex-col gap-1.5">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 bg-[#f2f2f2] px-3 py-2.5 font-sans text-[13px]">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right text-strong">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-auto flex flex-col gap-2 pt-6">
            {file ? (
              <a
                href={file}
                download={fileName}
                // Hovered, sand wipes across it and the ink stays dark.
                className="btn-wipe flex items-center justify-center gap-2 border border-[#d9d9d9] px-4 py-3 font-sans text-[14px] font-medium text-strong [--wipe-edge:1px] [--wipe-ink:var(--color-strong)] [--wipe:var(--color-sand)]"
              >
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10" />
                </svg>
                Download
              </a>
            ) : null}
            {story ? (
              <Link
                href={`/work/${story.slug}`}
                className="btn-wipe flex items-center justify-center gap-2 bg-strong px-4 py-3 font-sans text-[14px] font-medium text-white [--wipe-ink:white] [--wipe:var(--color-navy)]"
              >
                View case study
              </Link>
            ) : null}
          </div>
        </aside>
      </div>
    </div>,
    document.body,
  );
}

function Arrow({ label, flip, onClick }: { label: string; flip?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="tap grid size-8 place-items-center bg-white text-strong transition-colors hover:bg-[#eeeeee]"
    >
      <svg
        viewBox="0 0 16 16"
        className={`size-4 ${flip ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M3 8h10M9 4l4 4-4 4" />
      </svg>
    </button>
  );
}
