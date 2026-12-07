import Image from "next/image";

/**
 * What a list shows when there is nothing in it (Figma 879:44271): the figure
 * lying flat in the lettering "Oops, I haven't designed this part of my life
 * yet." — the picture says it, so the words are its alt text.
 */
export function EmptyState({ className = "" }: { className?: string }) {
  return (
    <div className={`flex justify-center py-16 ${className}`}>
      <Image
        src="/assets/empty/oops.png"
        alt="Oops, I haven't designed this part of my life yet."
        width={1122}
        height={1402}
        sizes="320px"
        className="h-auto w-[min(320px,70vw)] select-none"
        draggable={false}
      />
    </div>
  );
}
