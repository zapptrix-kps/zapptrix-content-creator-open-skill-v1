# Pieces

Everything in the gallery, with the names to use in code. Made from the gallery's own list, so it always matches.

- `piece("C26", t, { title: "Album out now", size: 1.2 })`: give only the settings that change. A prompt uses the name in *italics*; code uses the `key`.
- Also for every piece: `size` (the corners stay the same), `rotate` (degrees, clockwise; less than 0 turns it the other way; not for pieces that fill the frame), `corner` (px), `palette: { primary: "#..." }`, `font`.
- "The palette's primary" in a prompt is `palette: { primary: ... }`. "Font colour" is `font`. "Background" belongs to the scene: `on`.
- Loops last 4 seconds, except C76. **Fills the frame** means: no position, and give it `w` and `h`.
- `effect("E01", t, { dir: "up", dur: .6 })` gives the styles for a box around the piece. Transitions go in `cuts`.
- C96 Candlesticks: ask for real prices, the sample is invented. C49 Podcast Row: measure `levels` from the user's audio.

## Elements

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C01 | Checkbox | One task that ticks itself off and strikes through. | surface, ink | `label` "Record voiceover" |
| C02 | Radio | Three choices with a highlight that slides between them. | surface, ink | *Option 1* `option1` "Every day"; *Option 2* `option2` "Every week"; *Option 3* `option3` "Every month" |
| C03 | Toggle | A switch that turns on, then off. | primary, ink | none |
| C04 | Slider | A level going up and settling back down. | surface, ink | `label` "Volume"; `from` 0 to 100 (24); `to` 0 to 100 (76) |
| C05 | Progress Bar | An export or upload that fills, then confirms. | primary, teal, surface, ink | `label` "Exporting video"; *Done label* `doneLabel` "Ready to post" |
| C06 | Text Input | A question field that types itself and sends. | primary, surface, ink | `text` "Three-minute pasta"; `placeholder` "What's your video about?" |
| C07 | Badge | A small live label with a pulsing dot. | primary, surface | `label` "New episode" |
| C08 | Button | A follow button that gets pressed and confirms. | surface, ink | `label` "Follow"; *Pressed label* `pressedLabel` "Following" |
| C09 | Avatar | A person introduced with a ring that draws around them. | primary | `name` "Maya Rao"; `note` "Cooks on camera"; `face` 0 to 3 (0) |
| C10 | Category Chips | Three topic pills, one active at a time. | surface, ink | *Option 1* `option1` "All"; *Option 2* `option2` "Recipes"; *Option 3* `option3` "Gear" |
| C11 | Nav Bar | An app tab bar with a marker that travels. | primary, surface | none |
| C12 | Avatar Stack | A crowd arriving, with a rising count. | surface | `count` 10 to 99999 (1248); `note` "watching now" |
| C122 | Search Bar | A question typed into a search box. Suggestions drop down from the third letter. | primary, accent, surface | *Search* `query` "how to edit"; `suggestions` "how to edit a reel, how to edit on a phone, how to edit faster" |
| C123 | File Upload | A file dropped in, uploaded and ticked off. | primary, accent, ink, surface | *File name* `file` "pasta-reel.mp4"; *Size in MB* `megabytes` 1 to 999 (48); `hint` "Drop your file here"; *When done* `doneLabel` "Uploaded" |

## Buttons

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C13 | Press Button | A save button being pressed. | primary, surface, ink | `label` "Save this" |
| C14 | Gleam Button | A button that catches the light. | surface, ink | `label` "Subscribe" |
| C15 | Beacon Button | A live button sending out rings. | primary, accent, surface, ink | `label` "Go live" |
| C16 | Tap Button | A pointer flies in and taps a button. | lavender, surface, ink | `label` "Tap for the recipe" |
| C17 | Arrow Button | A swipe-to-unlock button. The handle slides across and lands on a tick. | surface, ink | `label` "Watch next"; *When done* `doneLabel` "Playing now" |
| C18 | Link Stack | Three links, like a link-in-bio page. | primary, accent, lavender, surface | *Link 1* `link1` "Newsletter"; *Link 2* `link2` "Podcast"; *Link 3* `link3` "Full video" |

