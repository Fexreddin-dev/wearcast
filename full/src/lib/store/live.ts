/** Live poses made in session 26 (frames in /assets/demo/live/<look id>/fNN.webp), each eye-checked against the look.
 *  The number is the frame count; f00 equals the look picture, the last frame is the second pose. */
// Session 29: owner decision (2 Dec): one calm natural pose per model, no second pose. Old list kept for reference:
// { "m3-06": 11, "f1-04": 6, "m2-05": 11, "f3-06": 6 }
export const LIVE: Record<string, number> = {};
export const frameSrc = (id: string, k: number) => `/assets/demo/live/${id}/f${String(k).padStart(2, "0")}.webp`;
