/** The keyboard of a phone or a tablet. Safari lays it over the page without telling the layout, so its height is kept in `--kb` and panels stay above it; `typing` lets the tab bar step aside. */
export function keyboard() {
  const v = visualViewport, r = document.documentElement; if (!v || !matchMedia("(pointer: coarse)").matches) return () => {};
  const field = () => !!document.activeElement?.matches("input:not([type=range], [type=checkbox], [type=file]), textarea, [contenteditable='true']"); let tall = v.height, wide = v.width, was = 0, frame = 0;
  const read = () => {
    frame = 0; if (Math.abs(v.scale - 1) > 0.05) return; if (v.width !== wide) { wide = v.width; tall = v.height; } tall = Math.max(tall, v.height);
    const on = field() && tall - v.height > 140, kb = on ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0; r.classList.toggle("typing", on); if (kb === was) return; const up = kb > was; was = kb; if (kb) r.style.setProperty("--kb", `${kb}px`); else r.style.removeProperty("--kb");
    if (up && document.activeElement?.closest("[role=dialog]")) document.activeElement.scrollIntoView({ block: "nearest" });
  }, soon = () => (frame ||= requestAnimationFrame(read)), out = () => setTimeout(soon, 60);
  v.addEventListener("resize", soon); v.addEventListener("scroll", soon); document.addEventListener("focusin", soon); document.addEventListener("focusout", out);
  return () => { cancelAnimationFrame(frame); v.removeEventListener("resize", soon); v.removeEventListener("scroll", soon); document.removeEventListener("focusin", soon); document.removeEventListener("focusout", out); r.classList.remove("typing"); r.style.removeProperty("--kb"); };
}