## Cards

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C19 | Checklist | Three steps ticked off in order. | surface, ink | `title` "Before you post"; *Item 1* `item1` "Hook in two seconds"; *Item 2* `item2` "Captions on"; *Item 3* `item3` "Sources listed" |
| C20 | Price Card | A plan with its price counting up. | primary, accent, surface, ink | `plan` "Creator"; `badge` "Popular"; `price` 0 to 999 (12); `per` "a month"; *Feature 1* `feature1` "Unlimited exports"; *Feature 2* `feature2` "120 templates"; `button` "Start free" |
| C21 | Price Tag | A hanging tag that swings. | accent | `label` "Starter"; `price` "$29"; `note` "one payment"; `swing` 0 to 20 (5); `tie` "knot" / "bow" / "none" ("bow"); `thread` colour (automatic) |
| C22 | Profile Row | A creator gaining one follower. | primary, surface, ink | `name` "Theo Lind"; `followers` 0 to 999999 (8412); `face` 0 to 3 (1) |
| C23 | Toggle Card | A setting that lights up when switched on. | accent, surface, ink | `title` "Reminders"; *On note* `onNote` "Every weekday at 9"; *Off note* `offNote` "Off for now" |
| C24 | Statement Card | One strong sentence, word by word. | blue, surface | `text` "Small steps add up to big work."; `name` "Sana Iqbal"; `face` 0 to 3 (3) |
| C25 | Post Card | A photo post that gets a like. | primary, surface | `handle` "mayacooks"; `picture` "hills" / "night" / "cup" / "blocks" ("cup"); `likes` 0 to 999999 (3204) |
| C26 | Event Card | A date, a place and a picture. | primary, surface, ink | `title` "Launch night"; `place` "Dockside Studio, 7 pm"; `month` "Mar"; `day` "12"; `picture` "hills" / "night" / "cup" / "blocks" ("hills") |
| C27 | Clock Card | Time moving forward on a real clock face. | primary, surface, ink | `place` "Tuesday in Lisbon" |
| C28 | Weather Card | The forecast for a place, with falling rain. | accent, blue, surface | `temperature` -20 to 50 (18); `summary` "Light rain" |
| C29 | Map Card | A route drawing itself across a map. | primary, teal, blue, surface, ink | `title` "Morning ride"; *Distance (km)* `distance` 0.1 to 99 (6.4); `note` "km along the river" |
| C30 | Feature Card | One benefit, explained in a line. | lavender, surface, ink | `title` "Edit in half the time"; `body` "Cut, caption and export without leaving your phone."; `button` "Try it free" |
| C31 | Up Next | What comes next, with a countdown ring. | primary, surface, ink | `kicker` "Up next"; `title` "Finding your voice" |
| C32 | Stat Card | A big number over a week of bars. | primary, teal, surface, ink | `label` "Views this week"; `value` 0 to 999999 (48210); `change` "+18%" |
| C33 | Stat Tiles | Three results on solid colour. | primary, accent, lavender | *Value 1* `value1` "3×"; *Note 1* `note1` "faster edits"; *Value 2* `value2` "90%"; *Note 2* `note2` "watch to the end"; *Value 3* `value3` "1.2M"; *Note 3* `note3` "people reached" |
| C34 | Step Cards | Three numbered stages rising into place. | primary, accent, lavender | *Step 1* `step1` "Plan"; *Step 2* `step2` "Shoot"; *Step 3* `step3` "Post" |
| C35 | Quote Card | A quote that writes itself by hand. | primary, surface | *Line 1* `line1` "Make it simple,"; *Line 2* `line2` "then make it move."; `name` "Ade Cole, editor" |
| C36 | Comment Card | A viewer comment that gets a like. | primary, surface | `handle` "theo.lind"; `text` "Wait, can you explain that one more time?"; `likes` 0 to 99999 (248) |
| C37 | Poll | Two answers racing to their share. | primary, accent, lavender, surface, ink | `question` "Which hook wins?"; *Option 1* `option1` "A question"; *Option 2* `option2` "A bold claim"; *First option (%)* `share` 0 to 100 (62) |
| C38 | Video Card | A video card that starts playing. | surface, ink | `title` "First light, day one"; `picture` "hills" / "night" / "cup" / "blocks" ("hills") |
| C39 | Action Banner | A dark banner with one offer. | accent, surface, ink | `title` "Go further"; `note` "Your first week is free" |
| C40 | Ring Summary | How the time was spent, as a ring. | primary, accent, lavender, surface, ink | `total` 1 to 999 (26); `unit` "hours"; *Part 1* `part1` "Filming"; *Part 2* `part2` "Editing"; *Part 3* `part3` "Planning" |
| C41 | Habit Streak | A habit filling in day by day. | primary, surface, ink | `title` "15-day streak"; `month` "March"; `days` 1 to 28 (17) |
| C114 | Calendar Card | A month. One date is tapped and its event opens below. For launches, deadlines and events. | primary, surface, ink | *Month* `month` "January" to "December" ("March"); `year` 2024 to 2035 (2027); *Marked day* `day` 1 to 31 (12); *Event* `note` "Launch night" |
| C118 | Countdown | Time left, ticking down once a second. For launches and sales. | primary, ink, surface | `title` "Doors open in"; `days` 0 to 99 (2); `hours` 0 to 23 (14); `minutes` 0 to 59 (30); `seconds` 0 to 59 (5) |
| C121 | End Card | The last seconds of a video: a follow and what comes next. | primary, accent, ink, surface | `name` "Maya Rao"; `handle` "@mayacooks"; `button` "Follow"; *After the tap* `pressedLabel` "Following"; *Small line* `nextLabel` "Next video"; *What is next* `next` "Fresh pasta without a machine"; `face` 0 to 3 (0); in a film also `photo`, your own picture, 92 x 92 |

