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

## Domain

The site is served at **https://aloglagacyfoundation.com** (registered at GoDaddy). The `CNAME` file in this repository tells GitHub Pages to use it. GoDaddy DNS has four A records for `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a CNAME for `www` pointing to `oseicollins56.github.io`. Don't delete the `CNAME` file, or the domain stops working.

## Phone features

- Bottom bar on phones and tablets with Call, WhatsApp and Donate (hidden while typing in a form).
- Hero photos can be swiped with a finger and still change on their own.
- Causes, testimonials, events and news become swipeable rows with dots on small screens.
- Phones download smaller copies of the large photos (`*-800.jpg`).
- `manifest.webmanifest` lets visitors add the site to their home screen with the ALOG icon.

## Partners and sponsors

The partners section appears on the Home and About pages. To add, remove or reorder a partner, edit the `PARTNERS` list near the top of `tools/build.py`, put the logo in `assets/img/partners/`, and rebuild. A partner without a logo shows its name in a plain tile (currently Richstar Farms).

## Online donations with Paystack

Paystack is switched on (live public key set in `assets/js/main.js`, December 2026). One-time gifts on the donate page open Paystack's checkout for Mobile Money or card in cedis. Monthly gifts, and anyone who prefers, use the MoMo and bank details shown on the page.

How it was set up (for reference, or to change the key):

1. The foundation creates a Paystack account at paystack.com as a registered business (company limited by guarantee). Paystack asks for the Certificate of Incorporation, Form 3B and the TIN, and the settlement account (the Fidelity Bank account).
2. Once Paystack approves the account, copy the **live public key** (starts with `pk_live_`) from Settings > API Keys & Webhooks. Never use or share the secret key (`sk_...`); it must not go on the website.
3. Paste the public key into `PAYSTACK_PUBLIC_KEY` at the top of `assets/js/main.js`, commit and push.

Donations then appear in the Paystack dashboard with the program and donor name, Paystack emails the donor a receipt, and money settles to the foundation's bank account. Monthly gifts still use the MoMo/bank route until Paystack subscription plans are set up.

## How donations and messages work

Every form (contact, volunteer, sponsorship) opens WhatsApp to **055 847 2722** with a pre-filled message (amount, frequency, program, or the visitor's note). To change the number, edit `WHATSAPP_NUMBER` at the top of `assets/js/main.js` (international format, no `+`).

## Placeholders to replace before launch

Search `src/pages/` and `tools/build.py` for `PLACEHOLDER`, `TODO` and `DRAFT`:

- **Cause figures**: raised and goal amounts on the three cause cards (also update `--p`, the % label and `aria-valuenow`).
- **Testimonials**: quotes, names and roles.
- **Event time and venue**: the 26 December launch shows "To be announced" (edit `EVENT` in `tools/build.py`).
- **News stories**: headlines, dates and text.
- **Founder story and what "ALOG" stands for** (About page).
- **Team and board** section (About page).
- **Safeguarding lead's name** (safeguarding policy).
- **Registration details** (footer, in `tools/build.py`).
- **Sponsorship cost** (Programs page).
- **Richstar Farms logo** (partners section).
- **Photos**: all photos are placeholders from Unsplash (see `CREDITS.md`). Replace with the foundation's own photos using the same file names to keep the layout.

Confirm 055 847 2722 is on WhatsApp.
