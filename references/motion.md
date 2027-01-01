# Motion design

Measured from real motion design work. Use these rules in every film. Do not lecture the user about them: just make it move well.

**Move fast early, land slowly, never fully stop, and hide every cut inside a movement.**

## The rules

1. **Spend the speed early.** Most of the distance is covered in the first tenth of a second or two, and the rest of the time is a long, soft landing. An even ease in and out looks weak.
2. **Never stop by accident.** After landing, keep a slow drift: 1 to 2 px a frame at most. A frozen frame looks like a slide. Stand still only on purpose, for a line that needs weight.
3. **Cut at top speed.** Push the old scene out faster and faster, cut while it is fastest, and let the new one arrive in the same direction and brake. T03 does this.
4. **One idea per beat, on the voice.** Words land within about 0.1 s of being said, and about 0.2 s apart, before the last one has settled. Follow the voice first and the music second.
5. **Size and weight do the emphasis.** A small light line, then a big bold one tucked under it. The key word gets one extra thing: a colour, a highlight or an underline. Only one.
6. **Give each line a direction.** The first drops from above, the second rises from below. The travel is short, about 4% of the frame's height. Text is readable within 0.3 s, long before it stops.
7. **Move the camera, not every element.** One camera move carries ten elements together. Ten separate animations compete.
8. **Stack depth.** A quiet background, a sharp subject, and something in front, each at its own speed.
9. **Pin something.** A label, a caption or a timeline that stays through every cut makes fast movement readable.
10. **Repeat the grammar, change the picture.** One entrance for most text. Save the special ones for the key moments.
11. **Put the camera in 3D.** Hold an angle for half a second to a second with a slow creep, then swing to a new one and flip its direction.

## Numbers

| Curve, in `Kit.ease` | Seconds | For |
|---|---|---|
| `settle` | 0.55 | Words, chips and cards arriving |
| `glide` | 0.85 to 1.5 | Camera swings, carousels, swapping one thing for the next |
| `punch` | 0.5 to 0.6 | Camera push, with a small pull-back first |
| `release` | 0.45 | Camera pull back |
| `leave` | 0.3 | The old half of a cut |

| Camera | Value |
|---|---|
| Tilt, turn, roll | 9 to 16, 7 to 12, 1.5 to 3 degrees. Flip turn and roll at every swing |
| Words on screen | Lean about 3 to 7 degrees. At most one bigger lean in a film |
| A shot longer than 3 s | Changes angle at least twice |
| Opening of a shot | About 7% wider, then pushes in |
| Shot length | 1.5 to 2 s for a fast film, about 3 s for a story |

The energy comes from how often and how fast it swings, not from a bigger lean.

## Moves that always work

- **Word stack:** the small line drops in word by word, the big line rises into it.
- **Surface tour:** build one large thing, such as an app screen or a page. Hold it wide, punch into a detail, let it type or fill, pull back.
- **Number reveal:** count fast, slow down over the last few values, then bring in the unit.
- **Stop motion (E13):** held poses, for paper and playful things.

## Keep it smooth

- Move things with `transform`, `clip-path` or SVG attributes. Never animate left, top, width, height or margin: browsers round them to whole pixels and the movement shakes.
- Text that grows and shrinks slowly snaps between sizes. Draw it larger and scale the whole layer.
- A line that draws itself and the thing that travels on it share one distance.
- Pinned things must not copy one scene's camera, or they jump at the cut.
- A larger piece keeps its corner radius. An inner corner is the outer corner minus the gap.
- Lines drawn straight on a background use that background's readable colour: `on("teal")`.

## Avoid

- Bounce as a habit. Real moves rarely overshoot.
- Everything at once. Each shot has one main move.
- Thin contrast, and important words in tiny type.
- Copying the artwork of a reference. Take the movement, never the pictures or characters.

## Check before showing

Fastest in the first third? Nothing frozen by accident? Cuts inside a movement? Words with the voice? One main move in each shot? Something pinned? Text inside the safe zone at the end of every swing?