## Layouts

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C42 | Chat Bubbles | A short exchange, typing dots included. | blue, surface | *Message 1* `message1` "Is this real?"; *Message 2* `message2` "Yes, and it's free."; *Message 3* `message3` "Show me now!" |
| C43 | Lower Third | Name and role, for introducing a speaker. | primary, ink | `name` "Maya Rao"; `role` "Chef, Small Table" |
| C44 | Ticker Strip | Two crossing tapes of moving text. | accent, surface, ink | *Line 1* `line1` "New episode"; *Line 2* `line2` "Out this Friday"; *Text speed* `pace` 0.25 to 4 (1); `direction` "left" / "right" / "opposite" ("opposite") |
| C45 | Notice Stack | Notifications landing and pushing each other down. | surface | *Notice 1* `notice1` "Theo started following you"; *Notice 2* `notice2` "Sana left a comment"; *Notice 3* `notice3` "Ade shared your video" |
| C46 | Icon Orbit | Four icons circling a person. | primary, accent, teal, lavender | `face` 0 to 3 (0) |
| C47 | Step List | Three steps with a highlight moving down. | primary, surface | *Item 1* `item1` "Write the hook"; *Item 2* `item2` "Film in one go"; *Item 3* `item3` "Cut the silence" |
| C48 | Bento Grid | Four tiles of mixed facts and pictures. | primary, accent, lavender, ink | `percent` 0 to 100 (68); `picture` "hills" / "night" / "cup" / "blocks" ("hills") |
| C49 | Podcast Row | An episode playing. The waveform follows your real audio once your agent has the file. | primary, surface, ink | `title` "Quiet mornings"; `note` "Episode 12"; *Waveform* `wave` "bars" / "line" ("bars") |
| C50 | Day Strip | A week with the current day moving. | primary, surface, ink | *First date* `firstDate` 1 to 27 (18) |
| C94 | Animated Beam | Beams of light travelling between connected things. For showing how parts work together. | primary, accent, teal, lavender, pink, surface, ink | `direction` "in and out" / "in" / "both ways" ("in and out"); `sources` 1 to 4 (3); `curve` 0 to 1.6 (1); *Beam thickness* `thickness` 2 to 14 (5) |
| C95 | Wavy Banner | A ribbon that waves across the frame with text running along it. | accent, ink | `text` "New episode every Friday"; *Wave height* `wave` 0 to 70 (34); *Ribbon* `thickness` 32 to 120 (64); *Text speed* `pace` 0.25 to 4 (1); `direction` "left" / "right" ("left") |
| C117 | Comparison Table | This against that, with ticks and crosses. End each row with two values: yes, no or a short word. | primary, ink, surface | `title` "Which one wins?"; *First* `left` "Ours"; *Second* `right` "Others"; `rows` "Free yes no, Works offline yes no, No watermark yes no, Needs an account no yes" |
| C119 | Before and After | A divider that sweeps across two pictures. | surface | `label1` "Before"; `label2` "After"; `picture1` "hills" / "night" / "cup" / "blocks" ("night"); `picture2` "hills" / "night" / "cup" / "blocks" ("hills"); in a film also `before` and `after`, your own pictures or clips, 288 x 216 |
| C120 | Timeline | Dated steps down a line. Start each step with its date. | primary, ink, surface | `title` "How we got here"; *Steps* `data` "2023 First video, 2024 1000 followers, 2025 Own kitchen, 2026 The cookbook" |

