import { notFound } from "next/navigation";

/** Any unknown address under a language goes to the branded 404 inside the language layout (so <html lang> is set). */
export default function Rest() {
  notFound();
}
