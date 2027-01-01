# Setting up the user's computer

Start with `node scripts/setup.mjs`. It changes nothing, lists what is there, and prints the exact command for anything missing on this system.

| Tool | Needed for | Size |
|---|---|---|
| Node 22.19 or newer | Every script in this skill | about 30 MB |
| ffmpeg (with ffprobe) | Videos, filters on clips, subtitles | about 100 MB |
| Chrome or Edge | Drawing the frames, and the gallery | usually there already |
| HyperFrames | Only for editing in HyperFrames | large; say so first |
| Speech model (TinyASR by Telegram) | Only for subtitles | about 40 MB with one language |

Install only what this job needs. Never ask for HyperFrames or the speech model "just in case".

## Who does what

1. **Run it yourself** if you have a terminal on the user's own computer. Say in one line what you will install and how big it is, and wait for a yes.
2. **If it fails, or you have no such terminal,** do not keep trying other ways. Ask the user to run it, using the steps below.
3. **Check again** with `setup.mjs` afterwards. Never say that something is ready before you have seen it there.

A sandbox, a cloud workspace or a small Linux machine inside an app is not the user's computer, even if the user's folders show up in it. Things installed there help only while you work there. Windows itself does not see them.

## Asking the user to run commands

Give **one command at a time**, in its own code block, with what it does in one short sentence. Wait for the answer before the next. Ask them to paste back whatever it prints, and read it before you go on.

**Open a terminal:** Windows: press the Windows key, type `powershell`, press Enter. Mac: press Cmd and Space, type `terminal`, press Enter.

**If there is no Node yet,** `setup.mjs` cannot run, so start with these:

| | Windows | Mac |
|---|---|---|
| Is Node there? | `node --version` | `node --version` |
| Get Node | `winget install OpenJS.NodeJS.LTS` | `brew install node` |
| Is ffmpeg there? | `ffmpeg -version` | `ffmpeg -version` |
| Get ffmpeg | `winget install Gyan.FFmpeg` | `brew install ffmpeg` |

On Linux: Node from nodejs.org, and `sudo apt install ffmpeg`. Without winget or brew: the installer at nodejs.org, and the builds linked from ffmpeg.org/download.html.

Then, with the full path of this skill's folder on their computer:

```
node "<skill folder>/scripts/setup.mjs"
node "<skill folder>/scripts/setup.mjs" hyperframes
node "<skill folder>/scripts/setup.mjs" subtitles en
```

If the skill is not on their computer (you run in the cloud), first put the folder there, or send it as a zip and ask where they unpacked it.

## When something goes wrong

| What they see | What it means | Say |
|---|---|---|
| "not recognized" or "command not found" right after installing | The terminal is older than the install | Close the terminal, open a new one, try again |
| `winget` is not recognized | An older Windows | Use the installer from nodejs.org |
| "running scripts is disabled on this system" (npm) | A Windows setting for `npm`. Our commands start with `node` and do not need npm | Use the `node` command above. Do not change the setting |
| "needs Node 22" | Node is too old | Install the LTS again |
| The download stops | The internet, a company network, or an antivirus | Try again, or use another network. Ask their IT team on a work computer |
| NOT ISOLATED from HyperFrames | Something could reach the internet | Do not use HyperFrames. Offer In-Chat, and show them the line that failed |

Never ask for an administrator password, never turn off an antivirus, and never change a security setting to get past a problem.
