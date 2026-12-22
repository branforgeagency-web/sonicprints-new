"use client";

import { useEffect, useRef, useState } from "react";

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface Props {
  src: string;
  label: string;
  /** Eagerly warm the video buffer for the first visible row of cards. */
  priority?: boolean;
  className?: string;
  /**
   * Controlled mode: when `play` is given, the parent decides when the video loads and plays
   * (the viewport observers are skipped). Used where many videos sit on screen at once.
   */
  play?: boolean;
  /** Controlled mode: start buffering ahead of playing. */
  load?: boolean;
}

/**
 * Efficient looping category card video:
 *  - Stage 1 (lookahead `1100px`): switches `preload` to `"auto"` (or `"metadata"`
 *    on Save-Data / 2G) and calls `load()` before the card enters the viewport so
 *    playback starts instantly with no delay.
 *  - Stage 2 (active `140px`): plays only while on/near screen and pauses when
 *    scrolled away to protect GPU decoding, memory, and battery.
 *  - Smooth fade-in once the first frame is ready (zero black flash).
 */
export default function CategoryVideo({ src, label, priority = false, className = "", play, load = false }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const controlled = play !== undefined;

  // Controlled mode: load/play exactly when the parent says so.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !controlled) return;
    if ((load || play) && !video.getAttribute("src")) {
      video.preload = "auto";
      video.src = src;
      video.load();
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (play && !reduced) {
      const p = video.play();
      if (p) p.catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  }, [controlled, src, load, play]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || controlled) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    const constrained = !!conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g";

    let loaded = false;
    const warmUp = () => {
      if (loaded) return;
      loaded = true;
      video.preload = constrained || reduced ? "metadata" : "auto";
      video.src = src;
      video.load();
    };

    if (priority && !constrained) {
      warmUp();
    }

    // Stage 1: preload well ahead of entering view
    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          warmUp();
          preloadObserver.disconnect();
        }
      },
      { rootMargin: "1100px 0px" },
    );
    preloadObserver.observe(video);

    if (reduced) {
      return () => {
        preloadObserver.disconnect();
      };
    }

    // Stage 2: play only while visible (pause offscreen for silky 60fps across all 10 cards)
    const playObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          warmUp();
          const p = video.play();
          if (p) p.catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
      },
      { rootMargin: "140px 0px" },
    );
    playObserver.observe(video);

    return () => {
      preloadObserver.disconnect();
      playObserver.disconnect();
    };
  }, [src, priority, controlled]);

  return (
    <video
      ref={videoRef}
      aria-label={`${label} preview video`}
      muted
      loop
      playsInline
      preload="none"
      disableRemotePlayback
      onLoadedData={() => setReady(true)}
      className={`h-full w-full object-cover transition-opacity duration-500 ease-out ${
        ready ? "opacity-100" : "opacity-0"
      } ${className}`}
    />
  );
}
