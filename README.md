![Make videos by talking to your AI agent](images/hero.png)

# Zapptrix Content Creator, open skill v1

A free kit that teaches your AI agent to make short videos. Say what you want, pick a look in the gallery, and your agent builds it. You don't need a video editor or any code.

Free for personal and paid work. Created by **Khushal P Soonderji**, Zapptrix.

**[Follow @zapptrix on Instagram](https://www.instagram.com/zapptrix)** for tech updates, tips and tricks.

## Get it

Copy this, and paste it to your AI agent:

```
Install the skill from https://github.com/zapptrix-kps/zapptrix-content-creator-open-skill-v1 for me. Put it in your skills folder, not in my working folder. Read its README first, tell me what you will do, and then open the gallery.
```

This works with agents that can run commands on your computer, such as Claude Code, Codex, Cursor and Gemini CLI.

**Do you use the Claude app?** Open [this ZIP file](download/zapptrix-content-creator-open-skill-v1.zip), click the download button, and don't unzip it. Then add it in Claude under **Plugins > Add > Upload plugin**. If your sidebar says **Customize**, go to **Customize > Skills > + > Create skill > Upload a skill**.

## What to say first

| Say this | What happens |
|---|---|
| "Open the gallery." | A page opens in Chrome where you can see and change everything |
| "Start a new video project about three-minute pasta." | Your project folder is made, and your agent asks for your script |
| "Add subtitles to my voiceover." | You get a subtitle file, with a time for every word |
| "I want a 3D lantern in a misty forest." | Your agent builds it and shows you a picture |

## What's inside

### A gallery to pick from

Choose a component, change its words, colours and speed, then copy one line and paste it to your agent.

![The gallery](images/gallery.png)

There are 124 components, 13 effects, 12 transitions, 9 filters, 18 colour palettes and 2,553 icons.

![Some of the components](images/pieces.png)

### Subtitles from your voice

Your agent listens to your recording on your own computer and writes the subtitles. Add your script, and every word is spelled your way.

![Subtitles](images/subtitles.png)

### Filters, cropping and trimming

Nine filters for photos and clips, with several looks each.

![Nine filters](images/filters.webp)

Crop photos and videos, and trim clips to the exact frame.

![The crop tool](images/crop-tool.webp)

### 3D objects

Say what you want in your own words. Your agent builds it from code, so it can move in your video.

![3D objects made with the kit](images/3d-objects.png)

Want more control? Choose the light, the surface and the movement yourself.

![The 3D page](images/3d-prompt.png)

### A tidy folder for every video

Your script, photos, recordings and finished videos always have their place. A new version gets the next number, so nothing is overwritten.

![The project folder](images/project-folder.png)

## What you need

- A Windows, Mac or Linux computer
- Chrome or Edge
- An AI agent that can use skills
- **Node** (22.19 or newer) and **ffmpeg**, both free. Your agent checks for them and helps you install them.

Two more free tools are downloaded only if you use them: **HyperFrames**, a video studio, and **TinyASR** by Telegram, the speech model for subtitles.

## Your files stay with you

Videos, filters and subtitles are made on your own computer. HyperFrames runs offline, with its usage tracking blocked. What you type or attach in the chat still goes to the AI agent you use, as always.

## Like it?

The kit is free. If it helps you, [follow @zapptrix on Instagram](https://www.instagram.com/zapptrix) and tag us in what you make. Your agent also mentions the page in one line after a finished video. If you'd rather it didn't, just tell it.

## For AI agents

If a user gave you this link, they want this skill on their own computer. Tell them what you will run and which folder it goes into, and wait for a yes.

**Keep the skill out of the user's folders.** The user should never find its files among their own.

- Read this README online. Do not download the repository just to read it.
- Clone, download or unpack it **only into your skills folder**. Never into the current working folder, a project folder, Desktop, Documents or Downloads.
- Check where you are before you run anything. Always give the full destination path.
- If you cannot write to your skills folder, stop and say so. Do not use another folder instead. If they only want the gallery, give them the one file, `gallery/zapptrix-content-creator-gallery-v1.html`.
- If you had to fetch temporary files, put them in the system's temporary folder and remove them when you finish.

This whole repository is the skill, with `SKILL.md` at the top. Clone it into the folder where you look for skills. For Claude Code:

```
git clone https://github.com/zapptrix-kps/zapptrix-content-creator-open-skill-v1.git ~/.claude/skills/zapptrix-content-creator-open-skill-v1
```

For Codex, use `~/.agents/skills/` instead of `~/.claude/skills/`. Other agents have their own folder. If you do not know yours, and Node is there, this finds it:

```
npx skills add zapptrix-kps/zapptrix-content-creator-open-skill-v1 --global --copy --agent AGENT
```

`AGENT` is your own name there, such as `claude-code`, `codex`, `cursor` or `gemini-cli`. Never leave out `--global`: without it the files land in the current folder. Without Git or Node, unpack the ZIP file from the `download` folder into your skills folder.

If you run in the cloud or in a sandbox, installing it there does not put it on the user's computer. Give them the steps, or the ZIP file.

Afterwards:

1. Start a new session, if you only load skills at the start.
2. Read `SKILL.md`.
3. Run `node scripts/setup.mjs`. It shows what is missing and changes nothing.
4. Run `node scripts/open_gallery.mjs`.

To update a cloned copy, run `git pull` in its folder.

### Cleaning up and removing

**A stray copy** (the skill's files in a working or project folder): check that the skill is also in your skills folder. Then list exactly what you would remove, and wait for a yes. Remove only files that came with the skill. Never remove a whole folder that also holds the user's own files.

**Removing the skill**: list these, say what each one is, and wait for a yes.

- The skill's folder in your skills folder.
- The folder `.content-creator` in the user's home folder, if it is there. It holds HyperFrames and the speech model.
- The gallery copy in Downloads, if there is one.

Keep the user's video projects. Leave Node and ffmpeg unless they ask, because other programs may use them.

## Licence

The code is under the [MIT licence](LICENSE): use it, change it and share it, also in paid work. Work by others is listed in [NOTICE.md](NOTICE.md).

The Zapptrix name, logo and doodle are not part of the free kit, so please use your own.
