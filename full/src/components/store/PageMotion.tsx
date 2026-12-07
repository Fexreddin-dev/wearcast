"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Soft page changes with the browser's own view transitions (React's <ViewTransition> threw "Transition was aborted"
 * on 29 Nov, so the API is driven directly and every promise is handled). The old page fades, the new one rises;
 * a look picture glides into the look page. No support or reduced motion: the plain arrival fade in template.tsx.
 */
let done: (() => void) | null = null;
let viaVT = false;

/** Called by template.tsx when the new page is in the DOM. */
export function arrived() {
  const d = done;
  done = null;
  d?.();
}
export const inTransition = () => viaVT;

export default function PageMotion() {
  const router = useRouter();
  const path = usePathname();
  // the address changed: the new page is committed, let the transition run on the next frame
  useEffect(() => {
    const f = requestAnimationFrame(() => arrived());
    return () => cancelAnimationFrame(f);
  }, [path]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      if (a.getAttribute("aria-haspopup") === "dialog") return; // the look card opens its quick window instead
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      if (!("startViewTransition" in document) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      e.preventDefault(); // Next's Link sees this and leaves the navigation to us
      const pic = (a.querySelector("img.m") ?? a.closest("dialog")?.querySelector(".sl.m img")
        // 7 Dec: from the hero, the standing model of the current set glides into the look page
        ?? (url.pathname.includes("/looks/") ? a.closest(".wc-stage")?.querySelector(".slide.on .model img") : null)) as HTMLElement | null;
      if (pic) pic.style.viewTransitionName = "look-pic";
      // on a look page its own model picture carries the name: free it when another look's picture takes over
      const own = document.querySelector<HTMLElement>(".vt-look");
      if (pic && own && own !== pic) own.style.viewTransitionName = "none";
      // leaving a look page for a grid: the model picture glides back into its card, if that card is on the first screen
      const from = !pic && own ? location.pathname.match(/\/looks\/([^/]+)$/)?.[1] : undefined;
      let back: HTMLElement | null = null;
      viaVT = true;
      const vt = document.startViewTransition(
        () =>
          new Promise<void>((res) => {
            // a slow page must not hold a frozen picture: after 700 ms the old page lets go, and the new one rises in on its own
            const t = window.setTimeout(() => { done = null; viaVT = false; res(); }, 700);
            done = () => {
              clearTimeout(t);
              if (from) {
                const img = document.querySelector<HTMLElement>(`.wc-grid a[href$="/looks/${from}"] img.m`);
                const r = img?.getBoundingClientRect();
                if (img && r && r.bottom > 0 && r.top < innerHeight) { img.style.viewTransitionName = "look-pic"; back = img; }
              }
              res();
            };
            router.push(url.pathname + url.search + url.hash);
          }),
      );
      const end = () => {
        viaVT = false;
        if (pic) pic.style.viewTransitionName = "";
        if (own) own.style.viewTransitionName = "";
        if (back) back.style.viewTransitionName = "";
      };
      vt.finished.then(end, end);
      vt.ready.catch(() => {});
      vt.updateCallbackDone.catch(() => {});
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);
  return null;
}
