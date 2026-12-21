#!/usr/bin/env python3
"""Report and verify the translation coverage of the web UI message catalog.

Usage:

    python3 scripts/i18n-catalog.py            # the coverage report
    python3 scripts/i18n-catalog.py --check    # the report, and a non-zero exit
                                               # code when a key is missing a
                                               # translation

The English catalogs are the source of truth. Every catalog has a Greek overlay
next to it; the overlay only replaces the keys it provides, so a key without a
Greek value falls back to the English string instead of rendering a blank
label. The check reports the keys that still fall back to English and the keys
whose interpolation parameters or plural suffixes were lost.
"""

import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I18N = os.path.join(ROOT, "web/src/i18n")

PAIR = re.compile(r'^\s*"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"', re.M)
PLACEHOLDER = re.compile(r"\{\{(.*?)\}\}")
CJK = re.compile(r"[\u3400-\u9fff]")

MODULES = [
    ("messages.ts", "messages.gr.ts"),
    ("terms.ts", "terms.gr.ts"),
    ("annual-report-messages.ts", "annual-report-messages.gr.ts"),
    ("chat-ui-messages.ts", "chat-ui-messages.gr.ts"),
    ("error-messages.ts", "error-messages.gr.ts"),
    ("finding-messages.ts", "finding-messages.gr.ts"),
    ("inline-editor-messages.ts", "inline-editor-messages.gr.ts"),
    ("notify-messages.ts", "notify-messages.gr.ts"),
    ("overview-messages.ts", "overview-messages.gr.ts"),
    ("proxy-messages.ts", "proxy-messages.gr.ts"),
    ("schedule-messages.ts", "schedule-messages.gr.ts"),
    ("settings-messages.ts", "settings-messages.gr.ts"),
    ("settings-runtime-messages.ts", "settings-runtime-messages.gr.ts"),
    ("task-messages.ts", "task-messages.gr.ts"),
]

SCREEN_PARTS = ("a", "b")


def pairs(path):
    src = open(path, encoding="utf-8").read()
    return [(json.loads('"%s"' % k), json.loads('"%s"' % v)) for k, v in PAIR.findall(src)]


def problems_for(english, greek, label, seen):
    found = []
    if [k for k, _ in english] != [k for k, _ in greek]:
        found.append("%s does not mirror the keys of its English catalog" % label)
        return found
    for (key, en), (_, value) in zip(english, greek):
        if not value.strip():
            found.append("%s: %s has no Greek value" % (label, key))
            continue
        if CJK.search(value):
            found.append("%s: %s contains Chinese characters" % (label, key))
        if sorted(PLACEHOLDER.findall(en)) != sorted(PLACEHOLDER.findall(value)):
            found.append("%s: %s changed its interpolation parameters" % (label, key))
        if key in seen and seen[key] != value:
            found.append("%s: %s is also defined by %s with a different value" % (label, key, seen[key]))
        seen[key] = label
    return found


def main():
    check = "--check" in sys.argv
    problems = []
    seen = {}
    rows = []
    total = done = 0

    for english_name, greek_name in MODULES:
        english = pairs(os.path.join(I18N, english_name))
        greek_path = os.path.join(I18N, greek_name)
        if not os.path.exists(greek_path):
            problems.append("%s is missing" % greek_name)
            rows.append((greek_name, len(english), 0, "missing"))
            total += len(english)
            continue
        greek = pairs(greek_path)
        problems.extend(problems_for(english, greek, greek_name, seen))
        translated = sum(1 for _, value in greek if value.strip())
        rows.append((greek_name, len(greek), translated, ""))
        total += len(greek)
        done += translated

    catalog = json.load(open(os.path.join(I18N, "screen-catalog.json"), encoding="utf8"))
    for name in SCREEN_PARTS:
        path = os.path.join(I18N, "screen-catalog.gr.%s.ts" % name)
        if not os.path.exists(path):
            problems.append("screen-catalog.gr.%s.ts is missing" % name)
            continue
        values = pairs(path)
        translated = sum(1 for _, value in values if value.strip())
        rows.append(("screen-catalog.gr.%s.ts" % name, len(values), translated, ""))
        total += len(values)
        done += translated
        label = "screen-catalog.gr.%s.ts" % name
        for key, value in values:
            if key not in catalog:
                problems.append("%s: %s is not part of the English catalog" % (label, key))
                continue
            if not value.strip():
                problems.append("%s: %s has no Greek value" % (label, key))
                continue
            if CJK.search(value):
                problems.append("%s: %s contains Chinese characters" % (label, key))
            if sorted(PLACEHOLDER.findall(catalog[key])) != sorted(PLACEHOLDER.findall(value)):
                problems.append("%s: %s changed its interpolation parameters" % (label, key))
            if key in seen and seen[key] != label:
                problems.append("%s: %s is also defined by %s" % (label, key, seen[key]))
            seen[key] = label

    for key in catalog:
        if key not in seen:
            problems.append("screen-catalog: %s has no Greek value" % key)

    for name, keys, translated, note in rows:
        percent = (100.0 * translated / keys) if keys else 0
        print("%-42s %5d/%-5d %6.1f%% %s" % (name, translated, keys, percent, note))
    print("-" * 72)
    print("%-42s %5d/%-5d %6.1f%%" % ("TOTAL", done, total, (100.0 * done / total) if total else 0))
    print("%d value(s) still fall back to English." % (total - done))

    if problems:
        print("\n%d problem(s):" % len(problems))
        for problem in problems[:80]:
            print(" - %s" % problem)
        if len(problems) > 80:
            print(" ... and %d more" % (len(problems) - 80))
        return 1
    if check:
        print("\nOK: every English key has a Greek value.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
