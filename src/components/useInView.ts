"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Whether an element has come up into the window. It latches: once in, it
 * stays in, so an entrance plays once and isn't taken back by scrolling past.
 *
 * The bottom margin holds the moment back until the element is a little way
 * clear of the bottom edge, so it is seen arriving rather than already done.
 */
export function useInView<T extends Element>(margin = "0px 0px -10% 0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { rootMargin: margin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [margin]);

  return [ref, inView] as const;
}
