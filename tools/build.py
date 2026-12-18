#!/usr/bin/env python3
"""Build the ALOG Legacy Foundation site.

Each page body lives in src/pages/<name>.html and starts with a meta line:

    <!--meta {"title": "About us", "description": "...", "nav": "about"} -->

This script wraps every body in the shared head, header, footer and phone
action bar, then writes <name>.html to the site root, plus sitemap.xml.

Run from the repository root:  python3 tools/build.py
Then commit the generated .html files together with the src/ change.
"""
import html
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "pages"

# Change this when the foundation moves to its own domain (keep the trailing /)
BASE_URL = "https://aloglegacyfoundation.com/"

SITE = "ALOG Legacy Foundation"
PHONE_TEL = "+233558472722"
PHONE = "055 847 2722"
WA = "https://wa.me/233558472722"
EMAIL = "aloglegacyfoundation@gmail.com"
FB = "https://www.facebook.com/aloglegacyfoundation"
IG = "https://www.instagram.com/aloglegacyfoundation"
TT = "https://www.tiktok.com/@aloglegacyfoundation"

NAV = [
    ("about", "about.html", "About"),
    ("programs", "programs.html", "Programs"),
    ("partners", "partners.html", "Partners"),
    ("involved", "get-involved.html", "Get involved"),
    ("news", "news.html", "News"),
    ("contact", "contact.html", "Contact"),
]

ICON = {
    "pin": '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    "phone": '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/></svg>',
    "wa": '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.2-.2-.4-.3Z"/></svg>',
    "heart": '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2 0 3.5 1.1 4.4 2.6.9-1.5 2.4-2.6 4.4-2.6 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21Z"/></svg>',
    "fb": '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8.5c0-.3.2-.5.5-.5Z"/></svg>',
    "ig": '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3"/></svg>',
    "tt": '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M16.5 3c.4 2.3 1.9 3.9 4.2 4.1v3.4a8 8 0 0 1-4.1-1.3v6.3a6 6 0 1 1-6-6h.6v3.5a2.6 2.6 0 1 0 2 2.5V3h3.3Z"/></svg>',
}


# Partners and sponsors, in the order ALOG listed them.
# (name, logo file in assets/img/partners/ or None, tile background matching the logo)
PARTNERS = [
    ("ALOG Construction & Real Estate", "alog-construction.jpg", "#ffffff"),
    ("Liz-Martins Law Consult", "liz-martins-law-consult.jpg", "#ffffff"),
    ("Spektar Luxury Works", "spektar-luxury-works.jpg", "#ede9dd"),
    ("GED Logistics", "ged-logistics.jpg", "#fefefe"),
    ("Softlife Automobile", "softlife-automobile.jpg", "#000000"),
    ("HighStar Autos", "highstar-autos.jpg", "#000000"),
    ("Richstar Farms", None, None),  # TODO: add logo when received
    ("The Scent Man", "the-scent-man.jpg", "#ffffff"),
    ("iShopflexx Electronics", "ishopflexx.jpg", "#fefefe"),
    ("Royal Aura Essence", "royal-aura-essence.jpg", "#000000"),
    ("FM Events & Catering Services", "fm-events-catering.jpg", "#ffffff"),
    ("Nakjay Global", "nakjay-global.jpg", "#ffffff"),
    ("AGI Lumen Limited", "agi-lumen.jpg", "#ffffff"),
    ("Divine Automotive", "divine-automotive.jpg", "#000000"),
]


