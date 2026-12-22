import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

import { prefersReducedMotion } from "../lib/smoothScroll";

gsap.registerPlugin(ScrollTrigger, SplitText);

// Headings that already have their own entrance animation
const SKIP = ".hx-hero";

/*
  Site-wide heading reveal: every h1/h2 comes in line by line
  (blur 12px → 0, opacity 0 → 1, y 24px → 0) when it reaches 80% of the viewport.
  Re-runs on each route change and cleans up after itself.
*/
export default function ScrollMotion() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    let ctx;
    let cancelled = false;

    const run = () => {
      if (cancelled) return;

      ctx = gsap.context(() => {
        const headings = gsap.utils
          .toArray(".page-content h1, .page-content h2")
          .filter((heading) => !heading.closest(SKIP));

        headings.forEach((heading) => {
          SplitText.create(heading, {
            type: "lines",
            linesClass: "split-line",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                opacity: 0,
                y: 24,
                filter: "blur(12px)",
                duration: 0.9,
                ease: "power3.out",
                stagger: 0.12,
                clearProps: "filter",
                scrollTrigger: {
                  trigger: heading,
                  start: "top 80%",
                  once: true,
                },
              }),
          });
        });
      });

      ScrollTrigger.refresh();
    };

    // Split only after web fonts load, so line breaks are measured correctly
    document.fonts.ready.then(() => requestAnimationFrame(run));

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [pathname]);

  return null;
}
