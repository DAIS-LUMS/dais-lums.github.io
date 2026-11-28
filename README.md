# Distributed and AI Systems Lab @ LUMS

The lab website. It is plain HTML and CSS with one small script: no build step
and nothing to install.

```
index.html          home page
research.html       research areas and projects
people.html         faculty and researchers, with a short description each
people/NAME/        one page per person, with their projects (people/zaeem/index.html)
publications.html   papers by year
news.html           announcements
assets/styles.css   colors, fonts, and layout
assets/theme.js     light and dark mode toggle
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
| A person's work  | In `people/NAME/index.html`, add an `<li>` to the `<ul class="papers">` project list     |
| Publications     | In `publications.html`, add an `<li>` under the year, or copy a `<div class="year">`    |
| News             | In `news.html`, add an `<li>` at the top of the list                                    |
| Colors and fonts | Edit the variables at the top of `assets/styles.css` (light and dark have their own)    |
| The logo         | Copy a mark over `assets/brand/mark.svg` (see "Brand" below)                            |

The home page shows the latest news and papers. Update those short lists in
`index.html` when you add new items.

The header and footer are repeated in every HTML file: the five pages and each
`people/NAME/index.html`. When you change a menu link, the address, or the email,
change it in every file. The person pages sit two folders down, so their links
to the site start with `../../`.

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
ones in bone, one red intruder at the top), echoing the guardrail in the home-page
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

## Before going live

- [ ] Replace the placeholder people, projects, publications, and news
- [ ] Check the hero text and research descriptions (they are drafts)
- [x] Contact email is Dr. Qazi's LUMS address (in the footer of every page)
- [x] No placeholder `href="#"` links are left

## Publish with GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select `main` and `/ (root)`, then save.

The site will appear at `https://dais-lums.github.io/`.

On GitHub's free plan, Pages only works for public repositories. Make this
repository public first, or upgrade the organization's plan.
