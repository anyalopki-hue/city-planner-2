import type { SupabaseClient } from "@supabase/supabase-js";
import { type Answer, type Change, type FileRow, Refused, type Remote, type Row } from "./sync";

export const BUCKET = "planner-files";
/** No answer at all: the network or the server is away, and everything can simply be tried again. */
export class Away extends Error {}
const fail = (e: { message?: string; code?: string; status?: number } | null, status = 0): never => { const m = e?.message ?? "", s = status || (e as { status?: number } | null)?.status || 0; if (!s || s >= 500 || s === 429 || /fetch|network|load failed/i.test(m)) throw new Away(m); throw Object.assign(new Error(m), { status: s, code: e?.code }); };
/** The rows and files of the signed-in account. Whose they are is decided by the database, not here. */
export class SupabaseRemote implements Remote {
  constructor(private sb: SupabaseClient, private user: string) {}
  async pull(after: number): Promise<Row[]> { const r = await this.sb.from("planner_rows").select("kind,id,body,edited_at,rev").gt("rev", after).order("rev").limit(1000); if (r.error) fail(r.error, r.status); return r.data as Row[]; }
  async push(rows: Change[]): Promise<Answer[]> { const r = await this.sb.rpc("planner_push", { rows }); if (r.error) fail(r.error, r.status); return r.data as Answer[]; }
  /** An encrypted file goes as it lies on the device: the first twelve bytes are its nonce. */
  async upload(id: string, f: FileRow) { const type = f.iv ? "application/octet-stream" : (f.type.split(";")[0] || "application/octet-stream"), body = new Blob(f.iv ? [f.iv, f.data] : [f.data], { type }), { error } = await this.sb.storage.from(BUCKET).upload(`${this.user}/${id}`, body, { contentType: type, upsert: true }); if (error) { const s = +((error as { status?: number }).status ?? 0); if (!s || s >= 500 || s === 429) throw new Away(error.message); throw new Refused(error.message); } }
  async download(id: string): Promise<FileRow | null> { const { data } = await this.sb.storage.from(BUCKET).download(`${this.user}/${id}`); if (!data) return null; const b = await data.arrayBuffer(); return data.type.startsWith("application/octet-stream") ? { type: "", iv: new Uint8Array(b.slice(0, 12)), data: b.slice(12) } : { type: data.type, data: b }; }
  async remove(ids: string[]) { for (let i = 0; i < ids.length; i += 100) { const { error } = await this.sb.storage.from(BUCKET).remove(ids.slice(i, i + 100).map((x) => `${this.user}/${x}`)); if (error) throw new Away(error.message); } }
  async removeAll() { for (;;) { const { data, error } = await this.sb.storage.from(BUCKET).list(this.user, { limit: 100 }); if (error) throw new Away(error.message); if (!data?.length) return; await this.remove(data.map((x) => x.name)); } }
}
