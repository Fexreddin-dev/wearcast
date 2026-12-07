"use client";

import { useEffect, useState } from "react";
import { arrived, inTransition } from "@/components/store/PageMotion";

let first = true;

/** Re-mounts on every page change inside a locale. The first visit shows at once (no fade, so the first frame is the
 *  real page); later arrivals rise in softly, unless a view transition already animates the change. Off for reduced motion. */
export default function Template({ children }: { children: React.ReactNode }) {
  const [cls] = useState(() => (first || inTransition() ? "wc-page" : "wc-page in"));
  useEffect(() => {
    first = false;
    arrived();
  }, []);
  return <div className={cls}>{children}</div>;
}
