import type { Metadata } from "next";
import NotFound from "../not-found";

/* 7 Dec: unknown addresses are sent here by the proxy with status 404, so the branded 404 (and its h1) is real server HTML.
   notFound() inside a streamed page only reaches the browser as a client render. */
export const metadata: Metadata = { title: "404", robots: { index: false } };

export default function Lost() {
  return <NotFound />;
}