## Data

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C51 | Count Up | A number rolling up like an odometer. | none | `value` "12,840"; `label` "people reached today" |
| C52 | Ring Gauge | A percentage as a ring of ticks. | primary | `percent` 0 to 100 (72); `label` "watched to the end" |
| C53 | Bar Compare | Before and after, side by side. | primary | `before` "Before"; `after` "After"; *Before value* `beforeValue` "1×"; *After value* `afterValue` "3×" |
| C54 | Podium | First, second and third place. | primary, accent, lavender | none |
| C96 | Candlesticks | A share price drawn candle by candle. Give your agent the real prices, the ones here are made up. | primary, accent, teal, lavender, blue, pink, surface, ink | `name` "Your company"; `ticker` "TICK"; `currency` "$"; *Start price* `start` 1 to 5000 (120); *Change (%)* `change` -90 to 200 (18); `pattern` "steady" / "spike" / "dip" ("steady"); `candles` 8 to 48 (26); *Average line* `average` "on" / "off" ("on"); `volume` "on" / "off" ("on") |
| C97 | Horizontal Bars | Ranked bars. The longest one stands out. | primary, accent, teal, lavender, blue, pink, surface, ink | `title` "What we cook most"; *Your numbers* `data` "Pasta 64, Rice 48, Bread 31, Soup 22"; `unit` "%"; `colours` "top one" / "one" / "many" ("top one") |
| C98 | Column Chart | Upright bars for months, days or stages. | primary, accent, teal, lavender, blue, pink, surface | `title` "Videos posted"; *Your numbers* `data` "Jan 8, Feb 11, Mar 9, Apr 15, May 18, Jun 24"; `unit` ""; `colours` "top one" / "one" / "many" ("top one") |
| C99 | Line Chart | A line that draws itself, with its value riding along. Add a second line to compare. | primary, blue, surface | `title` "Followers"; *Your numbers* `data` "Mon 12, Tue 18, Wed 16, Thu 27, Fri 31, Sat 44"; *Second line* `second` ""; `unit` "k"; `fill` "on" / "off" ("on") |
| C100 | Donut Chart | Shares of a whole, with a legend. Set the hole to 0 for a pie. | primary, accent, teal, lavender, blue, pink, surface | `title` "Where the day goes"; *Your numbers* `data` "Filming 40, Editing 35, Planning 15, Posting 10"; `centre` "8 h"; `hole` 0 to 85 (62) |
| C101 | Stacked Bars | What each total is made of, stacked or side by side. | primary, accent, teal, lavender, blue, pink, surface | `title` "Hours per video"; *Your numbers* `data` "Reel 2 3 1, Short 1 2 1, Vlog 5 6 2, Talk 3 4 1"; `parts` "Film, Edit, Post"; `layout` "stacked" / "side by side" ("stacked") |
| C102 | Radial Bars | Up to four goals as rings. | primary, accent, teal, lavender, blue, pink, surface, ink | `title` "Goals this month"; *Your numbers* `data` "Posts 86, Replies 64, Lives 42" |
| C103 | Bar Race | Bars that overtake each other. Give each name a start and an end number. | primary, accent, teal, lavender, blue, pink, surface | `title` "Most watched"; *Your numbers* `data` "Pasta 62 74, Noodles 35 91, Curry 48 58, Salad 41 30"; `unit` "k" |
| C104 | Funnel Chart | How many people are left at each step. Bar widths are softened so small steps stay readable. | primary, accent, teal, lavender, blue, pink, surface | `title` "From view to sale"; *Your numbers* `data` "Saw it 12000, Clicked 4800, Signed up 1900, Bought 640" |
| C105 | Waffle Chart | A percentage as 100 squares. | primary, surface, ink | `percent` 0 to 100 (68); `text` "of the pasta is gone" |
| C106 | Heatmap | Busy and quiet times in a week. The pattern is made up, so give your agent real numbers. | primary, surface, ink | `title` "Best time to post"; `days` "M, T, W, T, F, S, S"; `rows` "9 am, 12 pm, 3 pm, 6 pm, 9 pm"; `peak` "6 pm" |
| C107 | Bubble Chart | Three numbers at once: across, up and size. | primary, accent, teal, lavender, blue, pink, surface | `title` "Effort and reward"; *Across* `x` "Hours spent"; *Up* `y` "Views"; *Your numbers* `data` "Reel 20 60 26, Vlog 72 78 34, Post 14 24 14, Live 52 38 20" |
| C108 | Radar Chart | Strengths and gaps at a glance. | primary, surface | `title` "Creator skills"; *Your numbers* `data` "Story 82, Light 60, Sound 74, Pace 90, Colour 55" |
| C109 | Slope Chart | What rose and what fell between two dates. | primary, accent, teal, lavender, blue, pink, surface | `title` "Before and after"; `left` "2025"; `right` "2026"; *Your numbers* `data` "Reels 22 64, Posts 48 41, Lives 12 30"; `unit` "k" |
| C110 | Treemap | Shares as blocks, biggest first. | primary, accent, teal, lavender, blue, pink | *Your numbers* `data` "Food 46, Travel 22, Tech 16, Music 10, Other 6"; `unit` "%" |
| C111 | Metric Rows | A few key numbers with their trend. The small lines only show direction. | primary, teal, surface | `title` "This week"; *Your numbers* `data` "Views 48200 18, Saves 3140 32, Shares 890 -6" |
| C112 | Speedometer | A needle on a dial, from low to high. | primary, accent, teal, surface, ink | `value` 0 to 100 (78); `label` "Viewer attention"; `low` "Low"; `high` "High" |
| C113 | Pictogram | So many people out of ten. | primary, surface, ink | `count` 0 to 20 (7); `total` 2 to 20 (10); `text` "guests asked for seconds" |

