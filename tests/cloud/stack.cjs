// A real sign-in server and a real database on this machine, for checking accounts without a Supabase project.
//   GoTrue (Supabase Auth) and PostgREST are the original programs, PostgreSQL runs the migration of this project unchanged.
//   Only the file service is a stand-in: it keeps bytes in memory, but asks the database, under the rules of the migration, who may touch them.
// Needs: PG_BIN (folder with initdb, postgres, psql), GOTRUE (program; its "migrations" folder in GOTRUE_DIR), POSTGREST (program).
const { spawn, execFileSync } = require("node:child_process"), http = require("node:http"), net = require("node:net"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), crypto = require("node:crypto");
const wait = (n) => new Promise((r) => setTimeout(r, n)), b64 = (x) => Buffer.from(x).toString("base64url");
const SECRET = "a-secret-that-only-exists-in-this-test-0123456789";
const sign = (claims) => { const h = b64('{"alg":"HS256","typ":"JWT"}') + "." + b64(JSON.stringify({ iss: "supabase-test", iat: 1700000000, exp: 4000000000, ...claims })); return h + "." + crypto.createHmac("sha256", SECRET).update(h).digest("base64url"); };
const ANON = sign({ role: "anon" });

const BEFORE = `
create role anon nologin noinherit; create role authenticated nologin noinherit; create role service_role nologin noinherit bypassrls;
create role authenticator login noinherit password 'x'; grant anon, authenticated, service_role to authenticator;
create role supabase_auth_admin login createrole noinherit password 'x'; create schema auth authorization supabase_auth_admin; grant create on database postgres to supabase_auth_admin; alter role supabase_auth_admin set search_path = 'auth';
grant usage on schema public to anon, authenticated, service_role;
create schema storage; grant usage on schema storage to anon, authenticated, service_role;
create table storage.buckets (id text primary key, name text not null unique, public boolean default false, file_size_limit bigint, allowed_mime_types text[], created_at timestamptz default now());
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, metadata jsonb, created_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security; alter table storage.buckets enable row level security; grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
`;

