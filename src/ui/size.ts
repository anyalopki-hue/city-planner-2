/** The inner size of an element, told when the browser has laid the page out anyway. Asking for it right after the element was made would lay out a whole section an extra time. */
export const size = (f: (w: number, h: number, n: HTMLElement) => void) => (n: HTMLElement) => { const o = new ResizeObserver(() => f(n.clientWidth, n.clientHeight, n)); o.observe(n); return () => o.disconnect(); };
