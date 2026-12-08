#!/usr/bin/env python3
"""Size check: run `python3 size-check.py` before putting changes online.

It fails (and says why) if a file grows past its budget, if a photo is too big,
or if a photo box asks for an .avif copy that doesn't exist. The budgets leave
some room above today's sizes (December 2026); raise one only on purpose.
Sizes for HTML, CSS and JS are gzipped, the way the host sends them.
"""
import glob
import gzip
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
KB = 1024

# file pattern -> budget in KB (gzipped for text files)
TEXT_BUDGETS = {
    "styles.css": 24,
    "script.js": 19,
    "work.js": 8,
    "a11y.js": 4,
    "boot.js": 1,
    "*.html": 10,
    "examples/*/index.html": 8,
    "examples/*/style.css": 8,
    "examples/*/site.js": 4,
    "examples/back-button.*": 3,
}
FILE_BUDGETS = {  # not compressed
    "fonts/space-grotesk-*.woff2": 30,
    "fonts/previews/*.woff2": 45,
    "images/*.*": 260,          # the portrait and other main-site pictures
    "images/logos/*.*": 70,
    "examples/*/images/*.avif": 900,  # the music-artist photos are grainy, so they stay big
}


def size(path, packed):
    data = open(path, "rb").read()
    return len(gzip.compress(data, 9)) if packed else len(data)


def main():
    os.chdir(ROOT)
    problems, rows = [], []
    for budgets, packed in ((TEXT_BUDGETS, True), (FILE_BUDGETS, False)):
        for pattern, limit in budgets.items():
            files = [f for f in glob.glob(pattern) if os.path.isfile(f)]
            if not files:
                problems.append(f"no files match {pattern}")
            for f in files:
                kb = size(f, packed) / KB
                rows.append((f, kb, limit))
                if kb > limit:
                    problems.append(f"{f} is {kb:.1f} KB, over its {limit} KB budget")

    # every photo box marked data-avif needs the .avif next to its .jpg
    for page in glob.glob("examples/*/index.html"):
        folder = os.path.dirname(page)
        for jpg in re.findall(r'data-img="([^"]+)" data-avif', open(page, encoding="utf-8").read()):
            avif = os.path.join(folder, re.sub(r"\.jpe?g$", ".avif", jpg))
            if not os.path.isfile(avif):
                problems.append(f"{page}: {jpg} is marked data-avif but {avif} is missing")

    width = max(len(f) for f, _, _ in rows)
    for f, kb, limit in sorted(rows, key=lambda r: -r[1] / r[2])[:15]:
        print(f"{f:<{width}}  {kb:7.1f} KB  of {limit} KB")
    print(f"... {len(rows)} files checked")
    if problems:
        print("\nOver budget:")
        for p in problems:
            print("  - " + p)
        return 1
    print("\nAll within budget.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
