"use client";

import Image from "next/image";
import { useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { LoopVideo } from "@/components/LoopVideo";
import { type ProductFlow, productFlows, workDeviceFilters } from "@/data/projects";
import { ProductModal } from "./ProductModal";
import { FilterGroup, WorkShell } from "./WorkShell";
import { useIntroSettled } from "./useIntroSettled";

/**
 * /work/product-design (Figma 646:45803): the frame the case studies are in,
 * its rail down to the device alone, over a plate per flow, two across. The
 * device is read off the flow's tags: a mobile app on a phone, a web app, a
 * website or a desktop build on a desktop.
 *
 * However many plates there are, only the clips near the window are fetched
 * and only those in it play (LoopVideo): a long page costs what is on screen.
 */
/** The device a flow is for, from its tags. */
function deviceOf(flow: ProductFlow) {
  const tags = flow.label?.tags.map((tag) => tag.toLowerCase()) ?? [];
  return tags.some((tag) => tag.includes("mobile")) ? "mobile" : "desktop";
}

export function ProductBrowser() {
  const settled = useIntroSettled();
  const [device, setDevice] = useState("all");
  const visible = device === "all" ? productFlows : productFlows.filter((flow) => deviceOf(flow) === device);
  // The flow opened large (ProductModal), by its place in what is shown.
  const [open, setOpen] = useState<number | null>(null);

  return (
    <WorkShell
      service="Product design"
      count={visible.length}
      intro={settled}
      rail={
        <FilterGroup
          label="device"
          options={workDeviceFilters}
          value={device}
          onChange={setDevice}
        />
      }
    >
      {/* Each plate 573.18 × 374 on #f8f8f8 with 16 corners, 8 apart. Its
          clip is the whole plate, ground and all (scripts/product-clip.py),
          so it simply fills it; a blank plate has its name in Unica 24 caps,
          170 wide, low on the left. */}
      {visible.length === 0 ? <EmptyState /> : null}
      <ul className="grid grid-cols-1 gap-2 pt-5 md:grid-cols-2 [@media(hover:none)]:gap-y-6">
        {visible.map(({ title, video, image, fromTheTop, label }, i) => (
          <li key={video?.src ?? image ?? `${title}-${i}`} className="group">
            {/* Square-cornered, the shot filling the frame; pressed, it opens
                large (ProductModal). */}
            <div
              role="button"
              tabIndex={0}
              aria-label={label ? `Open ${label.name}, ${label.tags.join(", ")}` : "Open"}
              onClick={() => setOpen(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setOpen(i);
                }
              }}
              className="relative isolate aspect-[573.18/374] cursor-pointer overflow-hidden bg-[#f8f8f8]"
            >
              {video ? (
                <LoopVideo
                  src={video.src}
                  small={video.small}
                  poster={video.poster}
                  fromTheTop={fromTheTop}
                  className="pointer-events-none absolute inset-0 size-full object-cover"
                />
              ) : null}
              {image ? (
                <Image
                  src={image}
                  alt={label ? `${label.name}, ${label.tags.join(", ")}` : ""}
                  fill
                  sizes="(min-width: 768px) 40vw, 100vw"
                  className="pointer-events-none object-cover"
                />
              ) : null}
              {title ? (
                <p className="absolute bottom-[30px] left-[19px] w-[170px] font-text text-[24px] leading-normal text-black uppercase">
                  {title}
                </p>
              ) : null}
              {/* The flow's name and tags along the top (Figma 650:46079):
                  the name on the left, the tags as grey pills on the right,
                  Unica 13 caps set solid, 12 in, so the bar is 49 tall over
                  25 pills. It waits above the plate and slides down into it
                  while the plate is hovered. */}
              {label ? (
                <Label
                  label={label}
                  className="absolute top-0 right-0 left-[14.82px] flex -translate-y-full p-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 motion-reduce:transition-none [@media(hover:none)]:hidden"
                />
              ) : null}
            </div>
            {/* Where nothing hovers (a phone), the bar would sit over the
                phone in the picture for good, so it goes under the plate
                instead. */}
            {label ? (
              <Label label={label} className="hidden pt-3 [@media(hover:none)]:flex" />
            ) : null}
          </li>
        ))}
      </ul>
      {open !== null ? (
        <ProductModal
          flows={visible}
          index={open}
          onStep={(by) => setOpen((at) => (at === null ? at : (at + by + visible.length) % visible.length))}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </WorkShell>
  );
}

/**
 * A flow's label (after Figma 650:46079): the project it belongs to on the
 * left, on a white pill so it reads over any picture; the flow's name and
 * the rest of its tags (the platform) on grey pills to the right.
 */
function Label({ label, className }: { label: { name: string; tags: string[] }; className: string }) {
  const [project, ...rest] = label.tags;
  return (
    <div
      className={`items-center justify-between gap-3 font-text text-[13px] leading-[13px] text-strong uppercase ${className}`}
    >
      <p className="rounded-full bg-white px-4 py-1.5 whitespace-nowrap">{project ?? label.name}</p>
      <ul className="flex items-center gap-1">
        {(project ? [label.name, ...rest] : rest).map((tag) => (
          <li key={tag} className="rounded-full bg-[#e8e8e8] px-4 py-1.5 whitespace-nowrap">
            {tag}
          </li>
        ))}
      </ul>
    </div>
  );
}
