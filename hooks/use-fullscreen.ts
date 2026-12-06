"use client";

import { useEffect, useState } from "react";

export function useFullscreen() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    function onChange() {
      setActive(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggle() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen is a convenience only; the console remains usable inline.
    }
  }

  return { active, toggle };
}
