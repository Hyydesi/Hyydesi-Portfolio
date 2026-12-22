import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { atLeast, type Box, place, u } from "./CaseFrame";
import { GlyphLottery } from "./GlyphLottery";
import { HighlightText } from "./HighlightText";
import { LoopVideo } from "./LoopVideo";

/**
 * Qash's case study (Figma 447:27845), the run of sections between the
 * write-up and the next project: what Qash is, the story in six chapters, and
 * the product screen by screen.
 *
 * The file sets it in Inter, semibold where it wants weight. Here it is set in
 * Unica77 like the write-up above it and the other case studies; that face
 * has only its regular cut, so the headings keep their size but not their
 * weight, and the names the file bolds in the pivot are picked out in Qash's
 * blue instead, the way Klever's story picks out its words in lime.
 *
 * Every length is Figma's pixels on the 1440 frame, in `cqw` of the page,
 * with a floor under the type; below `lg` the rows stack.
 */

const A = "/assets/works/qash";

const BLUE = "text-[#066eff]";
const SOFT = "text-[#6b6b6b]";
const RULE = "h-px bg-[#ccc]";

/** `n` on the 1440 frame, never under `min` pixels. */
const px = (n: number, min: number) => atLeast(u(n), min);

/** The blue eyebrow over each part, 14/16 spaced 8%, in capitals. */
const EYEBROW: CSSProperties = {
  fontSize: px(14, 12),
  lineHeight: 16 / 14,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};
/** The parts' headings, 44/54. */
const TITLE: CSSProperties = { fontSize: px(44, 30), lineHeight: 54 / 44 };
/**
 * How wide the copy runs: 864 of the 1440 frame, about three fifths of the
 * window, so the larger type still keeps to a comfortable line — and never held
 * under 600, which on a tablet would leave half the page bare.
 */
const MEASURE = `max(${u(864)}, 600px)`;
/** The line under a heading, 26 on 1.2 — up from Figma's 22/34. */
const SUB: CSSProperties = { fontSize: px(26, 20), lineHeight: 1.2, maxWidth: MEASURE };
/** The chapters' headings ("01 The pivot"), 30/40, in the bold cut. */
const CHAPTER: CSSProperties = { fontSize: px(30, 24), lineHeight: 40 / 30, fontWeight: 700 };
/** The reads, 24 on 1.25 — up from Figma's 19/30 — kept to the measure. */
const READ: CSSProperties = { fontSize: px(24, 18), lineHeight: 1.25, maxWidth: MEASURE };

/** The definition's three screens, each on its photograph. */
const SCREENS = [
  { src: "def-1.webp", alt: "Qash sign-up: create your account with an email" },
  { src: "def-2.webp", alt: "Qash employee list with each person's payout currency" },
  { src: "def-3.webp", alt: "Qash team settings with members and their roles" },
];

const FIGURES = [
  { value: "$300K", label: "Grant funding, top-10 on Miden" },
  { value: "1 of 11", label: "Projects in the Miden ecosystem" },
  { value: "50+", label: "Payout countries" },
];