## Text

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C55 | Hook Line | A small set-up line, then the big word. | none | *Small line* `small` "It starts with a"; *Big line* `big` "good hook." |
| C56 | Typewriter | A line typed out character by character. | primary | `text` "Here's the trick" |
| C57 | Word Swap | One word rolling through three options. | primary | `lead` "Make it"; *Word 1* `word1` "faster"; *Word 2* `word2` "calmer"; *Word 3* `word3` "better" |
| C58 | Bouncy Letters | Letter tiles bouncing in your colours. | primary, accent, teal, lavender, blue | `text` "Playful" |
| C59 | Title Stack | Three lines, lit one at a time. | none | *Line 1* `line1` "Start small."; *Line 2* `line2` "Stay curious."; *Line 3* `line3` "Post often." |
| C60 | Pill Headline | A headline with one word in a filled pill. | primary | *Pill text* `pillText` "Planning"; `rest` "made easy" |
| C61 | Sparkle Word | One happy word with sparkles. | primary, accent, teal, lavender | `text` "Wow" |
| C62 | Layered Title | A title that fans out in colour. | primary, accent, teal | `text` "Layers"; `depth` 2 to 20 (9) |
| C63 | Marker Line | A key phrase highlighted by a marker. | accent | *Line 1* `line1` "Read this"; *Line 2* `line2` "part twice" |
| C64 | Decode | Scrambled characters resolving into a word. | none | `text` "UNLOCKED" |
| C65 | Ring Text | A sentence turning around an arrow. | primary, accent | `text` "Follow for more"; *Text speed* `pace` 0.25 to 4 (1); `direction` "clockwise" / "anticlockwise" ("clockwise") |
| C66 | Burst Word | A comic burst for a big moment. | primary | `text` "Boom!"; `points` 6 to 32 (16) |

## Shapes

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C67 | Buddy | A friendly character peeking in. Pick a buddy, a dog or a cat. **Fills the frame.** | primary, accent, lavender, pink, surface, ink | *Who* `kind` "buddy" / "dog" / "cat" ("buddy") |
| C68 | Shape Friends | Three small characters hopping in turn. | primary, accent, teal | none |
| C69 | Squiggle | A thick line looping across the frame. **Fills the frame.** | primary, pink | `thickness` 2 to 40 (16) |
| C70 | Asterisk | A slowly turning asterisk. | primary | `thickness` 3 to 20 (13) |
| C71 | Shape Burst | Shapes bursting out from the centre. **Fills the frame.** | primary, accent, teal, lavender, blue, pink, ink | none |

## Mockups

**What is on the screen.** C73, C78, C79 and C115 take `screen`. When the user says what they want to see there, draw it yourself. Do not put their sentence on the screen.

```js
piece("C115", t, { screen: ({ t }) => h("div", { style: { position: "absolute", inset: 0, display: "grid", placeItems: "center", background: colour("accent") } }, piece("C114", t, { size: 1.8 })) })
piece("C78", t, { screen: ({ t }) => h(Clip, { src: clip("assets/videos/demo.mp4"), t }) })
```

- `w` and `h` are the size of the screen: iPhone 348 x 756, Android 354 x 762, MacBook 1088 x 720, browser 1152 x 656. Other pieces fit on a phone at their normal size. On a MacBook or in a browser, use `size` 2 or more and text of 36 or larger, so it can be read on a phone.
- Keep the top 64 clear on the phones and the top 48 clear on the MacBook, for the camera.
- Move it from `t`, like everything else. The MacBook is open at about 1.2 s, so start after that.
- It replaces the time, message, window and wallpaper of the mockup.

**Posts and comments.** In `fill parent`, C74, C75 and C125 can show comments under the post or video. First see if the real comments can be read, from the link, a screenshot or the user. If so, give them as `commentList`, one a line: `"Theo: It works!\\nSana: Saving this."`. If there are none, leave `commentList` out: the comments are then off, and on C74 the text gets the room with the buttons at the bottom, and C125 shows its `description`. Never make comments up. The ones in the gallery are samples, and the kit does not show them. A long post scrolls by itself. Over 420 letters, C74 leaves the comments out. Set `verified` to "on" only when the real account has the tick.

**An app's own colours.** C74 to C77 and C125 copy real apps, so their backgrounds, text, buttons, ticks and likes never follow the theme. The palette colours only the stand-in pictures. Do not recolour the rest. For a dark look, use `theme: "dark"` where there is one.

