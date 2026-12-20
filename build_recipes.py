#!/usr/bin/env python3
"""Regenerate recipes.html from the recipe-book data.

Usage:  python3 build_recipes.py [--check]

Reads ../recipe-book/recipes.json, copies any missing or stale dish photos
into Images/Recipes/ at web size, and writes recipes.html. The page's
behaviour lives in css/recipes_style.css and js/recipe*.js — this only
builds the markup, so editing those by hand is safe.

--check reports what would change without writing anything.
"""

import html
import json
import pathlib
import re
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
BOOK = HERE.parent / "recipe-book"
DATA = BOOK / "recipes.json"
IMG_OUT = HERE / "Images" / "Recipes"
PAGE = HERE / "recipes.html"

IMG_MAX_PX = 900      # longest edge; cards never show them larger
IMG_QUALITY = 68

# Sections appear in this order; any section not listed is appended as found.
SECTION_ORDER = [
    "Appetizers & Snacks", "Kaci Salads", "Soups & Stews", "Mains",
    "Pasta, Rice & Noodles", "Sides", "Finishing Touches", "Desserts",
]

TAGLINE = ("Dishes I keep coming back to &mdash; collected, tested, and "
           "written down so I stop losing them.")
CREDIT = ("Most of these started as recipes I found on Instagram. The "
          "original creator&rsquo;s handle or site is credited on every "
          "card; the steps are rewritten in my own words.")

NAV = [("paintings", "paintings.html", "Paintings"),
       ("photography", "photography.html", "Photography"),
       ("recipes", "recipes.html", "Recipes"),
       ("contact", "contact.html", "Contact")]

e = html.escape
T = "\t"


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def favicon():
    """Reuse the inline favicon the other pages carry."""
    m = re.search(r'href="(data:image/x-icon;base64,[^"]*)"',
                  (HERE / "index.html").read_text())
    return m.group(1) if m else ""


