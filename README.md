# LoftChart.com

A static reference archive of golf club specifications — loft, lie, length, offset,
bounce and swing weight — with a focus on discontinued and vintage models whose spec
sheets have disappeared from manufacturer websites.

Live at **https://loftchart.com** (GitHub Pages, served from `/docs`).

## How it works

Every club model is one YAML file under `data/<brand>/<model-slug>.yaml`.
`generate.py` reads those files plus `data/brands.yaml` and writes the complete
static site into `docs/`. There is no build step beyond running the script — no
Node, no framework, no CDN dependencies other than Google Fonts.

```
loftchart/
├── generate.py          # the whole site generator
├── make_assets.py       # rasterises favicon.svg -> ico/png + the OG card
├── SCHEMA.md            # the club-data schema, read this before adding models
├── data/
│   ├── brands.yaml      # brand metadata
│   └── <brand>/*.yaml   # one file per club model
├── static/              # copied verbatim into docs/
│   ├── css/style.css
│   ├── js/search.js
│   └── favicon.svg, favicon.ico, og-default.png, ...
└── docs/                # GENERATED — do not hand-edit
```

## Build

```bash
python3 -m venv .venv
.venv/bin/pip install pyyaml pillow cairosvg
.venv/bin/python generate.py          # writes docs/
.venv/bin/python make_assets.py       # only needed if favicon.svg changed
```

`docs/` is wiped and rebuilt on every run, so never edit anything in it by hand.

To preview locally:

```bash
python3 -m http.server 8231 -d docs
```

## Adding a model

1. Read `SCHEMA.md`.
2. Create `data/<brand-slug>/<model-slug>.yaml`. The `slug` field must match the
   filename, and `<brand-slug>` must exist in `data/brands.yaml`.
3. Run `generate.py`. It validates as it loads and prints warnings for missing
   sources, thin FAQs, slug mismatches and missing loft/lie/length values; it exits
   non-zero if a required field or the whole spec table is missing.

### Data rules

- **Never invent numbers.** Every model carries a `sources` list, and `confidence:
  medium|low` renders a visible note on the page telling readers the figures came
  from secondary sources.
- Omit an optional key (`offset`, `bounce`, `swing_weight`) rather than guessing —
  the table renders an em dash for missing values, and the column disappears
  entirely if no club in the set has it.
- Figures are the standard men's right-handed steel-shaft build unless the
  description says otherwise.

## What gets generated

| URL | Page |
| --- | --- |
| `/` | homepage with client-side search |
| `/brands/`, `/<brand>/` | brand index and per-brand model timeline by decade |
| `/<brand>/<model>/` | the spec chart — the page that matters |
| `/compare/<a>-vs-<b>/` | side-by-side comparison with differences highlighted |
| `/years/`, `/years/<year>/` | release-year hubs |
| `/category/`, `/category/<cat>/` | iron-category hubs with a 7-iron comparison table |
| `/wedge-lofts/`, `/wedge-lofts/<wedge>/` | wedge loft guides — one per wedge, tables computed from the archive |
| `/golf-club-distance-chart/`, `/golf-grip-size-chart/`, `/shaft-flex-chart/` | fitting charts with calculators (`static/js/fitting.js`) |
| `/about/`, `/privacy/`, `/404.html` | static pages |
| `/sitemap.xml`, `/robots.txt`, `/search-index.json`, `/site.webmanifest` | feeds |

Comparison pages are generated automatically wherever a model's `predecessor`,
`successor` or `related_models` resolves to another model on file of the same club
type. The "which should you choose?" copy is derived from the actual loft deltas,
not written by hand.

Wedge guide pages answer the "what degree is a sand wedge" queries. They carry no
data of their own: every loft figure in their brand, decade and summary tables is
computed at build time from the sets already on file, so they stay in step with the
archive as models are added. `WEDGE_TYPES` in `generate.py` holds the prose, loft
bands, bounce ranges and carry distances; the tables are derived.

Diagrams are inline SVG drawn at build time from the same spec rows as the tables:
a loft-by-club column chart and a loft angle sketch on every model page, and an
overlay of both sets' lofts on every comparison page. There is no script and no image
file; see the `diagrams` section of `generate.py`.

Structured data: `BreadcrumbList` everywhere, `Article` + `FAQPage` on model pages,
`ItemList` on hub pages, `WebSite` and `Organization` on the homepage. There is no
`SearchAction`: search runs client-side on the homepage and has no results URL.

## Notes

- Google Analytics 4 is live (`GA_ID` in `generate.py`). Set `GA_ID = ""` to drop the
  gtag snippet and switch the privacy page back to its no-analytics wording.
- `CNAME` and `.nojekyll` are written into `docs/` by the generator, so they survive
  the rebuild.
- Contact address is `info@loftchart.com` (`EMAIL` in `generate.py`). It is never emitted
  literally: HTML uses the entity-encoded `EMAIL_HTML`, and JSON-LD uses a `\u0040`
  escape. Cloudflare's email obfuscation otherwise rewrites every `mailto:` into a
  `/cdn-cgi/l/email-protection` URL that 404s for JS-less crawlers, which made Ahrefs
  flag every page as linking to a broken page. Keep it encoded.

## Disclaimer

LoftChart is an independent reference project, not affiliated with, endorsed by or
sponsored by any golf club manufacturer. Brand and model names are the trademarks of
their respective owners and are used for identification only.

## IndexNow (Bing)

Almost all of loftchart's search traffic comes from Bing and the engines that
use its index (DuckDuckGo, Yahoo). After a change is live, ping IndexNow so
Bing recrawls it within hours:

```bash
python3 indexnow.py /golf-club-distance-chart/      # specific paths
python3 indexnow.py --since 2026-12-10              # sitemap URLs changed since a date
python3 indexnow.py                                 # the whole sitemap
```

The key file is `static/<key>.txt` and is copied to the site root on every build.
