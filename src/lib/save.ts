/** Hands a file to the browser. */
export function download(name: string, data: Blob | string, type = "text/plain;charset=utf-8") { const url = URL.createObjectURL(typeof data === "string" ? new Blob([data], { type }) : data), a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000); }
