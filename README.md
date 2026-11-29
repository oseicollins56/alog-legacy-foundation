# ALOG Legacy Foundation website

One-page website for ALOG Legacy Foundation (Ghana). Plain HTML, CSS and JavaScript with no build step, ready for GitHub Pages.

## Files

```
src/pages/*.html      the content of each page (edit these)
tools/build.py        wraps every page in the shared header, footer and phone bar
*.html                the generated pages (don't edit directly; rebuild instead)
assets/css/style.css  all styles
assets/js/main.js     menu, hero slider, swipe rows, forms, share buttons
assets/img/           logo files, icons, share image and photos
sitemap.xml, robots.txt, 404.html   generated for search engines
```

## Editing pages

1. Edit the page you want in `src/pages/` (the header, footer and phone bar are in `tools/build.py`).
2. Run `python3 tools/build.py` from the repository root.
3. Commit both the `src/` change and the regenerated `.html` files.

When the foundation gets its own domain, change `BASE_URL` at the top of `tools/build.py` and rebuild, so links shared on WhatsApp and Facebook, the sitemap and search listings use the new address.

## Pages

Home, About, Programs (with Sponsor a child), Get involved (volunteer and sponsorship forms, events), News (list plus one page per story), Contact (with FAQ), Donate, Child safeguarding policy, Privacy policy, Donation terms, and a not-found page.

The mission, vision and values on the About page and the three policy pages are **drafts** for ALOG's board to review and approve (marked `DRAFT` in `src/pages/`).

## Publish on GitHub Pages

1. Create a new repository (for example `alog-legacy-foundation`) and upload everything in this folder, keeping the folder structure.
2. In the repository, open **Settings > Pages**, set **Source** to "Deploy from a branch", choose `main` and `/ (root)`, then save.
3. After a minute the site is live at `https://<your-username>.github.io/alog-legacy-foundation/`.

## Phone features

- Bottom bar on phones and tablets with Call, WhatsApp and Donate (hidden while typing in a form).
- Hero photos can be swiped with a finger and still change on their own.
- Causes, testimonials, events and news become swipeable rows with dots on small screens.
- Phones download smaller copies of the large photos (`*-800.jpg`).
- `manifest.webmanifest` lets visitors add the site to their home screen with the ALOG icon.

## How donations and messages work

There is no payment backend yet. The donation picker and every form (contact, volunteer, sponsorship) open WhatsApp to **055 847 2722** with a pre-filled message (amount, frequency, program, or the visitor's note). To change the number, edit `WHATSAPP_NUMBER` at the top of `assets/js/main.js` (international format, no `+`).

## Placeholders to replace before launch

Search `src/pages/` and `tools/build.py` for `PLACEHOLDER`, `TODO` and `DRAFT`:

- **Cause figures**: raised and goal amounts on the three cause cards (also update `--p`, the % label and `aria-valuenow`).
- **Testimonials**: quotes, names and roles.
- **Events**: dates, times and places.
- **News stories**: headlines, dates and text.
- **MoMo / bank details**: add on the donate page and in the home donate band once confirmed.
- **Founder story and what "ALOG" stands for** (About page).
- **Team and board** section (About page).
- **Safeguarding lead's name** (safeguarding policy).
- **Registration details** (footer, in `tools/build.py`).
- **Sponsorship cost** (Programs page).
- **Photos**: all photos are placeholders from Unsplash (see `CREDITS.md`). Replace with the foundation's own photos using the same file names to keep the layout.

Confirm 055 847 2722 is on WhatsApp.
