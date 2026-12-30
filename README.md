# Distributed and AI Systems Lab @ LUMS

The lab website, live at https://dais-lums.github.io/. People, papers and news are kept in
three data files in `_data/`, and GitHub builds the pages from them with
[Jekyll](https://jekyllrb.com/) each time `main` changes. The rest is plain HTML and CSS with a
little script (the theme toggle, the home page's hero animation, and the Safe Online charts).

```
_data/people.yml        everyone in the lab, past and present
_data/publications.yml  every paper and ongoing project
_data/news.yml          announcements

index.html          home page
research.html       research areas, questions, and the papers shown under each
people.html         faculty and researchers (built from people.yml)
people/ID/          one page per current member (people/zaeem/index.html): a few settings; the rest comes from people.yml
alumni.html         past students and researchers, by batch (built from people.yml)
publications.html   papers by year, plus Under review and Preprints (built from publications.yml)
news.html           announcements (built from news.yml)
safe-online/        the Safe Online project: index.html (the hub), www-2024.html,
                    www-2026.html and audit.html (one interactive results page per study)

_layouts/default.html   the shell around every page
_layouts/person.html    the layout of a person's own page
_includes/              pieces the pages share: header.html (the menu), footer.html, head.html,
                        and one file each for a person's card, a photo, a paper, and a project

Gemfile             what to install to preview the site (GitHub does not use it)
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
assets/people/      photos of current members (square, about 320 px)
```

The site opens in light mode. The header button switches to dark mode, and the
browser remembers the visitor's choice.

## Preview

A small text change can be made without a preview, even on github.com. To see the site on your own
computer first, you need Ruby (macOS has it; if the install fails there, run `xcode-select --install`
and try again). Run this once, in the repository's folder:

```
BUNDLE_PATH=~/.dais-gems bundle install
```

Then, each time you want to preview:

```
BUNDLE_PATH=~/.dais-gems bundle exec jekyll serve
```

Open http://localhost:4000 and refresh after each change. Press Ctrl+C to stop. Opening the HTML
files straight from disk does not work, because the header, footer and lists are only added when
the site is built.

## Add people, papers and news

The guide at the top of each file in `_data/` explains every field. A few rules apply to all three:

- Keep the indentation as it is in the examples, with spaces and not tabs.
- Put quotes around a one-line value that contains a colon followed by a space, as in the paper titles.
- An `id` is a short name in lowercase letters, numbers and hyphens. Other files refer to it, so do
  not change it later. If an id is misspelled somewhere, there is no warning: the entry shows up
  empty or not at all, so look at the page after a change.
- The repository is public, so add only what may appear on the website.

### News

Add an item to `_data/news.yml`. The News page and the home page both sort by date, and the home page
shows the newest three. The site shows only the month and year; use `01` if you do not know the day.

```yaml
- date: 2027-02-14
  title: Paper accepted at a conference
  short: Our paper on an example was accepted at a conference.
  text: >-
    The full paragraph for the News page. <a href="https://example.com">Read the paper</a>.
```

`short` is the sentence on the home page. Without it, the home page shows the title.

### A paper

Add it to `_data/publications.yml`. Published papers are sorted by `date`, newest first, on the Publications
page and the home page, and the home page shows the newest three.

```yaml
- id: example-paper
  title: "Example Paper: What a New Entry Looks Like"
  year: 2027
  date: 2027-01
  authors:
    - {name: First Author, person: umar, equal: true}
    - {name: Second Author, equal: true}
    - {name: Zafar Ayyub Qazi, person: zafar}
  venue: Example Conference 2027
  links:
    - {label: arXiv, url: "https://example.com/paper"}
  summary: >-
    One or two sentences from the abstract.
```

- `year` is the heading the paper goes under, usually the year of the conference. `date` is the year and month it
  was accepted, or came out; it is only used for sorting.
- `person` is the author's id in `people.yml`, if they are in it. `equal` marks equal contribution.
- **Preprint:** write `status: preprint` instead of the year and date.
- **Under review:** write `status: under-review` instead of the year and date, and leave out the authors.
- **Ongoing project:** it needs only an id, a title, `status: ongoing` and a summary. It does not
  appear on the Publications page, only on the pages of the people who list it.
- **When a paper is accepted:** replace `status` with `year` and `date`, and add the authors, venue and
  links. Everything that refers to its id updates by itself.

To show the paper on someone's page, add its id to their `projects` in `people.yml`. To show it on the
Research page, add this line under an area in `research.html`:

```
{% include research-paper.html id="example-paper" %}
```

### A current member

1. Put a square photo, about 320 px, in `assets/people/`. Without one, leave out `photo` and the site shows
   their initials.
2. Add them to the current members in `_data/people.yml`:

   ```yaml
   - id: example
     name: Example Person
     status: current
     group: researchers
     role: Research Assistant
     photo: example-person.jpg
     bio: >-
       One or two sentences about them.
     links:
       - {label: Website, url: "https://example.com"}
     projects:
       - paper: example-paper
   ```

3. Copy a folder in `people/`, rename it to their id, and change `person`, `title` and `description` at the top
   of its `index.html`.

### An alumnus

Add a line to the alumni in `_data/people.yml`. The page groups people by batch and sorts them by name.

```yaml
- {id: example-alum, name: Example Alum, status: alumni, batch: 2026, now: PhD student at Example University}
```

`batch` is the year they graduated from LUMS, and `now` is where they went next, not their latest job. Leave
out `batch` for someone who was not a LUMS student; they go in the last group on the page.

**When a member leaves,** replace their entry with a line like the one above, keeping the same id so their
papers stay linked, and delete their folder in `people/`.

## Edit the rest

| To change            | Do this                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------- |
| Hero text            | In `index.html`, edit the `<h1>` and `<p class="lead">`                                 |
| Lab photo            | Replace `assets/lab-photo.jpg` (keep the name, or update the `<img>` in `index.html`)   |
| Research areas       | In `research.html`, edit a `<section>`; update its card in `index.html` and jump link   |
| Menu, address, email | Edit `_includes/header.html` or `_includes/footer.html` once; every page follows        |
| Page title           | Edit the settings between the `---` lines at the top of the page                        |
| Safe Online text     | Edit the page in `safe-online/`; the numbers in its charts are in `assets/safe-online/` |
| Colors and fonts     | Edit the variables at the top of `assets/styles.css` (light and dark have their own)    |
| Hero animation       | The four scenes are drawn by `assets/hero.js` (see "Hero animation")                    |
| The logo             | Copy a mark over `assets/brand/mark.svg` (see "Brand" below)                            |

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
repository's **Settings → Pages**). Pushing to `main` builds the site and updates
https://dais-lums.github.io/ within a minute or two. If the build fails, for example because of
a mistake in a data file, the last working version stays online and the repository's
**Actions** tab shows the error. On GitHub's free plan Pages only works for public
repositories, so keep this repository public.
