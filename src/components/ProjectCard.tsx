import Image from "next/image";
import type { Project } from "@/data/projects";

export function ProjectCard({
  project,
  caption = true,
}: {
  project: Project;
  /** Home's reel drops the title/tags and lets the photo fill that space instead. */
  caption?: boolean;
}) {
  const { thumb } = project;

  return (
    // Fills whatever width its parent gives it, holding the design's 684:450
    // ratio via aspect-ratio rather than a hard pixel cap — so it scales up
    // to match a wide grid column instead of leaving empty space beside it.
    // Home reuses this exact sizing with caption={false}; only the title/tags
    // block below gets skipped, the photo itself is identical to /work's.
    <article className="group flex w-full flex-col gap-[29px]">
      <div className="relative aspect-[684/450] w-full overflow-hidden">
        {thumb.kind === "image" && (
          <div className="absolute inset-0 overflow-hidden">
            <Image
              src={thumb.src}
              alt={project.title}
              fill
              sizes="(max-width: 900px) 100vw, 687px"
              style={thumb.objectPosition ? { objectPosition: thumb.objectPosition } : undefined}
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </div>
        )}

        {thumb.kind === "video" && (
          <div className="absolute inset-0 overflow-hidden">
            <video
              src={thumb.src}
              autoPlay
              loop
              muted
              playsInline
              style={thumb.objectPosition ? { objectPosition: thumb.objectPosition } : undefined}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </div>
        )}

        {thumb.kind === "inset" && (
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ background: thumb.background }}
          >
            {/* Percentages of the 450px-tall design instead of its raw px
                (41/450, 422/450, 722.568/687) so this still holds proportion
                if the box is ever a different height than the design's. */}
            <div className="absolute top-[9.11%] left-1/2 h-[93.78%] w-[105.2%] -translate-x-1/2 overflow-hidden rounded-xl">
              <Image
                src={thumb.src}
                alt={project.title}
                fill
                sizes="723px"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </div>
        )}

        {thumb.kind === "vimeo" && (
          // Vimeo's `background=1` mode strips the player chrome and
          // auto-plays/loops/mutes on its own. Its iframe can't use
          // object-fit, so — since this clip's 16:9 is wider than the
          // 684:450 box — it's sized by height and centered, letting the
          // overflow-hidden parent crop the sides for the same cover look
          // the file-based videos get.
          <div className="absolute inset-0 overflow-hidden bg-black">
            <iframe
              src={`https://player.vimeo.com/video/${thumb.id}?background=1&autoplay=1&loop=1&muted=1&app_id=122963`}
              allow="autoplay; fullscreen; picture-in-picture"
              loading="lazy"
              title={project.title}
              className="pointer-events-none absolute top-1/2 left-1/2 aspect-video h-full -translate-x-1/2 -translate-y-1/2 transition-transform duration-700 group-hover:scale-105"
            />
          </div>
        )}

        {thumb.kind === "inset-video" && (
          // Centered at the video's own 4:3, not the 105%-wide box tuned for
          // the old 1.71:1 screenshot — that box cropped a chunk off a 4:3
          // clip. Sizing the box to the same ratio means cover and contain
          // both land identically, with nothing cut off.
          <div
            className="absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ background: thumb.background }}
          >
            <div className="relative aspect-[4/3] w-[78%] overflow-hidden rounded-xl">
              <video
                src={thumb.src}
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </div>
        )}
      </div>

      {caption && (
        <div className="flex w-[217px] flex-col gap-1 uppercase [word-break:break-word]">
          <h3 className="font-mono text-[16px] font-bold tracking-[0.32px] text-graphite">
            {project.title}
          </h3>
          {project.tags.map((tag) => (
            <p key={tag} className="font-mono text-[14px] tracking-[0.28px] text-grey">
              {tag}
            </p>
          ))}
        </div>
      )}
    </article>
  );
}