async function start({ port = 54321, site = "http://localhost:5231/", quiet = true } = {}) {
  const PG = process.env.PG_BIN || "/usr/lib/postgresql/16/bin", GOTRUE = process.env.GOTRUE, REST = process.env.POSTGREST; if (!GOTRUE || !REST) throw new Error("GOTRUE and POSTGREST must point to the programs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "planner2-cloud-")), pgPort = port + 1, authPort = port + 2, restPort = port + 3, mailPort = port + 4, kids = [], root = process.getuid?.() === 0;
  const log = fs.openSync(path.join(dir, "log"), "a"), io = quiet ? ["ignore", log, log] : "inherit"; const as = (cmd, args) => (root ? ["runuser", ["-u", "postgres", "--", cmd, ...args]] : [cmd, args]);
  const data = path.join(dir, "pg"); fs.mkdirSync(data); if (root) execFileSync("chown", ["-R", "postgres", dir]); fs.chmodSync(dir, 0o755);
  execFileSync(...as(`${PG}/initdb`, ["-D", data, "-A", "trust", "-U", "postgres", "--no-sync"]), { stdio: "ignore" });
  const run = (cmd, args, env = {}, cwd) => { const k = spawn(cmd, args, { stdio: io, cwd, env: { ...process.env, ...env } }); kids.push(k); return k; };
  run(...as(`${PG}/postgres`, ["-D", data, "-p", String(pgPort), "-k", dir, "-c", "fsync=off", "-c", "listen_addresses=127.0.0.1", "-c", "log_min_messages=warning"]));
  const sql = (q, as = "postgres") => execFileSync(`${PG}/psql`, ["-h", "127.0.0.1", "-p", String(pgPort), "-U", as, "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-qAt", "-f", "-"], { input: q, encoding: "utf8" }).trim();
  for (let i = 0; ; i++) { try { sql("select 1"); break; } catch (e) { if (i > 60) throw e; await wait(100); } }
  sql(BEFORE);
  // ————— letters are caught here instead of being sent —————
  const mails = []; const smtp = net.createServer((c) => { let text = "", data = false; const say = (s) => c.write(s + "\r\n"); say("220 test"); c.on("error", () => {}); c.on("data", (d) => { const s = d.toString(); if (data) { text += s; if (/\r\n\.\r\n$/.test(text)) { data = false; const to = /^To: (.*)$/im.exec(text)?.[1]?.trim() ?? "", body = text.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, "&"); mails.push({ to, subject: /^Subject: (.*)$/im.exec(text)?.[1]?.trim(), link: /href="([^"]+)"/.exec(body)?.[1] ?? "", body }); text = ""; say("250 ok"); } return; } for (const l of s.split("\r\n").filter(Boolean)) { if (/^DATA/i.test(l)) { data = true; say("354 go"); } else if (/^EHLO/i.test(l)) say("250-test\r\n250 8BITMIME"); else if (/^QUIT/i.test(l)) { say("221 bye"); c.end(); } else say("250 ok"); } }); }).listen(mailPort, "127.0.0.1");
  const url = `http://localhost:${port}`;
  const auth = { GOTRUE_DB_DRIVER: "postgres", DATABASE_URL: `postgres://supabase_auth_admin:x@127.0.0.1:${pgPort}/postgres?sslmode=disable`, GOTRUE_DB_DATABASE_URL: `postgres://supabase_auth_admin:x@127.0.0.1:${pgPort}/postgres?sslmode=disable`, DB_NAMESPACE: "auth", GOTRUE_API_HOST: "127.0.0.1", PORT: String(authPort), API_EXTERNAL_URL: `${url}/auth/v1`, GOTRUE_SITE_URL: site, GOTRUE_URI_ALLOW_LIST: site + "**", GOTRUE_JWT_SECRET: SECRET, GOTRUE_JWT_EXP: process.env.JWT_EXP || "3600", GOTRUE_JWT_AUD: "authenticated", GOTRUE_JWT_DEFAULT_GROUP_NAME: "authenticated", GOTRUE_JWT_ADMIN_ROLES: "service_role", GOTRUE_EXTERNAL_EMAIL_ENABLED: "true", GOTRUE_MAILER_AUTOCONFIRM: "false", GOTRUE_SMTP_HOST: "127.0.0.1", GOTRUE_SMTP_PORT: String(mailPort), GOTRUE_SMTP_ADMIN_EMAIL: "test@example.com", GOTRUE_SMTP_MAX_FREQUENCY: "1ms", GOTRUE_PASSWORD_MIN_LENGTH: "8", GOTRUE_RATE_LIMIT_EMAIL_SENT: "10000", GOTRUE_RATE_LIMIT_HEADER: "", GOTRUE_MAILER_URLPATHS_CONFIRMATION: "/auth/v1/verify", GOTRUE_MAILER_URLPATHS_RECOVERY: "/auth/v1/verify", GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE: "/auth/v1/verify", GOTRUE_EXTERNAL_GOOGLE_ENABLED: process.env.WITH_GOOGLE ? "true" : "false", GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID: "test", GOTRUE_EXTERNAL_GOOGLE_SECRET: "test", GOTRUE_EXTERNAL_GOOGLE_REDIRECT_URI: `${url}/auth/v1/callback`, GOTRUE_LOG_LEVEL: "warn" };
  execFileSync(GOTRUE, ["migrate"], { cwd: process.env.GOTRUE_DIR, env: { ...process.env, ...auth }, stdio: ["ignore", log, log] });
  sql("grant usage on schema auth to anon, authenticated, service_role, postgres; grant execute on all functions in schema auth to anon, authenticated;");
  const folder = path.join(__dirname, "../../supabase/migrations"); for (const f of fs.readdirSync(folder).sort()) { const q = fs.readFileSync(path.join(folder, f), "utf8"); sql(q); sql(q); /* a second run must be harmless */ }
  run(GOTRUE, ["serve"], auth, process.env.GOTRUE_DIR);
  run(REST, [], { PGRST_DB_URI: `postgres://authenticator:x@127.0.0.1:${pgPort}/postgres`, PGRST_DB_SCHEMAS: "public,storage", PGRST_DB_ANON_ROLE: "anon", PGRST_JWT_SECRET: SECRET, PGRST_SERVER_PORT: String(restPort), PGRST_SERVER_HOST: "127.0.0.1", PGRST_DB_MAX_ROWS: "1000", PGRST_LOG_LEVEL: "error" });
  // ————— one address for everything, as on supabase.co —————
  const bytes = new Map(), state = { down: false, calls: [] };
  const CORS = (q) => ({ "access-control-allow-origin": q.headers.origin || "*", "access-control-allow-headers": q.headers["access-control-request-headers"] || "*", "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-expose-headers": "*" });
  const rest = (q, method, where, body, extra = {}) => fetch(`http://127.0.0.1:${restPort}/objects${where}`, { method, headers: { authorization: q.headers.authorization, "content-type": "application/json", "accept-profile": "storage", "content-profile": "storage", prefer: "return=representation", ...extra }, body: body && JSON.stringify(body) });
  async function files(q, s, p, body) {
    const out = (code, v) => { s.writeHead(code, { ...CORS(q), "content-type": "application/json" }); s.end(JSON.stringify(v)); }, no = (code, error) => out(400, { statusCode: String(code), error, message: error }); let m;
    if ((m = /^\/object\/list\/([^/]+)$/.exec(p))) { const o = JSON.parse(body); const r = await rest(q, "GET", `?bucket_id=eq.${m[1]}&name=like.${encodeURIComponent(o.prefix + "/*")}&order=name&limit=${o.limit ?? 100}&offset=${o.offset ?? 0}`); const l = await r.json(); return out(200, Array.isArray(l) ? l.map((x) => ({ name: x.name.slice(o.prefix.length + 1), id: x.id })) : []); }
    if (q.method === "DELETE" && (m = /^\/object\/([^/]+)$/.exec(p))) { const gone = []; for (const n of JSON.parse(body).prefixes) { const r = await rest(q, "DELETE", `?bucket_id=eq.${m[1]}&name=eq.${encodeURIComponent(n)}`), l = await r.json(); if (l.length) { bytes.delete(`${m[1]}/${n}`); gone.push(l[0]); } } return out(200, gone); }
    if ((m = /^\/object\/(?:authenticated\/|public\/)?([^/]+)\/(.+)$/.exec(p))) { const [, bucket, raw] = m, name = decodeURIComponent(raw), key = `${bucket}/${name}`;
      if (q.method === "GET") { const l = await (await rest(q, "GET", `?bucket_id=eq.${bucket}&name=eq.${encodeURIComponent(name)}`)).json(); if (!l.length || !bytes.has(key)) return no(404, "not_found"); const f = bytes.get(key); s.writeHead(200, { ...CORS(q), "content-type": f.type }); return s.end(f.data); }
      let data = body, type = q.headers["content-type"] ?? ""; if (/multipart/.test(type)) { const r = new Response(body, { headers: { "content-type": type } }), f = [...(await r.formData()).values()].find((x) => typeof x !== "string"); data = Buffer.from(await f.arrayBuffer()); type = f.type; }
      if (!/^(image\/|audio\/|application\/octet-stream)/.test(type)) return no(415, "invalid_mime_type"); let r = await rest(q, "POST", "", { bucket_id: bucket, name }); if (r.status === 409 && q.headers["x-upsert"] === "true") r = await rest(q, "PATCH", `?bucket_id=eq.${bucket}&name=eq.${encodeURIComponent(name)}`, { metadata: { size: data.length } });
      const l = r.ok ? await r.json() : []; if (!l.length) return no(403, "new row violates row-level security policy"); bytes.set(key, { type, data }); return out(200, { Id: l[0].id, Key: key }); }
    return no(404, "not_found");
  }
  const gate = http.createServer((q, s) => { const parts = []; q.on("data", (d) => parts.push(d)); q.on("end", async () => {
    if (state.down) return q.socket.destroy(); if (q.method === "OPTIONS") { s.writeHead(204, CORS(q)); return s.end(); } state.calls.push(`${q.method} ${q.url}`); const body = Buffer.concat(parts), [, kind, tail] = /^\/(auth|rest|storage)\/v1(.*)$/.exec(q.url) ?? []; if (!kind) { s.writeHead(404); return s.end(); }
    try { if (kind === "storage") return await files(q, s, tail.split("?")[0], body);
      const h = { ...q.headers }; for (const k of ["host", "connection", "content-length", "origin", "referer", "accept-encoding"]) delete h[k]; const r = await fetch(`http://127.0.0.1:${kind === "auth" ? authPort : restPort}${tail}`, { method: q.method, headers: h, body: ["GET", "HEAD"].includes(q.method) ? undefined : body, redirect: "manual" });
      const head = {}; r.headers.forEach((v, k) => { if (!/^(access-control|content-encoding|transfer-encoding|content-length)/.test(k)) head[k] = v; }); s.writeHead(r.status, { ...head, ...CORS(q) }); s.end(Buffer.from(await r.arrayBuffer())); } catch (e) { s.writeHead(502, CORS(q)); s.end(String(e)); } }); }).listen(port);
  for (const p of [authPort, restPort]) for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${p}/${p === authPort ? "health" : ""}`); break; } catch (e) { if (i > 100) throw new Error(fs.readFileSync(path.join(dir, "log"), "utf8").slice(-1500)); await wait(100); } }
  const mailFor = async (to, after = 0) => { for (let i = 0; i < 60; i++) { const m = mails.slice(after).filter((x) => x.to.includes(to)).at(-1); if (m) return m; await wait(50); } throw new Error("no letter for " + to); };
  const stop = async () => { gate.close(); gate.closeAllConnections?.(); smtp.close(); const pid = +fs.readFileSync(path.join(data, "postmaster.pid"), "utf8").split("\n")[0]; for (const k of kids.reverse()) k.kill("SIGINT"); try { process.kill(pid, "SIGINT"); for (let i = 0; i < 50; i++) { process.kill(pid, 0); await wait(100); } } catch { /* it is gone */ } fs.rmSync(dir, { recursive: true, force: true }); };
  return { url, anon: ANON, sql, mails, mailFor, state, bytes, stop, log: () => fs.readFileSync(path.join(dir, "log"), "utf8") };
}
module.exports = { start, sign, wait };
if (require.main === module) start({ site: process.env.SITE }).then((s) => { /* the caught letters, for a browser test */ http.createServer((q, r) => { r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify(s.mails)); }).listen(+new URL(s.url).port + 5, "127.0.0.1"); console.log(`VITE_SUPABASE_URL=${s.url}\nVITE_SUPABASE_ANON_KEY=${s.anon}`); process.on("SIGINT", () => s.stop().then(() => process.exit())); process.on("SIGTERM", () => s.stop().then(() => process.exit())); });
