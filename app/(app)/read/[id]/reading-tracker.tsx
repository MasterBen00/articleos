"use client";

import { useEffect, useRef } from "react";
import { markOpened, recordReadingProgress } from "@/lib/articles/actions";
import { computeScrollPct, resumeScrollTarget } from "@/lib/reading/progress";

const FLUSH_INTERVAL_MS = 15_000;

/**
 * Reading-behavior tracker (Slice 4) + resume (Slice 10). On mount records the
 * open, resumes to the furthest point reached, then:
 *  - counts active seconds (only while the tab is visible AND focused),
 *  - tracks the furthest scroll depth,
 *  - flushes deltas to the server every ~15s, on tab-hide, and on unmount.
 */
export function ReadingTracker({
  id,
  initialScrollPct = 0,
}: {
  id: string;
  initialScrollPct?: number;
}) {
  // Refs (not state) — these change constantly and must not trigger re-renders.
  const pendingSeconds = useRef(0);
  const maxScroll = useRef(0);

  useEffect(() => {
    void markOpened(id);
    // Don't let this session regress the stored furthest-scroll.
    maxScroll.current = initialScrollPct;

    // Resume: scroll to where the reader last left off (after layout settles).
    const target = resumeScrollTarget(initialScrollPct);
    if (target !== null) {
      requestAnimationFrame(() => {
        const docH = document.documentElement.scrollHeight;
        window.scrollTo({ top: docH * target, behavior: "auto" });
      });
    }

    const onScroll = () => {
      const pct = computeScrollPct(
        window.scrollY,
        window.innerHeight,
        document.documentElement.scrollHeight,
      );
      if (pct > maxScroll.current) maxScroll.current = pct;
    };
    // Capture initial scroll position (short articles may already be "read").
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const heartbeat = setInterval(() => {
      if (document.visibilityState === "visible" && document.hasFocus()) {
        pendingSeconds.current += 1;
      }
    }, 1000);

    const flush = () => {
      const seconds = pendingSeconds.current;
      const scroll = maxScroll.current;
      if (seconds === 0 && scroll === 0) return;
      pendingSeconds.current = 0; // reset time; scroll is cumulative (server max)
      void recordReadingProgress(id, seconds, scroll);
    };

    const flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(heartbeat);
      clearInterval(flushTimer);
      flush();
    };
  }, [id, initialScrollPct]);

  return null;
}