def partners_section(on_page=False):
    tiles = []
    for name, logo, bg in PARTNERS:
        label = html.escape(name)
        if logo:
            art = (f'<span class="partner__logo" style="background:{bg}">'
                   f'<img src="assets/img/partners/{logo}" alt="{label} logo" loading="lazy" decoding="async"></span>')
        else:
            art = f'<span class="partner__logo partner__logo--text" aria-hidden="true">{label}</span>'
        tiles.append(f'          <li class="partner">{art}<span class="partner__name">{label}</span></li>')
    items = "\n".join(tiles)
    return f"""
    <!-- Partners and sponsors (edit the list in tools/build.py) -->
    <section class="section partners" aria-labelledby="partners-title">
      <div class="container">
        <header class="section-head section-head--center">
          <p class="kicker">{"With thanks to" if on_page else "Partners and sponsors"}</p>
          <h2 id="partners-title">The businesses standing with us</h2>
          <p class="section-head__lead">These partners and sponsors help us bring care, education and opportunity to children across Ghana. Thank you.</p>
        </header>
        <ul class="partner-grid">
{items}
        </ul>
        {"" if on_page else '<p class="section-more"><a class="btn btn--navy" href="partners.html">Partners and sponsors</a></p>'}
      </div>
    </section>
"""


# Upcoming event shown on Home and Get involved. Update here, then rebuild.
EVENT = {
    "iso": "2026-12-26",
    "day": "26", "month": "Dec",
    "date_long": "Saturday, 26 December 2026",
    "title": "Kids Party and Launch of ALOG Legacy Foundation",
    "time": "10:00 am to 4:00 pm",
    "venue": "GE-312-2348, Vanilla St 3, Haatso-Atomic",
    "image": "gallery-P.jpg",
}


def event_section(tint=False):
    e = EVENT
    rsvp = "https://wa.me/233558472722?text=" + "Hello%20ALOG%20Legacy%20Foundation%2C%20I%27d%20like%20to%20attend%20the%20Kids%20Party%20and%20Launch%20on%2026%20December."
    return f"""
    <!-- Upcoming event (edit EVENT in tools/build.py) -->
    <section class="section events{' section--tint' if tint else ''}" id="events" aria-labelledby="events-title">
      <div class="container">
        <header class="section-head section-head--center">
          <p class="kicker">Upcoming event</p>
          <h2 id="events-title">Join us for our launch</h2>
        </header>
        <article class="feature-event">
          <div class="feature-event__media">
            <img src="assets/img/{e['image']}" alt="A crowd of smiling children" width="700" height="467" loading="lazy" decoding="async">
            <time class="event__date" datetime="{e['iso']}"><b>{e['day']}</b>{e['month']}</time>
          </div>
          <div class="feature-event__body">
            <p class="feature-event__when" data-countdown="{e['iso']}">{e['date_long']}</p>
            <h3>{e['title']}</h3>
            <p>We're officially launching ALOG Legacy Foundation with a party for the children and families we serve. Come and celebrate with us, meet the team and see how you can be part of the work.</p>
            <dl class="feature-event__facts">
              <div><dt>Date</dt><dd>{e['date_long']}</dd></div>
              <div><dt>Time</dt><dd>{e['time']}</dd></div>
              <div><dt>Venue</dt><dd>{e['venue']}</dd></div>
            </dl>
            <div class="feature-event__actions">
              <a class="btn btn--gold" href="{rsvp}" target="_blank" rel="noopener">I'll be there: tell us on WhatsApp</a>
              <a class="btn btn--outline" href="donate.html">Support the party</a>
            </div>
            <p class="feature-event__more">Want to help on the day? <a class="text-link" href="get-involved.html#volunteer-form">Volunteer with us</a></p>
          </div>
        </article>
      </div>
    </section>
"""


def socials(cls):
    items = [(FB, "Facebook", "fb"), (IG, "Instagram", "ig"), (TT, "TikTok", "tt")]
    lis = "".join(
        f'<li><a href="{u}" target="_blank" rel="noopener" aria-label="{n}">{ICON[i]}</a></li>'
        for u, n, i in items
    )
    return f'<ul class="{cls}" aria-label="{SITE} on social media">{lis}</ul>'


