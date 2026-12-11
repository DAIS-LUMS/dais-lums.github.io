# Distributed and AI Systems Lab @ LUMS

The lab website, live at https://dais-lums.github.io/. It is plain HTML and CSS with
a little script (the theme toggle, the home page's hero animation, and the Safe Online
charts). There is no build step and nothing to install.

```
index.html          home page
research.html       research areas and projects
people.html         faculty and researchers, with a short description each
people/NAME/        one page per person, with their projects (people/zaeem/index.html)
alumni.html         past students and researchers: a name and where they went next
publications.html   papers since 2018 by year, plus Under review and Preprints
news.html           announcements
safe-online/        the Safe Online project: index.html (the hub), www-2024.html,
                    www-2026.html and audit.html (one interactive results page per study)
assets/styles.css   colors, fonts, and layout
assets/safe-online.css      extra styles for the four safe-online/ pages (charts, tables, the map)
assets/safe-online/         their scripts: charts.js (shared), one script per results page,
                            and audit-data.js (the numbers behind the audit map)
assets/theme.js     light and dark mode toggle
assets/hero.css     layout of the home page's hero graphic: its window, topic name, Auto switch, topic buttons (index.html only)
assets/hero.js      draws the hero graphic's four scenes on a canvas, and runs its buttons (loaded by index.html only)
assets/brand/mark.svg      the logo used in the header and as the browser tab icon (the hex seal)
assets/brand/seal.svg      the full hex seal; also shown in the footer of every page
assets/brand/mark-hex.svg  a compact lime-hexagon version, for very small sizes
assets/brand/mark-cloud.svg  an earlier mark: the dl in a lime cloud
assets/brand/mark-box.svg    the first mark: the dl in a lime box
assets/brand/apple-touch-icon.png  the home-screen icon on iPhones and iPads
assets/lab-photo.jpg  group photo, shown as the banner on the home page
assets/people/      portraits for people.html (square, about 320 px)
```

The site opens in light mode. The header button switches to dark mode, and the
browser remembers the visitor's choice.

## Preview

Serve the folder, open http://localhost:8000, and refresh after each change:

```
python3 -m http.server 8000
```

Links to the home page point at the folder (`./`, or `../../` from a person's
page) so the address bar shows `dais-lums.github.io` and not `.../index.html`.
That needs a server: opening the HTML files straight from disk shows a file
listing when you click Home.

## Edit the content

| To change        | Do this                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------- |
| Hero text        | In `index.html`, edit the `<h1>` and `<p class="lead">`                                 |
| Lab photo        | Replace `assets/lab-photo.jpg` (keep the name, or update the `<img>` in `index.html`)   |
| Research areas   | In `research.html`, edit a `<section>`; update its card in `index.html` and jump link   |
| A new person     | Copy an `<article class="profile">` in `people.html`, and copy a folder in `people/`    |
| An alumnus       | In `alumni.html`, copy an `<li>` into its place in the list, which is ordered by placement (top CS programs first, then other schools, then jobs); give the name, and in the `<span>` where they went next |
| A person's work  | In `people/NAME/index.html`, add an `<li>` to the `<ul class="papers">` project list     |
| Publications     | In `publications.html`, add an `<li>` under the year with a one- or two-sentence summary from the abstract, or copy a `<div class="year">`; add the year to the links at the top |
| News             | In `news.html`, add an `<li>` at the top of the list                                    |
| Safe Online text | Edit the page in `safe-online/`; the numbers in its charts are in `assets/safe-online/` |
| Colors and fonts | Edit the variables at the top of `assets/styles.css` (light and dark have their own)    |
| Hero animation   | The four scenes are drawn by `assets/hero.js` (see "Hero animation")                   |
| The logo         | Copy a mark over `assets/brand/mark.svg` (see "Brand" below)                            |

The home page shows the latest news and papers. Update those short lists in
`index.html` when you add new items.

The header and footer are repeated in every HTML file: the six pages, the four
pages in `safe-online/`, and each `people/NAME/index.html` (17 files today). When
you change a menu link, the address, or the email, change it in every file. The
person pages sit two folders down, so their links to the site start with `../../`.
The `safe-online/` pages sit one folder down, so theirs start with `../`.

## Hero animation

The graphic beside the home page headline is a window that zooms through four small scenes, one per research
area and numbered like the cards below it. Scenes 02 to 04 are 11 seconds long and scene 01 is 17.9 (`DUR` in
`assets/hero.js`); each ends by zooming into one detail, which opens into the next scene, so the four loop
without a cut:

