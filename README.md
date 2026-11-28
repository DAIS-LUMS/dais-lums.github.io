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
assets/brand/mark.svg      the logo mark used in the header and as the browser tab icon
assets/brand/mark-cloud.svg   the lime cloud mark (the current one)
assets/brand/mark-box.svg     the original lime-box mark, kept so you can switch back
assets/lab-photo.jpg  group photo, shown as the banner on the home page
assets/people/      portraits for people.html (square, about 320 px)
```

The site opens in light mode. The header button switches to dark mode, and the
browser remembers the visitor's choice.

## Preview

Open `index.html` in a browser, then refresh after each change. The menu links
between the pages.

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
by a blinking lime bar: the bar is both the letter l and a terminal cursor. The
blinking stops for visitors who prefer reduced motion.

In light mode lime is too close to the background to carry text or thin lines, so
the accent there is ink and lime is only used as a solid fill (the button text, the
labels, the cursor). In dark mode the accent is lime. Both are set in the variables
at the top of `assets/styles.css`.

**Switch the logo back to the original lime box** (one file; the header and the tab
icon both read it):

```
cp assets/brand/mark-box.svg assets/brand/mark.svg
```

and to go back to the cloud: `cp assets/brand/mark-cloud.svg assets/brand/mark.svg`.

**Go back to the old teal and navy look entirely:** the whole site as it was before
this rebrand is saved in `~/LUMS/LabWebsite-before-L-rebrand.tar.gz`. Unpack it
somewhere else and copy the files you want back.

## Before going live

- [ ] Replace the placeholder people, projects, publications, and news
- [ ] Check the hero text and research descriptions (they are drafts)
- [ ] Replace `contact@example.com` in every HTML file (use search: `grep -rl contact@example.com .`)
- [ ] Replace or remove the `href="#"` links

## Publish with GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select `main` and `/ (root)`, then save.

The site will appear at `https://daisl-lums.github.io/LabWebsite/`.

On GitHub's free plan, Pages only works for public repositories. Make this
repository public first, or upgrade the organization's plan.
