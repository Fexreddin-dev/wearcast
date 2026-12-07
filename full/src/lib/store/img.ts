/** Small (480 px) copies exist for the demo set scenes: phones load those, wide screens the full one. */
export function sceneSet(src: string | null | undefined): { srcSet?: string } {
  if (!src || !src.startsWith("/assets/demo/scenes/")) return {};
  return { srcSet: `${src.replace("/scenes/", "/scenes-sm/")} 480w, ${src.replace("/scenes/", "/scenes-md/")} 720w, ${src} 960w` };
}

/** Small (400 px) copies exist for the demo model pictures: grid cards load those, wide or sharp screens the full one. */
export function lookSet(src: string | null | undefined): { srcSet?: string } {
  if (!src || !src.startsWith("/assets/demo/looks/")) return {};
  return { srcSet: `${src.replace("/looks/", "/looks-xs/")} 320w, ${src.replace("/looks/", "/looks-sm/")} 400w, ${src} 633w` };
}

/** Small (480 px tall) copies exist for the demo garment pictures: tiles and lists load only those (sharp enough on a
 *  phone at 3x for a 160 px tile); the full picture is kept for large views. */
export function itemSet(src: string | null | undefined): { src?: string } {
  if (!src || !src.startsWith("/assets/demo/items/")) return {};
  return { src: src.replace("/items/", "/items-sm/") };
}
