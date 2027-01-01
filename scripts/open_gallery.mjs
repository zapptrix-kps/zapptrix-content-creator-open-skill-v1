#!/usr/bin/env node
// Opens the gallery in the user's own Chrome (or Edge). A browser inside an app often cannot open the user's photos and videos, so never use that one.
//   node open_gallery.mjs               open it
//   node open_gallery.mjs --downloads   only put a copy in the Downloads folder
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { findChrome } from "./lib/chrome.mjs"; import { where } from "./lib/local_only.mjs";
const NAME = "zapptrix-content-creator-gallery-v1.html", page = path.join(path.dirname(fileURLToPath(import.meta.url)), "../gallery", NAME), cloud = where();
if (cloud) { console.error(`This is ${cloud}, not the user's computer, so nothing can be opened here.\nSend the user this file and ask them to save it and double-click it: ${path.resolve(page)}`); process.exit(3); }
const copy = (why) => { const d = path.join(os.homedir(), "Downloads"); if (!fs.existsSync(d)) { console.error(`${why}There is no Downloads folder here. Send the user this file: ${path.resolve(page)}`); process.exit(3); } const to = path.join(d, NAME); fs.copyFileSync(page, to); console.log(`${why}The gallery is in the Downloads folder: ${to}\nAsk the user to open it in Chrome: double-click it, or right-click it and choose "Open with", then Chrome.`); process.exit(why ? 2 : 0); };
if (process.argv.includes("--downloads")) copy(""); if (process.platform === "linux" && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) copy("This computer has no screen that a window could open on. ");
let app; try { app = findChrome(); } catch { copy("Chrome was not found. "); }
const p = spawn(app, [pathToFileURL(path.resolve(page)).href], { detached: true, stdio: "ignore" }); p.on("error", () => copy("Chrome did not start. ")); setTimeout(() => { p.unref(); console.log(`Opened the gallery in ${/edge/i.test(app) ? "Microsoft Edge" : "Chrome"}. If no window came up, run this again with --downloads.`); process.exit(0); }, 1500);
