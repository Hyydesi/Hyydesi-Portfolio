"use client";

import { useEffect, useRef } from "react";

/**
 * For a row that scrolls sideways: where it runs past the window, a mouse can
 * drag it as a finger would. A drag that moved isn't a click, so letting go
 * over an entry doesn't open it.
 */
export function useDragScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    let startX = 0;
    let startScroll = 0;
    let down = false;
    let dragged = false;

    const onDown = (e: PointerEvent) => {
      if (
        e.pointerType !== "mouse" ||
        e.button !== 0 ||
        row.scrollWidth <= row.clientWidth
      )
        return;
      down = true;
      dragged = false;
      startX = e.clientX;
      startScroll = row.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!dragged && Math.abs(dx) < 4) return;
      if (!dragged) {
        dragged = true;
        row.setPointerCapture(e.pointerId);
        row.style.cursor = "grabbing";
      }
      row.scrollLeft = startScroll - dx;
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      row.style.cursor = "";
      if (row.hasPointerCapture(e.pointerId))
        row.releasePointerCapture(e.pointerId);
    };
    const onClick = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // Links drag as pictures of themselves by default, which would take over.
    const onDragStart = (e: DragEvent) => e.preventDefault();

    row.addEventListener("pointerdown", onDown);
    row.addEventListener("pointermove", onMove);
    row.addEventListener("pointerup", onUp);
    row.addEventListener("pointercancel", onUp);
    row.addEventListener("click", onClick, true);
    row.addEventListener("dragstart", onDragStart);
    return () => {
      row.removeEventListener("pointerdown", onDown);
      row.removeEventListener("pointermove", onMove);
      row.removeEventListener("pointerup", onUp);
      row.removeEventListener("pointercancel", onUp);
      row.removeEventListener("click", onClick, true);
      row.removeEventListener("dragstart", onDragStart);
    };
  }, []);
  return ref;
}
