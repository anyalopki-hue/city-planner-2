/** Journal text keeps only a short list of tags and no attributes at all, whatever was pasted. */
const KEEP = new Set(["P", "BR", "B", "STRONG", "I", "EM", "H2", "UL", "OL", "LI", "BLOCKQUOTE", "DIV"]), DROP = new Set(["SCRIPT", "STYLE", "TEMPLATE", "IFRAME", "OBJECT", "SVG", "MATH", "HEAD", "TITLE", "NOSCRIPT"]);
export function clean(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html"), out = document.implementation.createHTMLDocument("").createElement("div");
  const copy = (from: Node, to: Node) => { for (const n of [...from.childNodes]) { if (n.nodeType === 3) to.appendChild(to.ownerDocument!.createTextNode(n.nodeValue ?? "")); else if (n.nodeType === 1) { const tag = (n as Element).tagName.toUpperCase(); if (DROP.has(tag)) continue; if (KEEP.has(tag)) { const e = to.ownerDocument!.createElement(tag === "DIV" ? "p" : tag.toLowerCase()); copy(n, e); to.appendChild(e); } else copy(n, to); } } };
  copy(doc.body, out); return out.innerHTML;
}
export const plain = (html: string) => { const d = new DOMParser().parseFromString(html.replace(/<(\/p|\/li|\/h2|br|\/blockquote)[^>]*>/gi, " $&"), "text/html"); return (d.body.textContent ?? "").replace(/\s+/g, " ").trim(); };
export const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