**WhatsApp chat.** `chat` has one message a line, starting with `in:` or `out:`. It plays on its own clock, about 2 to 3 seconds a message, so give the scene enough time or play it faster with `t * 1.5`. In a film, `starts: [1.1, 3.4, 6]` sets the second each message begins, to match a voiceover. `photo` is a drawing for the contact's picture. The wallpaper is our own. For another background, the user gives a picture they may use: `wallpaper: asset("assets/images/chat.jpg")`.

**Filling the parent.** C72, C73, C74, C75, C76, C116, C124 and C125 take `layout: "fill parent"`. They lose the card look and fill the whole frame, or the screen of a mockup. Put them straight in the scene or the screen, not inside `Put`. `size` is then the zoom of what is inside. `top` keeps room for the camera or an app's own buttons: 64 on the phones, 24 on the MacBook at `size` 2, and 96 on a full vertical frame.

```js
piece("C76", t, { layout: "fill parent" })
piece("C78", t, { screen: ({ t }) => piece("C116", t, { layout: "fill parent", top: 64 }) })
piece("C115", t, { screen: ({ t }) => piece("C124", t, { layout: "fill parent", size: 2, top: 24 }) })
```

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C72 | Terminal Window | A command and its results. | accent, surface | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); `command` "make video"; *Line 1* `line1` "Script ready"; *Line 2* `line2` "Captions added"; *Line 3* `line3` "Render done" |
| C73 | Browser Window | A web page in a browser. Say what is on the page, or use a screenshot. | surface, ink | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); *What is on the screen?* `screen`, a drawing (see above); `address` "smalltable.example"; *Line 1* `line1` "Good"; *Line 2* `line2` "morning"; `picture` "hills" / "night" / "cup" / "blocks" ("hills") |
| C74 | Tweet Card | A post with its counts climbing. In fill parent it can show the comments too. | accent, blue, teal, lavender, pink (pictures only) | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); `comments` "on" / "off" ("on"); *Comments, one a line* `commentList`, real comments only, see above; *Mode* `theme` "light" / "dark" ("light"); `name` "Maya Rao"; `handle` "@mayacooks"; *Verified tick* `verified` "on" / "off" ("on"); `text` "Write the hook first. Then build the whole video around it."; `date` "9:41 AM, 12 Mar"; `replies` 0 to 9999 (48); `reposts` 0 to 9999 (132); `likes` 0 to 999999 (1440); `face` 0 to 3 (0); in a film also `photo` and `picture`, your own pictures |
| C75 | Tweet Thread | A three-part thread, one post at a time. In fill parent it can show the comments too. | accent, blue, teal, lavender, pink, primary (pictures only) | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); `comments` "on" / "off" ("on"); *Comments, one a line* `commentList`, real comments only, see above; *Mode* `theme` "light" / "dark" ("light"); `name` "Maya Rao"; *Verified tick* `verified` "on" / "off" ("on"); `reply` "Theo Lind"; `post1` "Three things I wish I knew sooner."; `post2` "Go on, we're listening."; `post3` "One: start before you feel ready." |
| C76 | WhatsApp Chat | A whole chat. Messages are typed, sent and read, and the list moves up. See above. | lavender (pictures only) | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); *Mode* `theme` "light" / "dark" ("light"); `contact` "Riya"; `status` "online"; *Chat, one message a line* `chat` "in: Did you post the new reel?\nout: Just now 🎉 Go and have a look\nin: Loved the hook!\nout: Thank you! Part two is on Friday."; in a film also `photo`, `wallpaper` and `starts` |
| C77 | WhatsApp Notification | Two messages arriving on a lock screen. | teal, primary, pink (pictures only) | *Name 1* `name1` "Creator group"; *Message 1* `message1` "Arjun: the edit looks great 👏"; *Name 2* `name2` "Riya"; *Message 2* `message2` "Are we still on for the shoot?" |
| C78 | iPhone Mockup | An iPhone. Say what is on its screen, or use your clip. | pink | *What is on the screen?* `screen`, a drawing (see above); `time` "9:41"; `date` "Tuesday 12 March"; `sender` "Maya Rao"; `message` "New video is live"; `picture` "hills" / "night" / "cup" / "blocks" ("hills") |
| C79 | Android Mockup | An Android phone. Say what is on its screen, or use your clip. | accent, teal, blue | *What is on the screen?* `screen`, a drawing (see above); `picture` "hills" / "night" / "cup" / "blocks" ("night") |
| C115 | MacBook Mockup | A MacBook laptop that opens. Say what is on its screen, or use your clip. | lavender, primary | *What is on the screen?* `screen`, a drawing (see above); *Window title* `title` "Launch plan"; `time` "9:41"; *Wallpaper* `picture` "hills" / "night" / "cup" / "blocks" ("hills") |
| C116 | AI Chat Window | A chat with an AI assistant. The answer streams in. | primary, ink, surface | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); `name` "Assistant"; *Question* `prompt` "Plan a reel about pasta"; *Answer* `reply` "Here is a simple plan. Open on the sauce, cook in three cuts, then end on the first bite." |
| C124 | Code Editor | Code typed line by line, in colour. | surface | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); *File name* `file` "reel.js"; `code` "// Pick the best shot\nconst clips = load(\"pasta\");\nconst best = clips.sort(byLight);\n\nexport function reel() {\n  return cut(best, 15);\n}" |
| C125 | YouTube Video | A YouTube video page: it plays, gets a subscribe and a like. In fill parent it can show the comments too. | primary, lavender, teal, blue, pink, accent (pictures only) | `layout` "card" / "fill parent" ("card"); *Space at the top* `top` 0 to 160 (0); `comments` "on" / "off" ("on"); *Comments, one a line* `commentList`, real comments only, see above; *Mode* `theme` "light" / "dark" ("light"); *What is in the video?* `screen`, a drawing or a clip, as for the mockups; `title` "Fresh pasta in three minutes"; `channel` "Maya Cooks"; *Verified tick* `verified` "on" / "off" ("on"); `subscribers` "84K subscribers"; `views` "12K views"; `date` "2 days ago"; `likes` "3.1K"; `length` "3:04"; `description` "No machine, no stress. Flour, eggs and a rolling pin. The full recipe is in the first comment."; `picture` "hills" / "night" / "cup" / "blocks" ("hills"); in a film also `photo`, the channel's picture |