def sync_images(recipes, check=False):
    """Resize any dish photo that is missing or older than its source."""
    IMG_OUT.mkdir(parents=True, exist_ok=True)
    done, missing = [], []
    for r in recipes:
        rel = r.get("image")
        if not rel:
            continue
        src = BOOK / rel
        dst = IMG_OUT / pathlib.Path(rel).name
        if not src.exists():
            missing.append(rel)
            continue
        if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
            continue
        if check:
            done.append(dst.name)
            continue
        subprocess.run(
            ["sips", "-s", "format", "jpeg", "-s", "formatOptions",
             str(IMG_QUALITY), "-Z", str(IMG_MAX_PX), str(src),
             "--out", str(dst)],
            check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if not dst.exists():      # sips refuses some formats; copy as-is
            dst.write_bytes(src.read_bytes())
        done.append(dst.name)
    return done, missing


def card(r, d=5):
    """One recipe card. d is the indent depth of the outer div."""
    L = []
    a = L.append
    a(T * d + '<div class="card">')
    if r.get("image"):
        a(T * (d + 1) + '<img src="Images/Recipes/%s" alt="%s" style="object-position: %s">'
          % (e(pathlib.Path(r["image"]).name), e(r["title"]),
             e(r.get("focus", "50% 50%"))))
    a(T * (d + 1) + '<div class="card-body">')
    a(T * (d + 2) + "<h3>%s</h3>" % e(r["title"]))
    if r.get("meta"):
        a(T * (d + 2) + '<p class="meta">%s</p>' % e(r["meta"]))
    a(T * (d + 2) + "<details>")
    a(T * (d + 3) + "<summary>Recipe</summary>")
    # the grid lives on this wrapper: <details> puts its non-summary children
    # in an anonymous box that a grid on <details> itself cannot reach
    a(T * (d + 3) + '<div class="recipe-cols">')

    a(T * (d + 4) + '<div class="r-ingredients">')
    a(T * (d + 5) + "<h4>Ingredients</h4>")
    for g in r.get("ingredients", []):
        if g.get("group"):
            a(T * (d + 5) + '<p class="group-label">%s</p>' % e(g["group"]))
        a(T * (d + 5) + "<ul>")
        for it in g.get("items", []):
            a(T * (d + 6) + "<li>%s</li>" % e(it))
        a(T * (d + 5) + "</ul>")
    a(T * (d + 4) + "</div>")

    if r.get("steps"):
        a(T * (d + 4) + '<div class="r-steps">')
        a(T * (d + 5) + "<h4>Steps</h4>")
        a(T * (d + 5) + "<ol>")
        for st in r["steps"]:
            a(T * (d + 6) + "<li>%s</li>" % e(st))
        a(T * (d + 5) + "</ol>")
        a(T * (d + 4) + "</div>")

    a(T * (d + 3) + "</div>")
    a(T * (d + 2) + "</details>")
    a(T * (d + 1) + "</div>")
    a(T * d + "</div>")
    return L


def build(recipes):
    by_section = {}
    for r in recipes:
        by_section.setdefault(r.get("section", "Other"), []).append(r)
    sections = ([s for s in SECTION_ORDER if s in by_section] +
                [s for s in by_section if s not in SECTION_ORDER])

    L = []
    a = L.append
    a("<!DOCTYPE html>")
    a('<html lang="en">')
    a(T + "<!--contains the title of the page-->")
    a(T + "<head>")
    a(T * 2 + '<meta charset="utf-8"/>')
    a(T * 2 + '<meta name="viewport" content="width=device-width, initial-scale=1.0">')
    a(T * 2 + '<meta name="author" content="Kaci Kus" />')
    a(T * 2 + "<title>Kaci Kus | Recipes</title>")
    a(T * 2 + '<link rel="stylesheet" href="css/recipes_style.css" type="text/css"/>')
    a(T * 2 + '<link rel="stylesheet" href="css/mobile.css" type="text/css"/>')
    a(T * 2 + '<link href="%s" rel="icon" type="image/x-icon" />' % favicon())
    a(T + "</head>")
    a("")
    a(T + "<!--body elements go here-->")
    a(T + '<body class="recipes">')
    a(T * 2 + '<div class="container">')
    a(T * 3 + '<div id="header">')
    a(T * 4 + "<!--Title that will be centered on page and will link to home page-->")
    a(T * 4 + '<div class="RecipesTitle">')
    a(T * 5 + '<a id="name" href="index.html">KACI KUS</a>')
    a(T * 4 + "</div>")
    a(T * 4 + "<!--Create links that will be in the header of every page-->")
    a(T * 4 + '<div id="links">')
    for nid, href, label in NAV:
        a(T * 5 + '<a id="%s" href="%s">%s</a>' % (nid, href, label))
    a(T * 4 + "</div>")
    a(T * 3 + "</div>")
    a("")
    a(T * 3 + '<div class="body-main">')

    a(T * 4 + '<div class="intro">')
    a(T * 5 + "<h1>RECIPES</h1>")
    a(T * 5 + "<p>%s</p>" % TAGLINE)
    a(T * 5 + '<p class="credit-note">%s</p>' % CREDIT)
    a(T * 4 + "</div>")

    # sticky search
    a(T * 4 + '<div class="search-dock">')
    a(T * 5 + '<div class="recipe-search">')
    a(T * 6 + '<div class="search-row">')
    a(T * 7 + '<input type="text" id="recipe-search" autocomplete="off"')
    a(T * 8 + 'placeholder="Search by name, ingredient, or step…"')
    a(T * 8 + 'aria-label="Search recipes">')
    a(T * 7 + '<button type="button" class="search-clear" aria-label="Clear search" hidden>×</button>')
    a(T * 6 + "</div>")
    a(T * 6 + '<p class="search-count" aria-live="polite"></p>')
    a(T * 5 + "</div>")
    a(T * 4 + "</div>")

    # pinning controls, shown once something is pinned
    a(T * 4 + '<div class="pin-bar" hidden>')
    a(T * 5 + '<button type="button" id="pin-jump">Jump to pinned (0)</button>')
    a(T * 5 + '<button type="button" id="tray-toggle" aria-expanded="false">Shopping list</button>')
    a(T * 5 + '<button type="button" id="pin-clear">Clear pins</button>')
    a(T * 4 + "</div>")

    a(T * 4 + '<div class="section-nav">')
    for s in sections:
        a(T * 5 + '<a href="#%s">%s</a>' % (slug(s), e(s)))
    a(T * 4 + "</div>")

    a(T * 4 + '<h2 class="section-title" id="pinned-heading" hidden>Pinned</h2>')
    a(T * 4 + '<div class="grid" id="pinned-grid" hidden></div>')

    for s in sections:
        a(T * 4 + '<h2 class="section-title" id="%s">%s</h2>' % (slug(s), e(s)))
        a(T * 4 + '<div class="grid">')
        for r in by_section[s]:
            L.extend(card(r))
        a(T * 4 + "</div>")

    a(T * 3 + "</div>")
    a("")
    a(T * 3 + "<!--footer-->")
    a(T * 3 + '<div id="footer">')
    a(T * 4 + "<p>&copy; Copyright 2026</p>")
    a(T * 3 + "</div>")
    a("")
    a(T * 2 + "</div>")

    # the shopping list is fixed, so it sits outside the scrolling container
    a(T * 2 + '<aside class="pin-tray" hidden aria-label="Shopping list">')
    a(T * 3 + '<div class="pin-tray-head">')
    a(T * 4 + "<h3>Shopping list</h3>")
    a(T * 4 + '<button type="button" class="tray-close" aria-label="Close shopping list">×</button>')
    a(T * 3 + "</div>")
    a(T * 3 + '<p class="pin-tray-meta"></p>')
    a(T * 3 + '<p class="tray-hint">Check off anything you already have — checked items are left out when you copy the list.</p>')
    a(T * 3 + '<div class="pin-tray-body"></div>')
    a(T * 3 + '<button type="button" class="tray-copy">Copy list</button>')
    a(T * 2 + "</aside>")
    a("")
    for js in ("recipesearch", "recipepins", "recipepanel"):
        a(T * 2 + '<script src="js/%s.js"></script>' % js)
    a(T + "</body>")
    a("</html>")
    return "\n".join(L) + "\n"


def main():
    check = "--check" in sys.argv
    if not DATA.exists():
        sys.exit("recipes.json not found at %s" % DATA)

    recipes = json.load(open(DATA, encoding="utf-8"))
    imgs, missing = sync_images(recipes, check)
    page = build(recipes)
    old = PAGE.read_text(encoding="utf-8") if PAGE.exists() else ""

    for name in missing:
        print("WARNING: image missing from recipe-book: %s" % name)

    if check:
        print("%d recipes, %d sections" %
              (len(recipes), len({r.get("section") for r in recipes})))
        print("images needing a resize: %d%s" %
              (len(imgs), (" (" + ", ".join(imgs) + ")") if imgs else ""))
        print("recipes.html would %s" % ("change" if page != old else "be unchanged"))
        return

    if imgs:
        print("resized %d image(s): %s" % (len(imgs), ", ".join(imgs)))
    if page == old:
        print("recipes.html already up to date (%d recipes)" % len(recipes))
    else:
        PAGE.write_text(page, encoding="utf-8")
        print("wrote recipes.html — %d recipes across %d sections"
              % (len(recipes), len({r.get("section") for r in recipes})))


if __name__ == "__main__":
    main()
