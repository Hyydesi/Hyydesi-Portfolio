"use client";

import Image from "next/image";
import { useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { LoopVideo } from "@/components/LoopVideo";
import { type ProductFlow, productFlows, workDeviceFilters } from "@/data/projects";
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
            {/* Clipped by a mask as well as by the rounding: Chrome's plain
                overflow clip lets a dark hairline show round the corners of a
                playing video or a scaled picture inside it. */}
            <div className="relative isolate aspect-[573.18/374] overflow-hidden rounded-[16px] bg-[#f8f8f8] [mask-image:radial-gradient(white,white)]">
              {video ? (
                <LoopVideo
                  src={video.src}
                  small={video.small}
                  poster={video.poster}
                  fromTheTop={fromTheTop}
                  className="pointer-events-none absolute inset-0 size-full rounded-[16px] object-cover"
                />
              ) : null}
              {image ? (
                <Image
                  src={image}
                  alt={label ? `${label.name}, ${label.tags.join(", ")}` : ""}
                  fill
                  sizes="(min-width: 768px) 40vw, 100vw"
                  className="pointer-events-none rounded-[16px] object-cover"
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
    </WorkShell>
  );
}

/** A flow's name, and its tags as grey pills (Figma 650:46079). */
function Label({ label, className }: { label: { name: string; tags: string[] }; className: string }) {
  return (
    <div
      className={`items-center justify-between gap-3 font-text text-[13px] leading-[13px] text-strong uppercase ${className}`}
    >
      {/* On a white pill, as the tags are on theirs, so it reads over any
          picture. */}
      <p className="rounded-full bg-white px-4 py-1.5 whitespace-nowrap">{label.name}</p>
      <ul className="flex items-center gap-1">
        {label.tags.map((tag) => (
          <li key={tag} className="rounded-full bg-[#e8e8e8] px-4 py-1.5 whitespace-nowrap">
            {tag}
          </li>
        ))}
      </ul>
    </div>
  );
}
