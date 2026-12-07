/** Set discounts in the bag: a look with a set price gives its saving once, when every piece of that look is in
 *  the bag as part of that look. Used by the bag (display) and by the order route (the server recomputes it). */
export interface Deal { id: string; items: string[]; setPrice: number }
export interface Line { item: string; qty: number; look?: string }

export function bagSaving(lines: Line[], deals: Deal[], price: (id: string) => number | undefined) {
  const out: { look: string; save: number }[] = [];
  for (const d of deals) {
    const inSet = d.items.every((id) => lines.some((l) => l.item === id && l.look === d.id && l.qty > 0));
    if (!inSet) continue;
    const sum = d.items.reduce((s, id) => s + (price(id) ?? 0), 0);
    const save = Math.round((sum - d.setPrice) * 100) / 100;
    if (save > 0) out.push({ look: d.id, save });
  }
  return out;
}
