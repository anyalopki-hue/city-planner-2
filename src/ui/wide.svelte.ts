/** True while there is room for a list and its details side by side. */
const m = matchMedia("(min-width: 1241px)"), w = $state({ on: m.matches }); m.addEventListener("change", () => (w.on = m.matches));
export const wide = () => w.on;
