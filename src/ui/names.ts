const mouse = matchMedia("(hover: hover) and (pointer: fine)");
/** One click on a name opens, two rename. Only a mouse on the name itself (`data-name`) waits for the second click; keys, fingers and the rest of the row never do. */
export function taps() {
  let timer = 0;
  return { click(e: MouseEvent, open: () => void) { clearTimeout(timer); if (e.detail > 1) return; if (mouse.matches && e.detail === 1 && (e.target as Element).closest("[data-name]")) timer = window.setTimeout(open, 200); else open(); }, double(e: MouseEvent, rename: () => void) { if (!(e.target as Element).closest("[data-name]")) return; clearTimeout(timer); e.preventDefault(); rename(); } };
}
