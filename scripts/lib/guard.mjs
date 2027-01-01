// Network guard. Node loads this file before anything else in the tool it protects (node --import guard.mjs).
// Only this computer (localhost) can be reached. Every other connection, name lookup and download tool is refused and written to a log.
// It works on Windows, macOS and Linux, needs no admin rights, and passes itself on to every Node process and worker that the tool starts.
import net from "node:net"; import dns from "node:dns"; import dgram from "node:dgram"; import cp from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { syncBuiltinESMExports } from "node:module";
import { CHROME_OFFLINE, isLocalHost, outsideUrl } from "./offline.mjs";

const LOG = process.env.OFFLINE_GUARD_LOG, SELF = import.meta.url;
const note = (what) => { if (!LOG) return; try { fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.appendFileSync(LOG, `${new Date().toISOString()} blocked: ${what}\n`); } catch {} };
const refused = (what, code = "EOFFLINEGUARD") => { note(what); return Object.assign(new Error(`Blocked by the offline guard: ${what}`), { code, offlineGuard: true }); };

// 1. Connections (fetch, http, https, http2, tls and web sockets all end up here).
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...a) {
  const o = Array.isArray(a[0]) ? a[0][0] : a[0]; let host, file;
  if (o && typeof o === "object") { host = o.host ?? o.hostname; file = o.path; } else if (typeof o === "number" || /^\d+$/.test(o)) host = typeof a[1] === "string" ? a[1] : "localhost"; else file = o;
  if (file && !host) return connect.apply(this, a);                // a pipe on this computer
  if (isLocalHost(host)) return connect.apply(this, a);
  const e = refused(`connection to ${host}`); process.nextTick(() => this.destroy(e)); return this;
};
// 2. Name lookups, so not even the name of a server leaves the computer.
for (const box of [dns, dns.promises, dns.Resolver?.prototype, dns.promises?.Resolver?.prototype]) for (const k of Object.keys(box ? Object.getOwnPropertyDescriptors(box) : {})) {
  if (!/^(lookup|resolve|reverse)/.test(k) || typeof box[k] !== "function") continue; const real = box[k], later = box === dns.promises || box === dns.promises?.Resolver?.prototype;
  box[k] = function (host, ...r) { if (isLocalHost(host)) return real.call(this, host, ...r); const e = refused(`name lookup of ${host}`, "ENOTFOUND"); if (later) return Promise.reject(e); const cb = r.at(-1); if (typeof cb === "function") return void process.nextTick(cb, e); throw e; };
}
// 3. Datagrams.
const send = dgram.Socket.prototype.send; dgram.Socket.prototype.send = function (...a) { const cb = typeof a.at(-1) === "function" ? a.at(-1) : null, host = a.slice(1).find((x) => typeof x === "string"); if (isLocalHost(host)) return send.apply(this, a); const e = refused(`datagram to ${host}`); if (cb) process.nextTick(cb, e); };

// 4. Other programs. Chrome is started without a way out; download tools and web addresses are refused.
const NET = /^(npm|npx|pnpm|pnpx|yarn|bun|bunx|deno|corepack|curl|wget|aria2c|git|gh|ssh|scp|sftp|rsync|ftp|telnet|nc|docker|podman|pip|pip3|pipx|uv|uvx|conda|brew|apt|apt-get|winget|choco|scoop|certutil|bitsadmin)$/i;
const base = (f) => String(f).split(/[\\/]/).at(-1).replace(/^["']|["']$/g, "").replace(/\.(exe|cmd|bat|ps1)$/i, ""), CHROME = /^(chrome|google-chrome.*|chromium.*|chrome-headless-shell|msedge|microsoft-edge.*|brave.*|headless_shell)$/i;
const NPM = /[\\/](npm|npx|corepack|pnpm|yarn)(-cli)?\.c?js$/i;
const nothing = [process.execPath, ["-e", "process.exit(127)"]];
const env = (e) => ({ ...(e ?? process.env), NODE_OPTIONS: guardOptions((e ?? process.env).NODE_OPTIONS), OFFLINE_GUARD_LOG: LOG ?? "", HYPERFRAMES_NO_TELEMETRY: "1", DO_NOT_TRACK: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1", HYPERFRAMES_NO_AUTO_INSTALL: "1" });
const guardOptions = (s = "") => (s.includes(SELF) ? s : `${s} --import=${SELF}`.trim());
const bad = (file, args) => { const all = [file, ...args].map(String); if (NET.test(base(file)) || all.some((x) => NPM.test(x))) return base(file); const u = all.map(outsideUrl).find(Boolean); if (u) return `${base(file)} with ${u}`; return null; };
const badLine = (line) => { const words = String(line).split(/(?:&&|\|\||[;|&\n])/).map((s) => s.trim().match(/^(?:"([^"]+)"|'([^']+)'|(\S+))/)).filter(Boolean).map((m) => m[1] ?? m[2] ?? m[3]); const w = words.find((x) => NET.test(base(x))); return w ? base(w) : outsideUrl(line); };
const split = (r) => { let args = [], rest = r; if (Array.isArray(r[0])) [args, ...rest] = r; else if (r[0] == null && r.length) rest = r.slice(1); const o = rest[0] && typeof rest[0] === "object" ? rest[0] : {}; return { args, o, tail: rest.filter((x) => typeof x === "function") }; };
for (const k of ["spawn", "spawnSync", "execFile", "execFileSync"]) { const real = cp[k]; const wrap = function (file, ...r) { let { args, o, tail } = split(r); o = { ...o, env: env(o.env) };
    const why = bad(file, args) ?? (o.shell || /^(cmd|sh|bash|zsh|dash|powershell|pwsh)$/i.test(base(file)) ? badLine([o.shell ? file : "", ...args.filter((x) => !/^[-/][a-z]+$/i.test(x))].join(" ")) : null);
    if (why) { note(`program ${why}`); return real(...nothing, { ...o, shell: false }, ...tail); }
    if (CHROME.test(base(file))) args = [...CHROME_OFFLINE, ...args.filter((x) => !/^--(proxy-server|proxy-bypass-list|host-resolver-rules)=/.test(x))];
    return real(file, args, o, ...tail); };
  for (const s of Object.getOwnPropertySymbols(real)) Object.defineProperty(wrap, s, { value: (file, ...r) => { let out, err; const c = wrap(file, ...r, (e, stdout, stderr) => { e ? err(Object.assign(e, { stdout, stderr })) : out({ stdout, stderr }); }); const p = new Promise((a, b) => { out = a; err = b; }); p.child = c; return p; } }); cp[k] = wrap; }
for (const k of ["exec", "execSync"]) { const real = cp[k]; const wrap = function (line, ...r) { const { o, tail } = split(r), why = badLine(line); if (why) note(`program ${why}`); return real(why ? `"${process.execPath}" -e "process.exit(127)"` : line, { ...o, env: env(o.env) }, ...tail); };
  for (const s of Object.getOwnPropertySymbols(real)) Object.defineProperty(wrap, s, { value: (line, ...r) => { let out, err; const p = new Promise((a, b) => { out = a; err = b; }); p.child = wrap(line, ...r, (e, stdout, stderr) => (e ? err(Object.assign(e, { stdout, stderr })) : out({ stdout, stderr }))); return p; } }); cp[k] = wrap; }
const fork = cp.fork; cp.fork = (file, ...r) => { const { args, o } = split(r); return fork(file, args, { ...o, env: env(o.env) }); };
syncBuiltinESMExports();
