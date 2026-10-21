"use client";

import { useEffect, useState } from "react";
import { NO_TRACK_KEY } from "@/components/Tracker";

/** Whether this browser's own visits are counted. Opening /dashboard turns them off. */
export function TrackingToggle() {
  const [counted, setCounted] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      setCounted(localStorage.getItem(NO_TRACK_KEY) !== "1");
    } catch {
      setCounted(false);
    }
  }, []);

  if (counted === null) return null;

  const toggle = () => {
    try {
      if (counted) localStorage.setItem(NO_TRACK_KEY, "1");
      else localStorage.removeItem(NO_TRACK_KEY);
    } catch {}
    setCounted(!counted);
  };

  return (
    <div className="guide-toggle">
      <span>
        Trình duyệt này hiện <b>{counted ? "đang được tính" : "không được tính"}</b> vào số liệu.
      </span>
      <button className="btn" onClick={toggle}>
        {counted ? "Bỏ trình duyệt này ra" : "Tính trình duyệt này"}
      </button>
    </div>
  );
}