## Overlays

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C80 | Confetti | Paper confetti falling over the frame. **Fills the frame.** | primary, accent, teal, lavender, blue, surface | `amount` 0.2 to 3 (1) |
| C81 | Snowfall | Snow at three depths. **Fills the frame.** | blue | `amount` 0.2 to 3 (1) |
| C82 | Rain | Rain with ripples at the bottom. **Fills the frame.** | none | `amount` 0.2 to 3 (1) |
| C83 | Fireworks | Rockets that rise and burst. **Fills the frame.** | primary, accent, teal, lavender | *Burst size* `burst` 0.4 to 1.8 (1) |
| C84 | Balloons | Balloons floating up past the frame. **Fills the frame.** | primary, accent, teal, lavender, blue, surface | `release` "random" / "together" / "waves" / "centre" ("random"); `amount` 0.2 to 3 (1) |
| C85 | Falling Leaves | Autumn leaves turning as they fall. **Fills the frame.** | primary, accent | `amount` 0.2 to 3 (1) |

## Backgrounds

| ID | Name | What it is | Palette colours | Settings |
|---|---|---|---|---|
| C86 | Dot Field | A dot grid with a wave passing through. **Fills the frame.** | surface, ink | `headline` "Your headline"; `gap` 10 to 48 (20) |
| C87 | Graph Paper | Drifting graph paper. **Fills the frame.** | blue, surface | `headline` "Your headline"; *Grid size* `gap` 10 to 64 (24) |
| C88 | Colour Tiles | Tiles that keep changing colour. **Fills the frame.** | primary, accent, teal, lavender, blue, pink, surface | `headline` "Your headline"; *Margin* `gap` 0 to 16 (6) |
| C89 | Moving Stripes | Bold diagonal stripes on the move. **Fills the frame.** | primary, accent, surface | `headline` "Your headline"; *Stripe width* `width` 4 to 60 (20) |
| C90 | Sun Rays | Slow turning rays. **Fills the frame.** | accent, surface | `headline` "Your headline" |
| C91 | Checkerboard | A drifting checkerboard. **Fills the frame.** | lavender, surface | `headline` "Your headline"; *Square size* `cell` 10 to 80 (32) |
| C92 | Sonar Rings | Rings spreading from the centre. **Fills the frame.** | teal, surface | `headline` "Your headline"; *Line* `thickness` 1 to 16 (4) |
| C93 | Floating Shapes | Simple shapes drifting upward. **Fills the frame.** | primary, accent, lavender, blue, surface | `headline` "Your headline" |

## Effects

