import { atLeast, Clip, fluid, Layer, Motion, Plate, Stage, u } from "./CaseFrame";

/**
 * Echo Verse's case study (Figma 336:38102), the run of sections between the
 * write-up and the next project — 1440 wide, with its 2560 twin (343:51295)
 * drawn at 16/9 the size except where noted.
 *
 * Each section's artwork is flattened out of the file at 2×; the words over
 * it are set live, and anything that moves in Figma moves here: the three
 * screen recordings and the GIFs (two converted to video, which loop and play
 * only while on screen) sit in their boxes over the flattened picture, with a
 * picture of just the layers drawn above them in the file on top, so the
 * phone's own interface still covers them.
 */

const A = "/assets/works/echo";

/** Figma's Unica77 runs at -5% tracking everywhere in this file. */
const TIGHT = "font-text tracking-[-0.05em]";

/** Sand eyebrow over a heading, 24 on the 1440 frame. */
const EYEBROW = { fontSize: atLeast(u(24), 14), lineHeight: 1.2 };
/** The section headings, 40/1.2. */
const HEADING = { fontSize: atLeast(u(40), 24), lineHeight: 1.2 };
/** The 24 reads under a picture: 24, opened to 1.4 from Figma's 1.2. */
const READ = { fontSize: atLeast(u(24), 16), lineHeight: 1.4 };

/** Text that, below `lg`, drops its Figma width and runs the window's. */
const WRAP = "max-lg:!w-auto max-lg:px-5 tab:px-[4.167cqw]";

const POSTS: readonly [number, number] = [1392, 652];
const WALL: readonly [number, number] = [1392, 5112];

/** The sticker picker's grid (336:26758): five rows of three, 65.7 square. */
const STICKER_COLS = [647.14, 737.15, 827.16];
const STICKER_ROWS = [2891.1, 2967.31, 3043.52, 3119.73, 3195.95];
const STICKER_FILES = [
  "sticker-1.webp",
  "sticker-2.webp",
  "sticker-3.webp",
  "sticker-4.webp",
  "sticker-5.webp",
  "sticker-6.gif",
  "sticker-7.gif",
  "sticker-8.webp",
  "sticker-9.webp",
  "sticker-10.webp",
  "sticker-11.webp",
  "sticker-12.gif",
  "sticker-13.gif",
  "sticker-14.webp",
  "sticker-15.gif",
];