export function QashCaseStudy() {
  return (
    // `text-pretty` throughout, so no paragraph or caption leaves one word alone on its
    // last line; headings, too short for that to help, are balanced instead.
    <div className="flex flex-col bg-canvas font-text text-pretty text-strong [&_h2]:text-balance [&_h3]:text-balance">
      {/* 501:27618 — what Qash is, its three screens and its numbers. */}
      <section
        className="flex flex-col"
        style={{ paddingInline: px(80, 20), paddingBlock: px(90, 64), gap: px(24, 20) }}
      >
        <p className={BLUE} style={EYEBROW}>
          01 Definition
        </p>
        <h2 style={TITLE}>What is Qash?</h2>
        <p style={SUB}>The business account for companies that run on stablecoins.</p>
        <p style={READ}>
          Qash is a business account for companies that already live on-chain. You sign up with an
          email, add your team and your clients once, and from then on payroll, invoices and
          treasury all run from the same place. Money comes in from any chain or any bank, and goes
          out as crypto or local fiat on the date you pick.
        </p>
        <p style={READ}>
          No US entity, no seed phrase, no spreadsheet. We built it on Miden so the amounts stay
          private - nobody really wants their payroll readable by&nbsp;a&nbsp;stranger&nbsp;with&nbsp;a&nbsp;block&nbsp;explorer.
        </p>
        <div className="flex flex-col gap-2 md:flex-row">
          {SCREENS.map((screen) => (
            <div
              key={screen.src}
              className="relative min-w-0 flex-1 overflow-hidden rounded-[12px]"
              style={{ aspectRatio: "1364 / 1352" }}
            >
              <Image
                src={`${A}/${screen.src}`}
                alt={screen.alt}
                fill
                sizes="(min-width: 48rem) 30vw, 100vw"
                quality={90}
                className="object-cover"
              />
            </div>
          ))}
        </div>
        <div className={RULE} />
        <dl className="flex flex-col gap-8 md:flex-row" style={{ paddingBlock: px(40, 24) }}>
          {FIGURES.map((figure, i) => (
            <div key={figure.value} className="flex flex-1 flex-col" style={{ gap: px(10, 6) }}>
              {/* The label is the term, but the file draws the figure first. */}
              <dt className={`order-2 ${SOFT}`} style={{ fontSize: px(15, 14), lineHeight: 22 / 15 }}>
                {figure.label}
              </dt>
              {/* A size up from the file's 52, at the reels' own 1.1 line. */}
              <dd className="order-1" style={{ fontSize: px(64, 46), lineHeight: 1.1 }}>
                {/* Drawn as the row comes up, each figure a beat after the one before. */}
                <GlyphLottery text={figure.value} lineHeight={1.1} accent="#066eff" delay={i * 200} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 439:27077 — the account in one paragraph, set like the file in Unica77
          at -5%, lighting up letter by letter as it is scrolled through. */}
      <HighlightText
        className="tracking-[-0.05em] max-lg:!w-auto"
        style={{
          width: u(979),
          marginLeft: px(80, 20),
          marginRight: px(80, 20),
          marginTop: px(40, 32),
          fontSize: px(40, 26),
          lineHeight: 1.3,
        }}
        text="A business account built for teams that already live on-chain but still bank like it's 2015. A company signs up with an email, adds its people and clients once, and from then on pays salaries, sends invoices and holds treasury from a single dashboard. Money arrives from any chain or any bank, lands as USD stablecoin, and goes back out as crypto or local fiat on the date the company sets. Funds never leave the company's custody, and payroll amounts stay private on-chain."
      />

      {/* 447:27846 — the dashboard coming up on the laptop, the file's video
          cut to the frame it shows of it. */}
      <div
        role="img"
        aria-label="The Qash dashboard coming up on a laptop on a wooden stool"
        className="relative overflow-hidden rounded-[12px]"
        style={{ aspectRatio: "1320 / 919", marginInline: px(60, 16), marginTop: px(40, 32) }}
      >
        <LoopVideo
          src={`${A}/dashboard.mp4`}
          small={`${A}/dashboard-small.mp4`}
          poster={`${A}/dashboard-poster.webp`}
          fromTheTop
          className="size-full object-cover"
        />
      </div>

      {/* 498:38326 — the story, as far as its second chapter. */}
      <section
        className="flex flex-col"
        style={{ paddingInline: px(60, 20), paddingTop: px(170, 96), paddingBottom: px(90, 64) }}
      >
        <div className="flex flex-col" style={{ gap: px(24, 20) }}>
          <p className={BLUE} style={EYEBROW}>
            02 The Story
          </p>
          <h2 style={TITLE}>Six chapters, one deadline.</h2>
          <p className="text-muted" style={SUB}>
            From one afternoon meeting to a public beta before Christmas.
            Here&nbsp;is&nbsp;how&nbsp;it&nbsp;actually&nbsp;went.
          </p>
        </div>

        <Divider />

        {/* 498:38332 — the pivot, the old app and the new one. */}
        <Chapter title="01 · The pivot">
          <div className="flex flex-col" style={{ ...READ, gap: px(30, 24) }}>
            <p>
              It started as Q3X, a simple transfer app on <Name>Miden</Name>. One afternoon{" "}
              <Name>Ju Peng</Name> - our founder and PM - called me up for a 1-on-1 and rebuilt the
              whole thing out loud: what if it paid salaries in stablecoin instead, for companies
              and freelancers anywhere in the world? I walked out of that room
              with&nbsp;a&nbsp;different&nbsp;product&nbsp;to&nbsp;design.
            </p>
            <p>
              There were four of us. <Name>Ju Peng</Name> drove the product and did the talking
              with users. <Name>Ken</Name>, our senior developer, turned the idea into something
              that actually ran on <Name>Miden</Name>, and kept telling me what the chain could and
              could not do. <Name>Nam</Name>, our design lead, sat in as my mentor and reviewed the
              hard calls whenever I got stuck. I owned the design: the brand, the system, social
              media and&nbsp;every&nbsp;screen&nbsp;in&nbsp;the&nbsp;product.
            </p>
          </div>
          {/* 514:42819 — the desk it was drawn at, two squares, and the old
              app's whole board under them. */}
          <div className="flex flex-col" style={{ gap: px(24, 20) }}>
            <Row>
              <Photo src="pivot-desk.png" alt="The desk Qash was designed at: a laptop and a monitor with the app open" />
              <Photo src="pivot-screens.png" alt="After Effects and Figma open side by side on the Qash screens" />
            </Row>
            <Slot caption="Qash before revamp" captionSize={14} center>
              <Board w={1320} h={648} className="bg-[#5c5c5c]">
                <Shot
                  src="before-revamp.png"
                  box={[0, 0.375, 1320, 648]}
                  frame={[1320, 648]}
                  radius={6}
                  alt="Every screen of the old app, Q3X, laid out on one board"
                />
              </Board>
            </Slot>
          </div>
        </Chapter>

        <Divider />

        {/* 498:38343 — the spec redrawn as a sitemap and flows. */}
        <Chapter title="02 · Turning documents into flows" gap={20}>
          <p style={READ}>
            The spec came to me as walls of text. I redrew it with Ju Peng as sitemaps and user
            flows, again and again, until every feature had a shape and a reason to exist. Payroll,
            invoices, payment links, earning - we argued about each one on the board before I drew
            a single screen.
          </p>
          <Row>
            <Slot caption="I have structured the features into a sitemap so the team can get a clear overview">
              <Board w={648} h={900} className="bg-[#dadada]">
                <Shot src="sitemap.webp" box={[49, 35.375, 551, 833]} frame={[648, 900]} alt="The Qash sitemap" />
              </Board>
            </Slot>
            <div className="flex min-w-0 flex-1 flex-col justify-center" style={{ gap: px(24, 20) }}>
              <Slot caption="Jupeng drew it on Excalidraw to explain his ideas">
                <Board w={648} h={424} className="bg-[#dadada]">
                  <Shot
                    src="excalidraw.webp"
                    box={[35, 54.375, 578, 315]}
                    frame={[648, 424]}
                    alt="Ju Peng's Excalidraw board of how Qash fits together"
                  />
                </Board>
              </Slot>
              <Slot caption="The first draft userflow i made">
                <Board w={648} h={424} className="bg-[#dadada]">
                  <Shot
                    src="userflow.webp"
                    box={[72, 18.375, 504, 388]}
                    frame={[648, 424]}
                    alt="The first draft of the Qash team and payroll user flows"
                  />
                </Board>
              </Slot>
            </div>
          </Row>
        </Chapter>

        <Divider />

        {/* 498:38354 — the old look against the new. */}
        <Chapter title={'03 · From "web3 game" to "trusted"'} gap={20}>
          <p style={READ}>
            The old UI looked like a game, and for a payroll product that is the fastest way to
            look like a scam. So I traded neon for restraint: a blue that feel the trust, more
            white space make it simple and clean , a neutral grey scale, and one accent for
            anything that all things make Qash more professional at the first look.
          </p>
          <Row>
            <Slot caption="BEFORE - Q3X UI" captionSize={14}>
              <Board w={648} h={648} className="bg-[#5c5c5c]">
                <Shot src="q3x-1.webp" box={[92, 47.375, 462, 269]} frame={[648, 648]} radius={6} alt="Q3X address book" />
                <Shot
                  src="q3x-2.webp"
                  box={[93, 329.375, 462, 269]}
                  frame={[648, 648]}
                  radius={6}
                  alt="Q3X payment requests"
                />
              </Board>
            </Slot>
            <Slot caption="AFTER - QASH UI" captionSize={14}>
              <Board w={648} h={648} className="bg-[#dadada]">
                <Shot src="qash-1.webp" box={[90, 31.375, 468, 293]} frame={[648, 648]} radius={6} alt="Qash overview" />
                <Shot src="qash-2.webp" box={[90, 343.375, 468, 272]} frame={[648, 648]} radius={6} alt="Qash contacts" />
              </Board>
            </Slot>
          </Row>
        </Chapter>

        <Divider />

        {/* 498:38368 — the mark: its grid, the lockup, the loading mark and its construction. */}
        <Chapter title="04 · One logo, a lot of sketches" gap={20}>
          <p style={READ}>
            I sketched the mark more times than I would like to admit. The one we kept holds its
            blue and green on any surface while the wordmark flips with the background, small
            enough for a favicon, calm enough to sit on an invoice.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2" style={{ gap: px(24, 16) }}>
            <Board w={648} h={436.467} className="bg-white">
              <Shot src="logo-grid.png" box={[0, 0, 648, 436.467]} frame={[648, 436.467]} alt="The Qash lockup on its clearspace grid" />
            </Board>
            <Board w={648} h={436.467} className="bg-white">
              {/* 514:42789 — the lockup, 391 × 148.6 in the middle: the symbol
                  overhangs its box to the left, the wordmark sits in the rest. */}
              <div
                role="img"
                aria-label="The Qash lockup: the symbol in blue and green, and the wordmark"
                className="absolute top-1/2 left-1/2 -translate-1/2"
                style={{ width: "60.34%", aspectRatio: "391 / 148.595" }}
              >
                <Image
                  src={`${A}/logo-symbol.svg`}
                  alt=""
                  width={146.579}
                  height={148.533}
                  className="absolute top-0 h-auto"
                  style={{ left: `${(-13.01 / 391) * 100}%`, width: `${(146.579 / 391) * 100}%` }}
                />
                <Image
                  src={`${A}/logo-wordmark.svg`}
                  alt=""
                  width={247.158}
                  height={97.319}
                  className="absolute"
                  style={{ inset: "24.48% 0.01% 10.03% 36.77%" }}
                />
              </div>
            </Board>
            <Board w={648} h={436.467} className="bg-white">
              {/* 514:42801 — the loading mark, 544 square, 43 above the card's top. */}
              <div className="absolute left-1/2 -translate-x-1/2" style={{ top: `${(-43.09 / 436.467) * 100}%`, width: `${(544 / 648) * 100}%`, aspectRatio: "1" }}>
                <Image src={`${A}/logo-loading.webp`} alt="The Qash mark animating as a loader" fill unoptimized className="object-cover" />
              </div>
            </Board>
            <Board w={648} h={436.467} className="bg-white">
              <Shot src="logo-construction.png" box={[0, 0, 648, 436.467]} frame={[648, 436.467]} alt="The Qash symbol's construction from circles" />
            </Board>
          </div>
        </Chapter>

        <Divider />

        {/* 498:38379 — the brand guide and the design system. */}
        <Chapter title="05 · The system, and two months to Christmas" gap={20}>
          <p style={READ}>
            This period is quite intense, as I have to juggle three things at once: building a
            design system, working on a rebrand, and familiarizing myself with new features
            through documentation provided by the PM. Everyone on the team had to give 200% effort
            because the beta version must be finished before Christmas, we had about two months.
            That was the most stressful phase of the project, but fortunately, we met the deadline
            and completed everything successfully.
          </p>
          <div className="flex flex-col" style={{ gap: px(20, 16) }}>
            <Board w={1320} h={804} className="bg-[#066eff]">
              <Shot
                src="system-guide.png"
                box={[57, 59.94, 1206, 685]}
                frame={[1320, 804]}
                alt="Pages of the Qash brand guide: clearspace, usage, grid, scalability, colour, type"
              />
            </Board>
            <Board w={1320} h={648} className="bg-[#dadada]">
              <Shot src="system-pages.png" box={[56, 67.94, 162, 512]} frame={[1320, 648]} alt="The design system's pages in Figma" />
              <Shot
                src="system-tokens.png"
                box={[229, 67.94, 487, 411]}
                frame={[1320, 648]}
                align="left"
                alt="The design system's colour tokens, dark and light"
              />
              <Shot src="system-inside.png" box={[726, 67.94, 538, 363]} frame={[1320, 648]} alt="What is inside the design system" />
            </Board>
          </div>
        </Chapter>

        <Divider />

        {/* 498:38390 — the beta: what went out with it, the events, and the launch video. */}
        <Chapter title="06 · Beta, and the people who showed up" gap={20}>
          <p style={READ}>
            We put the beta out for the community to break. <Name>Nam</Name> and I followed it
            with social posts, merch, an announcement video and attend a few Web3 events for
            promotional purposes. The release got a warm response from the community and from the{" "}
            <Name>Miden team</Name>, plus a steady stream of feedback that went straight into the
            next round. Since then it has been the same loop: ship, listen, fix, repeat.
          </p>
          {/* 498:38393 — two to a row, 24 apart each way. Each card's pictures
              are cut, tilted and overlapped in the file, so each is flattened
              out of it at 2×. */}
          <div className="grid grid-cols-1 lg:grid-cols-2" style={{ gap: px(24, 20) }}>
            {BETA.map((card) => (
              <Slot key={card.src} caption={card.caption}>
                <Board w={648} h={424} className="bg-white">
                  <Shot src={card.src} box={[0, 0, 648, 424]} frame={[648, 424]} alt={card.alt} />
                </Board>
              </Slot>
            ))}
            {/* 526:45583 — the launch video: seconds 10 to 25 of the motion
                reel, cut to the card's shape. */}
            <Slot caption="Qash beta version launch video">
              <Board w={648} h={424} className="bg-white">
                <div role="img" aria-label="The Qash beta launch video" className="absolute inset-0">
                  <LoopVideo
                    src={`${A}/launch.mp4`}
                    small={`${A}/launch-small.mp4`}
                    poster={`${A}/launch-poster.webp`}
                    fromTheTop
                    className="size-full object-cover"
                  />
                </div>
              </Board>
            </Slot>
          </div>
        </Chapter>
      </section>

      {/* 498:38403 — the product, screen by screen: the supply screen on a
          monitor across the full width, six cards two to a row, the payroll
          run on its own, four more cards, three to a row, and the toasts
          beside a wall of the rest. Each card's screens sit on a blue or a
          gradient of their own in the file, so each is flattened out of it at
          2× (and to WebP, 800 KB for all seventeen); the file ends on the last
          row, the case study with it. */}
      <section className="flex flex-col" style={{ paddingTop: px(90, 64), paddingBottom: px(16, 8), gap: px(48, 32) }}>
        <div className="flex flex-col" style={{ paddingInline: px(60, 20), gap: px(24, 20) }}>
          <p className={BLUE} style={EYEBROW}>
            03 - UI Screens
          </p>
          <h2 style={TITLE}>Inside the app.</h2>
          <p className={`${SOFT} max-lg:!w-auto`} style={{ ...SUB, width: u(781) }}>
            A look at the screens teams use every day to pay people, send invoices and track their
            balance.
          </p>
        </div>
        {/* 574:43637 — edge to edge, so square-cornered. */}
        <div className="relative w-full" style={{ aspectRatio: "1440 / 810" }}>
          <Image
            src={`${A}/ui-hero.webp`}
            alt="Qash's supply screen on a desktop monitor: supplying USDC to the USDC/SOL vault"
            fill
            sizes="100vw"
            quality={90}
            className="object-cover"
          />
        </div>
        <div className="flex flex-col" style={{ paddingInline: px(16, 8), gap: px(48, 32) }}>
          <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: px(8, 8) }}>
            {SCREENS_UI.map((screen) => (
              <Card key={screen.src} {...screen} w={700} h={538} sizes={HALF} />
            ))}
          </div>
          {/* 550:53862 — 10 lower than the row's foot in the file. */}
          <div style={{ marginTop: px(10, 0) }}>
            <Card
              src="ui-payroll-run.webp"
              alt="A month's payroll run in Qash beside the milestone board its tasks are tracked on"
              w={1408}
              h={810}
              sizes="98vw"
            />
          </div>
          {/* 574:43703 — 8 apart each way, like the six above. */}
          <div className="flex flex-col" style={{ gap: px(8, 8) }}>
            <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: px(8, 8) }}>
              {SCREENS_MORE.map((screen) => (
                <Card key={screen.src} {...screen} w={700} h={538} sizes={HALF} />
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3" style={{ gap: px(8, 8) }}>
              {SCREENS_FLOWS.map((screen) => (
                <Card key={screen.src} {...screen} w={464} h={538} sizes={THIRD} />
              ))}
            </div>
            {/* 575:47471 — a third and two thirds, as tall as each other. */}
            <div className="flex flex-col md:flex-row" style={{ gap: px(8, 8) }}>
              <div className="md:flex-[464_1_0]">
                <Card
                  src="ui-toasts.webp"
                  alt="Qash's toasts: an update launched, a transaction sending, a warning, an error, and an update complete"
                  w={464}
                  h={602}
                  sizes={THIRD}
                />
              </div>
              <div className="md:flex-[936_1_0]">
                <Card
                  src="ui-collage.webp"
                  alt="A wall of Qash's other screens: the 404 page, sign-in, settings, invoices and the desktop app"
                  w={936}
                  h={602}
                  sizes="(min-width: 48rem) 65vw, 100vw"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** How wide a card two or three to a row is drawn, for the picture to fetch. */
const HALF = "(min-width: 48rem) 49vw, 100vw";
const THIRD = "(min-width: 48rem) 33vw, 100vw";

/** The UI screens' six cards (549:36643), in the file's order. */
const SCREENS_UI = [
  { src: "ui-overview.webp", alt: "Qash dashboard: treasury balance, money in and out, and the assets held" },
  { src: "ui-contact-book.webp", alt: "Qash contacts: employees with their group and wallet address" },
  { src: "ui-credit-card.webp", alt: "Qash credit card: balance, spending limits and transaction history" },
  { src: "ui-plans.webp", alt: "Qash pricing: choose a plan, Basic, Growth or Business" },
  { src: "ui-notifications.webp", alt: "Qash notifications and wallet assets on mobile" },
  { src: "ui-plan-review.webp", alt: "Qash plan review before payment, on the Growth plan" },
];

/** The two rows of two after the payroll run (574:43684, 574:43697). */
const SCREENS_MORE = [
  { src: "ui-wallet.webp", alt: "Qash on mobile: adding members, the wallet's assets, and today's crypto prices" },
  { src: "ui-team.webp", alt: "Qash team settings: the members of Qash Team and their roles" },
  { src: "ui-earn.webp", alt: "Qash Earn: total supplied, earned and the pools to supply into" },
  { src: "ui-accounts.webp", alt: "Qash multisig accounts: adding members, and Payroll, Earning and Accounting accounts" },
];

/** The row of three (574:43709). */
const SCREENS_FLOWS = [
  { src: "ui-verify.webp", alt: "Qash sign-up: verifying your identity with a code sent by email" },
  { src: "ui-payment-link.webp", alt: "Qash payment links: editing a link, with its preview beside it" },
  { src: "ui-invoice.webp", alt: "Qash invoices: the invoice's details beside its preview" },
];

/** The beta's four picture cards (498:38393), in the file's order. */
const BETA = [
  {
    src: "beta-social.webp",
    caption: "Social posts",
    alt: "Qash social posts: the landing page going live, Token2049, Tokyo, Dubai, picked as a Miden pioneer",
  },
  {
    src: "beta-merch.webp",
    caption: "Merchandise",
    alt: "Qash T-shirts, front, back with a 404 Balance Not Found print, and side",
  },
  {
    src: "beta-events.webp",
    caption: "Actively participate in Web3 events in Tokyo, Dubai, and Singapore",
    alt: "Ju Peng presenting Qash, a meetup round a table, and the ETHTokyo banner",
  },
  {
    src: "beta-miden.webp",
    caption: "Meet and learn from the experiences of Miden members",
    alt: "The team with Miden members in front of the Miden screen, and the Polygon office",
  },
];

/** The rule between the story's chapters, 40 either side. */
function Divider() {
  return <div className={RULE} style={{ marginBlock: px(40, 32) }} />;
}

/** A chapter: its heading and read, then 32 down to its pictures. */
function Chapter({ title, gap = 32, children }: { title: string; gap?: number; children: ReactNode }) {
  const [read, row] = Array.isArray(children) ? children : [children];
  return (
    <section className="flex flex-col" style={{ gap: px(32, 24) }}>
      <div className="flex flex-col" style={{ gap: px(gap, 16) }}>
        <h3 style={CHAPTER}>{title}</h3>
        {read}
      </div>
      {row}
    </section>
  );
}

/** Two pictures side by side, 24 apart; stacked below `lg`. */
function Row({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-start" style={{ gap: px(24, 20) }}>
      {children}
    </div>
  );
}

/** A picture and the caption 10 under it. */
function Slot({
  caption,
  captionSize = 13,
  center = false,
  children,
}: {
  caption: string;
  captionSize?: number;
  center?: boolean;
  children: ReactNode;
}) {
  return (
    <figure className="flex min-w-0 flex-1 flex-col" style={{ gap: px(10, 8) }}>
      {children}
      <figcaption
        className={`${captionSize === 14 ? "text-muted" : SOFT} ${center ? "text-center" : ""}`}
        style={{ fontSize: px(captionSize, 12), lineHeight: 18 / captionSize }}
      >
        {caption}
      </figcaption>
    </figure>
  );
}

/** The ground a slot's screens are laid out on, at the file's proportions, its corners at 12. */
function Board({
  w,
  h,
  className = "",
  children,
}: {
  w: number;
  h: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-[12px] ${className}`}
      style={{ aspectRatio: `${w} / ${h}` }}
    >
      {children}
    </div>
  );
}

/** A picture flattened out of the file whole, at its proportions, its corners at 12. */
function Card({ src, alt, w, h, sizes }: { src: string; alt: string; w: number; h: number; sizes: string }) {
  return (
    <div className="relative w-full overflow-hidden rounded-[12px]" style={{ aspectRatio: `${w} / ${h}` }}>
      <Image src={`${A}/${src}`} alt={alt} fill sizes={sizes} quality={90} className="object-cover" />
    </div>
  );
}

/** A screen laid onto a board at its box. */
function Shot({
  src,
  box,
  frame,
  radius = 0,
  align,
  alt,
}: {
  src: string;
  box: Box;
  frame: readonly [number, number];
  radius?: number;
  /** Where a picture wider than its box is cut from; centred if not given. */
  align?: "left";
  alt: string;
}) {
  return (
    <div
      className="overflow-hidden"
      style={{ ...place(box, frame[0], frame[1]), borderRadius: radius ? px(radius, 4) : undefined }}
    >
      <Image
        src={`${A}/${src}`}
        alt={alt}
        fill
        sizes={`(min-width: 64rem) ${Math.ceil((box[2] / 1440) * 100)}vw, ${Math.ceil((box[2] / 648) * 100)}vw`}
        quality={90}
        className={`object-cover ${align === "left" ? "object-left" : ""}`}
      />
    </div>
  );
}

/** A square photograph, sharing its row with the one beside it. */
function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-[12px]">
      <Image src={`${A}/${src}`} alt={alt} fill sizes="(min-width: 64rem) 46vw, 100vw" quality={90} className="object-cover" />
    </div>
  );
}

/** A name the file sets in bold, picked out in the brand's blue. */
function Name({ children }: { children: ReactNode }) {
  return <strong className={`font-normal ${BLUE}`}>{children}</strong>;
}