| ID | Name | Seconds | For | Settings |
|---|---|---|---|---|
| E01 | Rise | 0.6 | A calm entrance for text and cards. | *Moves* `dir` "left" / "right" / "up" / "down" ("up"); `amount` 0.3 to 2 (1) |
| E02 | Pop In | 0.5 | A playful entrance for badges and buttons. The only one that bounces. | `amount` 0.3 to 2 (1) |
| E03 | Focus | 0.7 | Pulls a title into focus. | `amount` 0.3 to 2 (1) |
| E04 | Slide In | 0.6 | Lists, lower thirds and anything that enters from a side. | *Moves* `dir` "left" / "right" / "up" / "down" ("right"); `amount` 0.3 to 2 (1) |
| E05 | Wipe Reveal | 0.8 | Uncovers an element from one edge. | *Moves* `dir` "left" / "right" / "up" / "down" ("right") |
| E06 | Stamp | 0.4 | Slams a key word or verdict onto the frame. | `amount` 0.3 to 2 (1) |
| E07 | Shake | 0.6 | Says no. For warnings and mistakes. | `amount` 0.3 to 2 (1) |
| E08 | Pulse | 1 | One soft swell on a call to action. | `amount` 0.3 to 2 (1) |
| E09 | Float | 4 | Keeps a still element alive while you talk. | `amount` 0.3 to 2 (1) |
| E10 | Flip In | 0.7 | Turns a card to face the camera. | `amount` 0.3 to 2 (1) |
| E11 | Swing Drop | 1.4 | Hangs and swings. For signs and price tags. | `amount` 0.3 to 2 (1) |
| E12 | Camera Punch | 0.6 | Pushes in on a detail, with a tiny wind-up first. | `amount` 0.3 to 2 (1) |
| E13 | Stop Motion | 0.75 | Moves in held poses, like paper cut-outs shot frame by frame. Keeps wiggling after it lands. | *Entrance* `style` "pop" / "crawl" ("pop"); *Crawls* `dir` "left" / "right" / "up" / "down" ("right"); *Idle wiggle* `idle` "on" / "off" ("on"); *Paper edge* `outline` "on" / "off" ("on"); `amount` 0.3 to 2 (1) |

## Transitions

| ID | Name | Seconds | For | Settings |
|---|---|---|---|---|
| T01 | Cross Fade | 0.5 | A quiet change of subject. | none |
| T02 | Slide Cover | 0.7 | The new scene slides over the old one. | *Direction* `dir` "left" / "right" / "up" / "down" ("up") |
| T03 | Momentum Push | 0.7 | Cuts at top speed and carries on in the same direction. | *Direction* `dir` "left" / "right" / "up" / "down" ("left") |
| T04 | Zoom Through | 0.7 | Dives into a detail and lands in the next scene. | none |
| T05 | Circle Reveal | 0.8 | Opens from the centre of the frame. | none |
| T06 | Wipe | 0.7 | A clean edge crosses the frame. | *Direction* `dir` "left" / "right" / "up" / "down" ("left") |
| T07 | Blur Swap | 0.6 | Dreamy, or time passing. | none |
| T08 | Whip Spin | 0.7 | A high-energy jump. | none |
| T09 | Flash Cut | 0.35 | Hits a beat. Use it once. | none |
| T10 | Colour Curtain | 1 | A chapter break in your main colour. | *Direction* `dir` "left" / "right" / "up" / "down" ("up") |
| T11 | Split Doors | 0.8 | Opens from the middle. For reveals and comparisons. | none |
| T12 | Liquid Wipe | 1.1 | A wave of water crosses the frame and bends both scenes. For product and showcase cuts. | *Direction* `dir` "left" / "right" / "up" / "down" ("left"); `bend` 0 to 2 (1); `waves` 0 to 2 (1); *Colour split* `split` 0 to 2 (1); `shine` 0 to 2 (1) |

## Look

Themes: Studio, Night, Orchard, Harbour, Sherbet, Grape, Lagoon, Desert, Midnight, Mono, Corner Shop, Mango Market, Headline, Thank You Note, Pocket Game, Beach Radio, Corduroy, Seaside Sundown. Use one by name (`theme: "Studio"`), or give your own colours: `theme: { ink, surface, background, primary, accent, teal, lavender, blue, pink }`. In styles use `colour("primary")`, and `on("primary")` for text on it.

| Canvas | Size | For |
|---|---|---|
| 9:16 | 1080x1920 | Reels, Shorts, TikTok and Stories |
| 4:5 | 1080x1350 | Instagram and Facebook feed |
| 1:1 | 1080x1080 | Square post |
| 16:9 | 1920x1080 | YouTube and other landscape video |

| Safe zone, px to keep clear | Top | Bottom | Left | Right |
|---|---|---|---|---|
| All vertical apps | 288 | 672 | 65 | 192 |
| Instagram Reels and Stories | 269 | 672 | 65 | 65 |
| YouTube Shorts | 288 | 672 | 48 | 192 |
| TikTok | 108 | 320 | 60 | 120 |

| Type, px on a 1080 px wide canvas | Size | Weight | Font |
|---|---|---|---|
| Display | 120 | 700 | Roboto |
| Title | 84 | 500 | Roboto |
| Subtitle | 56 | 500 | Roboto |
| Body and captions | 48 | 500 | Roboto |
| Label | 32 | 500 | Roboto |
| Handwritten note | 64 | 700 | Caveat |
| Code and figures | 40 | 500 | JetBrains Mono |

Icons: `h(Icon, { n: "camera", s: 80, sw: 2 })`, with any Lucide name and s in units.