def head(meta, name):
    title = meta["title"]
    full_title = title if name == "index" else f"{title} | {SITE}"
    desc = html.escape(meta["description"], quote=True)
    url = BASE_URL if name == "index" else BASE_URL + name + ".html"
    og_title = html.escape(meta.get("og_title", full_title), quote=True)
    noindex = '\n  <meta name="robots" content="noindex">' if meta.get("noindex") else ""
    extra = meta.get("_extra_head", "")
    base = f'\n  <base href="{BASE_URL}">' if meta.get("base") else ""
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <script>if(location.protocol==="http:"&&/(^|[.])aloglegacyfoundation[.]com$/.test(location.hostname))location.replace("https://aloglegacyfoundation.com"+location.pathname+location.search+location.hash);</script>
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">{base}
  <title>{html.escape(full_title)}</title>
  <meta name="description" content="{desc}">{noindex}
  <link rel="canonical" href="{url}">
  <meta name="theme-color" content="#10264a">
  <meta property="og:type" content="{meta.get('og_type', 'website')}">
  <meta property="og:site_name" content="{SITE}">
  <meta property="og:title" content="{og_title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{BASE_URL}assets/img/share.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="ALOG Legacy Foundation logo beside smiling children">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="assets/img/favicon.png">
  <link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
  <link rel="manifest" href="manifest.webmanifest">
  <meta name="apple-mobile-web-app-title" content="ALOG">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="format-detection" content="telephone=yes">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Jost:wght@500;600;700&family=Nunito+Sans:wght@400;600;700;800&family=Dancing+Script:wght@600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">{extra}
</head>
"""


def header(active):
    current = ' aria-current="page" class="is-active"'
    links = "\n".join(
        f'          <li><a href="{href}"{current if key == active else ""}>{label}</a></li>'
        for key, href, label in NAV
    )
    return f"""<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <!-- Top bar -->
  <div class="topbar">
    <div class="container topbar__inner">
      <p class="topbar__item">
        {ICON['pin']}
        Atomic - Kwabenya, Accra
      </p>
      <div class="topbar__right"><a class="topbar__item topbar__item--wide" href="mailto:{EMAIL}">{EMAIL}</a>{socials('socials socials--top')}</div>
    </div>
  </div>

  <!-- Header -->
  <header class="site-header" id="top">
    <div class="container site-header__inner">
      <a class="brand" href="index.html" aria-label="{SITE}, home">
        <img src="assets/img/logo-emblem.png" alt="" width="52" height="46">
        <span class="brand__text">
          <span class="brand__name">ALOG</span>
          <span class="brand__sub">Legacy Foundation</span>
        </span>
      </a>

      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
        <span class="nav-toggle__bar"></span>
        <span class="visually-hidden">Menu</span>
      </button>

      <nav class="site-nav" id="site-nav" aria-label="Main">
        <ul>
{links}
        </ul>
        <a class="btn btn--gold btn--sm" href="donate.html"{' aria-current="page"' if active == 'donate' else ''}>Donate now</a>
        <p class="site-nav__contact"><a href="tel:{PHONE_TEL}">{PHONE}</a><a href="mailto:{EMAIL}">{EMAIL}</a></p>
      </nav>
    </div>
  </header>

  <main id="main">
