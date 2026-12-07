/** The visitor's own last size per group (upper, lower, shoes), kept only in this browser. A size is preselected only
 *  when the visitor chose it before and the piece is made in it; nothing is guessed. */
const KEY = "wc-size-memory";
const group = (kind: string) => (kind === "shoes" ? "shoes" : kind === "bottom" ? "lower" : "upper");

function read(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; }
}
export function rememberSize(kind: string, size: string) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [group(kind)]: size })); } catch { /* private mode */ }
}
/** sizes to preselect for these pieces: {pieceId: size} */
export function knownSizes(pieces: { id: string; kind: string; sizes: string[] }[]): Record<string, string> {
  const m = read();
  const out: Record<string, string> = {};
  for (const p of pieces) {
    const s = m[group(p.kind)];
    if (s && p.sizes.includes(s)) out[p.id] = s;
  }
  return out;
}
