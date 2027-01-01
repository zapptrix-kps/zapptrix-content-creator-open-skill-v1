// A program that was installed a minute ago is often not on the PATH yet. These are the usual places.
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const { env, platform } = process, home = os.homedir(), key = Object.keys(env).find((k) => /^path$/i.test(k)) ?? "PATH", more = (platform === "win32" ? [env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, "Microsoft", "WinGet", "Links"), "C:\\ffmpeg\\bin", env.ProgramData && path.join(env.ProgramData, "chocolatey", "bin"), path.join(home, "scoop", "shims")] : ["/opt/homebrew/bin", "/usr/local/bin", path.join(home, ".local/bin")]).filter((d) => d && fs.existsSync(d) && !(env[key] ?? "").split(path.delimiter).includes(d));
if (more.length) env[key] = [env[key], ...more].join(path.delimiter);
