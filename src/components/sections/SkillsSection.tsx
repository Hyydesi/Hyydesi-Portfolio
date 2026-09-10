import { skills } from "@/data/site";

export function SkillsSection() {
  return (
    <section className="relative flex min-h-screen items-center justify-center px-6 pt-[72px] pb-[136px]">
      <ul className="flex flex-col items-center gap-[10px] text-center">
        {skills.map((skill, i) => (
          <li
            key={skill}
            className={[
              "font-display text-[32px] leading-[1.1] tracking-[-1.28px] whitespace-nowrap sm:text-[64px] sm:leading-[64px]",
              i === 0 ? "text-graphite" : "text-grey opacity-28",
            ].join(" ")}
          >
            {skill}
          </li>
        ))}
      </ul>
    </section>
  );
}