01 Agentic AI: the tool-partitioning paper. A team console where the tools are split between two agents by a
glass wall; the camera follows the attacker's account as it bounces off the wall, is written into the shared
record, slides under the wall and gets paid by the other agent, while the chat reports every invoice paid. The
camera then pulls back to a single agent beside it (also paid), and back again to a wall of runs that resolve
at the paper's rates for the same attacks (48% one agent, 53% a team); zooms into one run.
02 Child Safety: a multimodal LLM checks a few frames of an ad on a children's video, flags it, and costs
about 21 times less than checking every frame; zooms into the search box.
03 Measurement: the AI Overview (with sponsored products) pushes publishers' results below the first screen,
on desktop and phone, across 10,068 searches; zooms into the phone's 5G icon.
04 Networks: a phone moves between two 5G cells, and its app state is already waiting at the next edge
server; zooms into that edge server, which opens into scene 01 again.

Everything is drawn on a `<canvas>` by `assets/hero.js`. Each scene is one function (`scene1` to `scene4`)
that draws the scene at a given second, in a 440 x 330 design space, so any moment can be redrawn exactly.
Scene 01 is built from two consoles (`teamConsole` and `soloConsole`) placed as tiles in the wall of runs
(`RUNS`), with its own camera: `CAM` for the close-up, then the two pull-backs.
`PORTAL` lists the rectangle each zoom goes into, and `TOPICS` holds each area's name and the sentence
shown under the window. `assets/hero.css` styles the window, that text, and the buttons. Keep each scene to
what the lab has actually shown (scene 01's numbers come from the paper itself, Section 5.1). The agent faces
belong to scene 01 only. When you change `hero.js` or `hero.css`, raise the `?v=` number on their links in
`index.html` so browsers fetch the new file.

To look at one moment, add `?hero=TOPIC,SECONDS` to the page address, for example `index.html?hero=2,6`
(topic 2 at 6 seconds) or `?hero=2,10` (in the middle of the zoom into topic 3).

**Choosing a topic.** Under the window are the topic's name with an Auto switch beside it, and four buttons.
Clicking a topic zooms forward to it, holds it, replays it, and turns Auto off. Switching Auto off holds the
scene on screen; switching it back on carries the cycle on from there. Hovering the window pauses it, and it
stops drawing when it is off screen. Visitors who ask their system for reduced motion get a still of each
topic and no Auto switch. Without JavaScript the graphic is hidden.

## Safe Online

The charts on the results pages are plain JavaScript that draws them from the
numbers at the top of each file in `assets/safe-online/` (no chart library). Each
chart has a "View as table" fold, a tooltip on hover or focus, and works with the
keyboard. They follow the light and dark themes.

The 30-country audit page (`safe-online/audit.html`) is marked "In preparation".
It does not name a venue and it is not listed in Publications or News: add it
there only once it is accepted. Its map uses D3, topojson-client and a world outline,
which are saved in `assets/safe-online/vendor/` (see the note there for versions and
licences), so the page loads nothing from other sites except the fonts. If the map
fails to load it is replaced by a message, and the explorer's text, the list of
corridors and the table of values still work.

For a new person's photo, put a square image in `assets/people/` and use
`<img class="avatar large" src="assets/people/name.jpg" width="140" height="140" alt="">`.
Without a photo, use `<span class="avatar large">FN</span>` (their initials).

## Brand

The look is "Cursor": ink, bone, and one acid lime (`#d4ff3a`), with JetBrains Mono
for the name and headings and Inter for body text. The wordmark is `dais` followed
by a blinking lime cursor, a horizontal bar like a terminal underscore. The
blinking stops for visitors who prefer reduced motion.

The logo is the **hex seal**: a hexagonal crest with the lab's name running around
the edge (DISTRIBUTED AI SYSTEMS LAB clockwise from the left side, LUMS LAHORE
along the bottom), `dais` in bold pixel letters with an olive drop shadow on a lime core, and a team of agents on the corners (calm
ones in bone, one red intruder at the top), echoing the agent team in the home-page
animation. The lettering in `seal.svg` is outlined, so it looks the same everywhere
without needing the font.

In light mode lime is too close to the background to carry text or thin lines, so
the accent there is ink and lime is only used as a solid fill (the button text, the
labels, the cursor). In dark mode the accent is lime. Both are set in the variables
at the top of `assets/styles.css`.

**Change the logo** (one file; the header and the tab icon both read it):

```
cp assets/brand/mark-hex.svg assets/brand/mark.svg     # the compact hexagon
cp assets/brand/mark-cloud.svg assets/brand/mark.svg   # the cloud
cp assets/brand/mark-box.svg assets/brand/mark.svg     # the original box
cp assets/brand/seal.svg assets/brand/mark.svg         # back to the full seal
```

The footer uses `seal.svg` directly. The old teal and navy look of the site is
still in the git history, from before the "rebrand the site" commit.

## Publishing

The site is served by GitHub Pages from the root of the `main` branch (set in the
repository's **Settings → Pages**). Pushing to `main` updates
https://dais-lums.github.io/ within a minute or two. On GitHub's free plan Pages
only works for public repositories, so keep this repository public.
