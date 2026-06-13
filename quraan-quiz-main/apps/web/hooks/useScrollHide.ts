import { useState, useEffect, useRef } from "react";

/**
 * Returns true when the user is scrolling DOWN past threshold,
 * false when scrolling UP or near the top.
 *
 * Listens to both window scroll (auth/public pages) and the
 * nearest overflow-y-auto container (dashboard pages).
 */
export function useScrollHide(threshold = 10): boolean {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    // Find the scrolling container: the nearest ancestor with overflow-y-auto/scroll,
    // or fall back to window for pages that scroll normally.
    const scrollTarget: EventTarget =
      (document.querySelector("main.overflow-y-auto") as EventTarget | null) ??
      window;

    const getY = () =>
      scrollTarget === window
        ? window.scrollY
        : (scrollTarget as Element).scrollTop;

    const onScroll = () => {
      const y = getY();
      if (y < threshold) {
        setHidden(false);
      } else if (y > lastY.current + threshold) {
        setHidden(true);
      } else if (y < lastY.current - threshold) {
        setHidden(false);
      }
      lastY.current = y;
    };

    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    return () => scrollTarget.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return hidden;
}