export function EchoVerseCaseStudy() {
  return (
    <div className="flex flex-col bg-canvas text-ink" style={{ gap: u(16) }}>
      {/* 342:43186 — the mission, and its four cards. */}
      <section className="flex flex-col items-center" style={{ paddingBlock: u(98) }}>
        <div className={`${TIGHT} text-center ${WRAP}`} style={{ width: u(928) }}>
          <p className="text-sand" style={EYEBROW}>
            Our Mission
          </p>
          <h2 style={{ ...HEADING, marginTop: u(16) }}>
            An immersive, intuitive interface with minimalist design and seamless multi-platform
            experience.
          </h2>
        </div>
        <Plate src={`${A}/mission-cards.webp`} w={1130.5} h={402.8} style={{ marginTop: u(49) }} />
      </section>

      {/* 342:43185 — the timeline, then the apps it was measured against. */}
      <section className="mx-auto max-lg:!w-full" style={{ width: u(1281), paddingBottom: u(104.4) }}>
        <div
          className="flex items-center justify-between gap-6 max-lg:flex-col max-lg:items-start"
          style={{ minHeight: u(189) }}
        >
          <div className={`${TIGHT} ${WRAP}`} style={{ width: u(505) }}>
            <p className="text-sand" style={EYEBROW}>
              Project Timeline
            </p>
            <h2 style={{ ...HEADING, marginTop: u(16) }}>
              Staying on Track: Meeting Milestones for Seamless User Connections
            </h2>
          </div>
          <p
            className={`font-text ${WRAP}`}
            style={{ width: u(576.6), fontSize: atLeast(u(20), 15), lineHeight: 1.6 }}
          >
            Echo Verse&rsquo;s timeline emphasizes a user-centered creative process, where each
            phase is designed to enhance connection and usability. We focus on understanding user
            needs, refining features, and delivering a seamless Web3 experience that truly
            connects friends in a decentralized space.
          </p>
        </div>
        <Plate src={`${A}/timeline.webp`} w={1281} h={608} style={{ marginTop: u(70) }} />
        <div
          className="flex items-center max-lg:flex-col max-lg:items-start"
          style={{ marginTop: u(93), paddingLeft: u(85.6), gap: u(144) }}
        >
          <Plate src={`${A}/research-apps.webp`} w={304.5} h={262.6} />
          <p
            className={`${TIGHT} ${WRAP}`}
            style={{ width: u(661.3), fontSize: atLeast(u(24), 16), lineHeight: 1.55 }}
          >
            We researched many Web3 social networking apps, but they are quite rare, and their
            interface and experience are not very good. Therefore, we studied the UX of popular
            global Web2 social apps like Instagram, Facebook, TikTok, Snapchat, WeVerse, and more.
          </p>
        </div>
      </section>

      {/* 342:43374 — the workshops. */}
      <section className="flex flex-col items-center" style={{ paddingBlock: u(79) }}>
        <Plate src={`${A}/meetings.webp`} w={1120} h={289.06} alt="The team in planning meetings" />
        <p
          className={`${TIGHT} text-center ${WRAP}`}
          style={{ ...READ, width: u(684.1), marginTop: u(40) }}
        >
          After that, we began creating wireframes and held meetings with managers and
          stakeholders to discuss features, sitemap, user flow, and timelines for each phase.
        </p>
      </section>

      {/* 342:43748 — the sitemap, and 342:43983 — the user flow. */}
      <Plate src={`${A}/sitemap.webp`} w={1440} h={842} alt="Echo Verse sitemap" />
      <Plate
        src={`${A}/user-flow.webp`}
        w={1392}
        h={838}
        alt="User flow for posting media"
        className="mx-auto"
      />

      {/* 342:43395 — dark mode before, light mode after. The 2560 frame sets
          the read at 36 on a 970 measure rather than scaling it, and keeps
          the section's height, so the room goes under it. */}
      <section
        className="flex flex-col items-center"
        style={{ paddingBlock: u(120.6), minHeight: u(1042) }}
      >
        <Plate src={`${A}/before-after.webp`} w={560} h={566.8} alt="The feed in dark mode, then light mode" />
        <p
          className={`${TIGHT} text-center whitespace-pre-line ${WRAP}`}
          style={{
            width: fluid(700, 970),
            marginTop: u(60),
            fontSize: atLeast(fluid(24, 36), 16),
            lineHeight: 1.3,
          }}
        >
          {
            "When the team started brainstorming the initial UI style for the app, we initially planned for a dark mode. \n\nHowever, after careful consideration, we realized that for a social app targeting a younger audience, light mode would allow us to make everything clearer and more dynamic."
          }
        </p>
      </section>

      {/* 343:44790 and 343:44791 — two lines between the pictures, 64 on the 2560 frame. */}
      <section style={{ paddingBlock: u(180) }}>
        <p
          className={`${TIGHT} mx-auto text-strong ${WRAP}`}
          style={{ width: u(583), fontSize: atLeast(fluid(40, 64), 26), lineHeight: 1.25 }}
        >
          And indeed, it turned out to be the right choice—everything became brighter and more
          engaging.
        </p>
      </section>
      <section style={{ paddingBlock: u(40) }}>
        <p
          className={`${TIGHT} text-strong ${WRAP}`}
          style={{
            width: u(800),
            marginLeft: u(48),
            fontSize: atLeast(fluid(40, 64), 26),
            lineHeight: 1.25,
          }}
        >
          From the first sketches and moodboard, we began developing the design system.
        </p>
      </section>

      {/* 336:40998 — the design system, and 342:44760 — the audio screens. */}
      <Plate src={`${A}/design-system.webp`} w={1392} h={994} alt="Echo Verse design system" className="mx-auto" />
      <Plate src={`${A}/screens-audio.webp`} w={1392} h={652} alt="Audio screens" className="mx-auto" />

      {/* 336:38014 — the welcome recording beside the sign-in screen. */}
      <div className="mx-auto flex" style={{ width: u(1392), gap: u(16) }}>
        <Stage w={688} h={540} className="overflow-hidden bg-white" style={{ borderRadius: u(24) }}>
          <Clip
            src={`${A}/welcome.mp4`}
            small={`${A}/welcome-small.mp4`}
            poster={`${A}/welcome-poster.webp`}
            box={[0, 0, 688, 540]}
            media={[-129, -28, 948, 595]}
            frame={[688, 540]}
          />
        </Stage>
        <Plate src={`${A}/sign-in.webp`} w={688} h={540} alt="Sign-in screen" />
      </div>

      {/* 336:38227 — home post, short video, video and story. */}
      <Stage w={POSTS[0]} h={POSTS[1]}>
        <Layer src={`${A}/posts.webp`} box={[0, 0, ...POSTS]} frame={POSTS} alt="Post types" />
        <Clip
          src={`${A}/post-carousel.mp4`}
          poster={`${A}/post-carousel-poster.webp`}
          box={[430.67, 48, 235.25, 509.13]}
          frame={POSTS}
          radius={20}
          over={`${A}/posts-home-ui.webp`}
        />
        <Clip
          src={`${A}/short-video.mp4`}
          poster={`${A}/short-video-poster.webp`}
          box={[725.95, 48.13, 235.19, 509]}
          frame={POSTS}
          radius={20}
          over={`${A}/posts-short-ui.webp`}
        />
      </Stage>

      {/* 336:38044 — the main feature, a GIF in the file. */}
      <Stage w={1392} h={652} className="overflow-hidden bg-[#f7f7f4]">
        <Clip
          src={`${A}/main-feature.mp4`}
          small={`${A}/main-feature-small.mp4`}
          poster={`${A}/main-feature-poster.webp`}
          box={[104, 0, 1159, 651]}
          frame={[1392, 652]}
        />
      </Stage>

      {/* 336:41026 — profile decorations. The 2560 frame sets the heading at 80. */}
      <Stage w={1392} h={765}>
        <Layer src={`${A}/profile.webp`} box={[0, 0, 1392, 765]} frame={[1392, 765]} alt="An NFT profile frame" />
        <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: u(102) }}>
          {/* The file starts it at 312, a little left of the card's middle. */}
          <h2
            className="font-display normal-case text-[#010101]"
            style={{ fontSize: fluid(60, 80), lineHeight: 1.25, marginRight: u(21) }}
          >
            Make your profile stand out
          </h2>
          <p
            className="font-sans text-[#7b7b7b]"
            style={{ width: u(565), marginTop: u(20), fontSize: u(17.4), lineHeight: 23.2 / 17.4 }}
          >
            You can use Echo points earned from missions to buy profile decorations. These items
            can become NFTs and be auctioned!
          </p>
        </div>
      </Stage>

      {/* 336:40997 — the feed, recorded twice: whole, and close in on a post. */}
      <div className="mx-auto flex" style={{ width: u(1392), gap: u(16) }}>
        <Stage w={688} h={652} className="overflow-hidden bg-[#f7f7f4]" style={{ borderRadius: u(24) }}>
          <Clip
            src={`${A}/main-screens.mp4`}
            small={`${A}/main-screens-small.mp4`}
            poster={`${A}/main-screens-poster.webp`}
            box={[0, 0, 688, 652]}
            media={[-175, 0, 1038, 652]}
            frame={[688, 652]}
          />
        </Stage>
        <Stage w={688} h={652} className="overflow-hidden bg-[#f7f7f4]" style={{ borderRadius: u(24) }}>
          <Clip
            src={`${A}/post-interaction.mp4`}
            small={`${A}/post-interaction-small.mp4`}
            poster={`${A}/post-interaction-poster.webp`}
            box={[0, 0, 688, 652]}
            media={[-283, -130, 1254, 787]}
            frame={[688, 652]}
          />
        </Stage>
      </div>

      {/* 343:44799 — premium, with its floating benefits (343:45462, which
          the file keeps at the top of the page). Heading 80/82 on the 2560 frame. */}
      <Stage w={1392} h={736} className="overflow-hidden bg-white" style={{ borderRadius: u(24) }}>
        <Layer
          src={`${A}/premium.webp`}
          box={[56, 131, 1271, 562.55]}
          frame={[1392, 736]}
          alt="The premium plan, with its benefits around it"
        />
        <h2
          className="absolute font-display normal-case text-[#010101]"
          style={{ left: u(49), top: u(73), width: fluid(419, 612), fontSize: fluid(60, 80), lineHeight: fluid(58, 82) }}
        >
          Unlock a world of features
        </h2>
      </Stage>

      {/* 343:45520 — the wall of screens, in eight bands, with its moving parts. */}
      <Stage w={WALL[0]} h={WALL[1]}>
        {Array.from({ length: 8 }, (_, i) => (
          <Layer
            key={i}
            src={`${A}/screens-${i + 1}.webp`}
            box={[0, i * 639, 1392, 639]}
            frame={WALL}
            alt={i === 0 ? "More Echo Verse screens" : ""}
          />
        ))}
        <Clip
          src={`${A}/short-video.mp4`}
          poster={`${A}/short-video-poster.webp`}
          box={[42, 2713, 272, 588.68]}
          frame={WALL}
          radius={15.77}
          over={`${A}/screens-short-ui.webp`}
        />
        <Clip
          src={`${A}/post-carousel.mp4`}
          poster={`${A}/post-carousel-poster.webp`}
          box={[636.63, 4137.42, 266.74, 473.04]}
          frame={WALL}
          over={`${A}/screens-camera-ui.webp`}
        />
        {STICKER_FILES.map((file, i) => (
          <Motion
            key={file}
            src={`${A}/${file}`}
            box={[STICKER_COLS[i % 3], STICKER_ROWS[Math.floor(i / 3)], 65.7, 65.7]}
            frame={WALL}
            bg="#181818"
          />
        ))}
        <p
          className="absolute font-display normal-case text-faint"
          style={{ left: u(55), top: u(4985), fontSize: u(36), lineHeight: 1.3 }}
        >
          and +200 more screens.
        </p>
      </Stage>
    </div>
  );
}
