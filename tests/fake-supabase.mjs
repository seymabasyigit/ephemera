// A tiny in-memory stand-in for the few Supabase endpoints the app calls. For tests only.
import { createServer } from "node:http";
const KEY = "test-service-key", rows = new Map(), files = new Map(), signed = new Set();
const body = async (r) => { const c = []; for await (const x of r) c.push(x); return Buffer.concat(c); };
createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"), p = u.pathname;
  const send = (s, j, h = {}) => { res.writeHead(s, { "content-type": "application/json", ...h }); res.end(j === undefined ? "" : JSON.stringify(j)); };
  const data = await body(req);
  if (p.startsWith("/storage/v1/object/sign/") && req.method === "GET") {
    const f = files.get(p.replace("/storage/v1/object/sign/", ""));
    if (!f || !signed.has(u.searchParams.get("token"))) return send(400, { error: "InvalidJWT" });
    const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? "");
    const a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : f.data.length - 1;
    res.writeHead(m ? 206 : 200, { "content-type": f.type, "accept-ranges": "bytes", "content-length": b - a + 1, ...(m ? { "content-range": `bytes ${a}-${b}/${f.data.length}` } : {}) });
    return res.end(f.data.subarray(a, b + 1));
  }
  if (req.headers.apikey !== KEY) return send(401, { message: "Invalid API key" });
  const eq = u.searchParams.get("id")?.replace("eq.", "");
  if (p === "/rest/v1/invites") {
    if (req.method === "POST") { const r = JSON.parse(data); const x = Array.isArray(r) ? r[0] : r; rows.set(x.id, { reply: null, ...x }); return send(201); }
    const row = rows.get(eq);
    if (req.method === "PATCH") { if (row) Object.assign(row, JSON.parse(data)); return send(200, row ? [{ id: eq }] : []); }
    return send(200, row ? [row] : []);
  }
  if (p.startsWith("/storage/v1/object/sign/")) { const k = p.replace("/storage/v1/object/sign/", ""); const t = Math.random().toString(36).slice(2); signed.add(t); return files.has(k) ? send(200, { signedURL: `/object/sign/${k}?token=${t}` }) : send(404, { error: "x" }); }
  if (p === "/storage/v1/object/voices" && req.method === "DELETE") { for (const f of JSON.parse(data).prefixes) files.delete(`voices/${f}`); return send(200, []); }
  if (p.startsWith("/storage/v1/object/voices/")) { files.set(p.replace("/storage/v1/object/", ""), { data, type: req.headers["content-type"] }); return send(200, { Key: "ok", Id: "1" }); }
  if (p === "/debug") return send(200, { rows: [...rows.values()], files: [...files].map(([k, f]) => [k, f.type, f.data.length]) });
  send(404, { message: p });
}).listen(54999, () => console.log("fake supabase on 54999"));