"""


def footer():
    year = date.today().year
    return f"""  </main>

  <!-- Footer -->
  <footer class="site-footer">
    <div class="container site-footer__top">
      <a class="footer-brand" href="index.html" aria-label="{SITE}, home">
        <span class="footer-brand__mark"><img src="assets/img/logo-emblem.png" alt="" width="26" height="23" loading="lazy" decoding="async"></span>
        <span class="brand__text"><span class="brand__name">ALOG</span><span class="brand__sub">Legacy Foundation</span></span>
      </a>
      <p class="site-footer__script">Giving children a brighter tomorrow</p>
    </div>
    <div class="container site-footer__inner">
      <div>
        <h2>About us</h2>
        <p class="site-footer__about">Care, education and opportunity for people in need across Ghana, starting with the children.</p>
        {socials('socials')}
      </div>
      <nav aria-label="Footer">
        <h2>Explore</h2>
        <ul>
          <li><a href="about.html">About us</a></li>
          <li><a href="programs.html">Programs</a></li>
          <li><a href="partners.html">Partners and sponsors</a></li>
          <li><a href="get-involved.html">Get involved</a></li>
          <li><a href="news.html">News</a></li>
          <li><a href="donate.html">Donate</a></li>
          <li><a href="contact.html">Contact</a></li>
        </ul>
      </nav>
      <div>
        <h2>Contact</h2>
        <ul>
          <li><a href="tel:{PHONE_TEL}">{PHONE}</a></li>
          <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
          <li><address>GE-312-2348, Vanilla St 3<br>P. O. Box AE 73<br>Atomic - Kwabenya</address></li>
        </ul>
      </div>
      <nav aria-label="Policies">
        <h2>Our policies</h2>
        <ul>
          <li><a href="safeguarding.html">Child safeguarding</a></li>
          <li><a href="privacy.html">Privacy policy</a></li>
          <li><a href="donation-terms.html">Donation terms</a></li>
        </ul>
      </nav>
    </div>
    <div class="container site-footer__base">
      <!-- TODO: add registration details once confirmed, e.g. "Registered NGO no. ..." -->
      <p>&copy; <span id="year">{year}</span> {SITE}. All rights reserved.</p>
      <a href="#top">Back to top</a>
    </div>
  </footer>

  <!-- Phone quick actions -->
  <nav class="action-bar" aria-label="Quick actions">
    <a class="action-bar__item" href="tel:{PHONE_TEL}">
      {ICON['phone']}
      Call
    </a>
    <a class="action-bar__item" href="{WA}" target="_blank" rel="noopener">
      {ICON['wa']}
      WhatsApp
    </a>
    <a class="action-bar__item action-bar__item--donate" href="donate.html">
      {ICON['heart']}
      Donate
    </a>
  </nav>

  <script src="assets/js/main.js" defer></script>
</body>
</html>
"""


def page_hero(meta):
    """Navy title band used on every page except home."""
    if not meta.get("hero_title"):
        return ""
    crumbs = meta.get("crumbs", [])
    trail = '<li><a href="index.html">Home</a></li>' + "".join(
        f'<li><a href="{href}">{label}</a></li>' for label, href in crumbs
    ) + f'<li aria-current="page">{meta["title"]}</li>'
    lead = f'\n        <p class="page-hero__lead">{meta["hero_lead"]}</p>' if meta.get("hero_lead") else ""
    return f"""
    <section class="page-hero">
      <div class="container">
        <nav aria-label="Breadcrumb"><ol class="crumbs">{trail}</ol></nav>
        <h1>{meta['hero_title']}</h1>{lead}
      </div>
    </section>
"""


def main():
    pages = sorted(SRC.glob("*.html"))
    urls = []
    for path in pages:
        text = path.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--meta\s+(\{.*?\})\s*-->\s*", text, re.S)
        if not m:
            raise SystemExit(f"{path.name}: missing <!--meta {{...}} --> line")
        meta = json.loads(m.group(1))
        body = text[m.end():]
        body = body.replace("<!--event-tint-->", event_section(tint=True)).replace("<!--event-->", event_section())
        body = body.replace("<!--partners-page-->", partners_section(on_page=True)).replace("<!--partners-->", partners_section())
        name = path.stem
        jsonld = meta.get("jsonld")
        if jsonld:
            meta["_extra_head"] = (
                '\n  <script type="application/ld+json">\n'
                + json.dumps(jsonld, indent=2, ensure_ascii=False).replace("{BASE_URL}", BASE_URL)
                + "\n  </script>"
            )
        out = head(meta, name) + header(meta.get("nav", "")) + page_hero(meta) + body.rstrip() + "\n" + footer()
        (ROOT / f"{name}.html").write_text(out, encoding="utf-8")
        if not meta.get("noindex"):
            urls.append((BASE_URL if name == "index" else BASE_URL + name + ".html", meta.get("priority", "0.7")))
        print("built", f"{name}.html")

    today = date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url, pr in sorted(urls, key=lambda u: -float(u[1])):
        sm.append(f"  <url><loc>{url}</loc><lastmod>{today}</lastmod><priority>{pr}</priority></url>")
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {BASE_URL}sitemap.xml\n", encoding="utf-8")
    print("built sitemap.xml and robots.txt")


if __name__ == "__main__":
    main()
