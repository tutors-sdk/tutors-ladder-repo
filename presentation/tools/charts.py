"""Draw the deck's charts from data.json into ../img.

    python3 charts.py
"""
import json
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
DATA = json.loads((HERE / "data.json").read_text())
IMG = HERE.parent / "img"

INK, MUTED, GRID, SURFACE, CONTEXT = "#202020", "#636363", "#DCDCDC", "#FFFFFF", "#B4B4B4"
TEAL, GOLD, INDIGO, CRIMSON = "#00989B", "#CB9D00", "#6366F1", "#D00034"
FONT = "Inter, 'Segoe UI', system-ui, sans-serif"
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def text(x, y, words, size=18, fill=INK, anchor="start", weight=400):
    words = str(words).replace("&", "&amp;")
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{words}</text>'


def line(x1, y1, x2, y2, stroke=GRID, width=1, dash=""):
    extra = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{width}"{extra}/>'


def rect(x, y, w, h, fill, r=0):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{fill}"/>'


def column(x, base, w, h, fill, r=4):
    """A bar with a rounded top and a square foot."""
    if h <= 0:
        return ""
    r = min(r, h, w / 2)
    return (f'<path fill="{fill}" d="M{x:.1f} {base:.1f}V{base - h + r:.1f}q0 {-r} {r} {-r}h{w - 2 * r:.1f}q{r} 0 {r} {r}V{base:.1f}z"/>')


def save(name, w, h, parts, label):
    body = "\n".join(p for p in parts if p)
    (IMG / f"{name}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="{FONT}" role="img" aria-label="{label}">\n{body}\n</svg>\n')


def axis(parts, ticks, y, x0, x1):
    for tick in ticks:
        parts += [line(x0, y(tick), x1, y(tick)), text(x0 - 10, y(tick) + 5, f"{tick:,}", 15, MUTED, "end")]


def legend(parts, items, x, y):
    for name, fill in items:
        parts += [rect(x, y - 12, 14, 14, fill, 3), text(x + 21, y, name, 16, MUTED)]
        x += 21 + len(name) * 8.2 + 30


def package_releases():
    npm, jsr = DATA["npm"]["by_year"], DATA["jsr"]["by_year"]
    parts, base, top, x0, x1 = [], 330, 55, 60, 1120
    y = lambda v: base - v * (base - top) / 200
    axis(parts, [0, 100, 200], y, x0, x1)
    legend(parts, [("npm", TEAL), ("JSR", INDIGO)], x0, 24)
    band = (x1 - x0) / len(npm)
    for i, (year, count) in enumerate(npm.items()):
        mid, more = x0 + band * (i + 0.5), jsr.get(year, 0)
        parts.append(column(mid - 20, base, 40, base - y(count) - (2 if more else 0), TEAL, 0 if more else 4))
        if more:
            parts.append(column(mid - 20, y(count), 40, base - y(more), INDIGO))
            parts.append(text(mid, y(count + more / 2) + 6, more, 16, "#FFFFFF", "middle", 600))
        parts += [text(mid, y(count + more) - 8, count + more, 17, INK, "middle", 600), text(mid, base + 24, year, 16, MUTED, "middle")]
    eras = [("tutors", 0, 1), ("tutors-ts", 1, 4), ("tutors-json and tutors-html", 3, 7), ("tutors-publish", 7, 10), ("tutors", 10, 11)]
    for i, (name, a, b) in enumerate(eras):
        row = base + 48 + (24 if i == 2 else 0)
        left, right = x0 + band * a + 6, x0 + band * b - 6
        parts += [line(left, row, right, row, GOLD, 3), text((left + right) / 2, row + 18, name, 15, INK, "middle")]
    save("package-releases", 1140, 430, parts, "Package releases per year on npm and JSR, 2016 to 2026, with the package that led each period")


def people():
    rows = DATA["commits"]["by_year_and_person"]
    named = [("Eamonn", "Eamonn de Leastar", TEAL), ("Jordan", "Jordan Harrison", GOLD), ("Leigh", "Leigh Griffin", INDIGO), ("Claude (AI)", "Claude", CRIMSON)]
    parts, base, top, x0, x1 = [], 350, 55, 70, 1120
    y = lambda v: base - v * (base - top) / 1700
    axis(parts, [0, 500, 1000, 1500], y, x0, x1)
    legend(parts, [(short, fill) for short, _, fill in named] + [("Everyone else", CONTEXT)], x0, 24)
    band = (x1 - x0) / len(rows)
    for i, (year, who) in enumerate(rows.items()):
        mid, level = x0 + band * (i + 0.5), 0
        segments = [(who.get(full, 0), fill) for _, full, fill in named]
        segments.append((sum(who.values()) - sum(v for v, _ in segments), CONTEXT))
        segments = [s for s in segments if s[0]]
        for j, (value, fill) in enumerate(segments):
            height = max(value * (base - top) / 1700 - 2, 1)
            foot = y(level) - (2 if j else 0)
            parts.append(column(mid - 42, foot, 84, height, fill, 4 if j == len(segments) - 1 else 0))
            if height > 26:
                parts.append(text(mid, foot - height / 2 + 6, value, 16, INK if fill in (GOLD, CONTEXT) else "#FFFFFF", "middle", 600))
            level += value
        parts += [text(mid, y(level) - 10, f"{level:,}", 18, INK, "middle", 600), text(mid, base + 26, year, 17, MUTED, "middle")]
    save("people-by-year", 1140, 385, parts, "Commits per year by person, 2022 to 2026")


def activity():
    keys = [f"{y}-{m:02d}" for y in range(2022, 2027) for m in range(1, 13)][5:]
    parts, x0, x1 = [], 70, 1120
    band = (x1 - x0) / len(keys)
    panels = [("Commits per month", DATA["commits"]["by_month"], 60, 210, 700, [0, 350, 700], TEAL, "2026-09"),
              ("Merged pull requests per month", DATA["pulls"]["merged_by_month"], 275, 400, 210, [0, 100, 200], INDIGO, "2026-10")]
    for title, series, top, base, limit, ticks, fill, peak in panels:
        y = lambda v: base - v * (base - top) / limit
        parts.append(text(x0, top - 24, title, 18, INK, weight=600))
        axis(parts, ticks, y, x0, x1)
        for i, key in enumerate(keys):
            value = series.get(key, 0)
            parts.append(column(x0 + band * i + 2, base, band - 4, base - y(value), fill, 3))
            if key == peak:
                parts.append(text(x0 + band * (i + 0.5), y(value) - 8, f"{value} in {MONTHS[int(key[5:]) - 1]}", 16, INK, "middle", 600))
    for i, key in enumerate(keys):
        if key.endswith("-01"):
            parts.append(text(x0 + band * i, 424, key[:4], 16, MUTED))
    start = x0 + band * keys.index("2026-07")
    parts += [line(start, 24, start, 400, MUTED, 1.5, "6 4"), text(start - 8, 34, "One repository, 27 July 2026", 15, MUTED, "end")]
    save("activity", 1140, 435, parts, "Commits and merged pull requests per month across the six repositories")


def tests():
    points = [(date(2026, 6, 1), 27), (date(2026, 7, 26), 196)]  # the repositories before the merge: see the notes
    points += [(date.fromisoformat(row["day"]), row["tests"]) for row in DATA["practice"]["tutors-mono-repo"]]
    parts, base, top, x0, x1 = [], 340, 30, 70, 1060
    first, last = date(2026, 6, 1), date(2026, 12, 31)
    x = lambda d: x0 + (d - first).days * (x1 - x0) / (last - first).days
    y = lambda v: base - v * (base - top) / 3000
    axis(parts, [0, 1000, 2000, 3000], y, x0, x1)
    for month in range(6, 13):
        parts.append(text(x(date(2026, month, 1)), base + 26, MONTHS[month - 1], 16, MUTED, "middle"))
    path = " ".join(f"{x(d):.1f},{y(v):.1f}" for d, v in points)
    parts.append(f'<polygon fill="{TEAL}" opacity="0.1" points="{x0},{base} {path} {x(points[-1][0]):.1f},{base}"/>')
    parts.append(f'<polyline fill="none" stroke="{TEAL}" stroke-width="2.5" stroke-linejoin="round" points="{path}"/>')
    parts += [f'<circle cx="{x(d):.1f}" cy="{y(v):.1f}" r="5" fill="{TEAL}" stroke="{SURFACE}" stroke-width="2"/>' for d, v in points]
    notes = {0: (10, -30, "start", "27, in one side repo"), 2: (-12, -8, "end", "1,409: the test framework"), 5: (-14, -10, "end", "2,158: checks that must be able to fail"),
             len(points) - 1: (-6, -16, "end", f"{points[-1][1]:,} today")}
    for i, (dx, dy, anchor, words) in notes.items():
        parts.append(text(x(points[i][0]) + dx, y(points[i][1]) + dy, words, 17, INK, anchor, 600))
    save("tests", 1140, 375, parts, "Declared tests in the product code, June to December 2026")


def reviews():
    rows = {k: v for k, v in DATA["pulls"]["mono_review"].items() if k >= "2026-08"}
    parts, base, top, x0, x1 = [], 330, 60, 70, 1120
    y = lambda v: base - v * (base - top) / 125
    legend(parts, [("Approved by another person", TEAL), ("Merged without that approval", CONTEXT)], x0, 24)
    axis(parts, [0, 40, 80, 120], y, x0, x1)
    band = (x1 - x0) / len(rows)
    for i, (key, row) in enumerate(rows.items()):
        mid, rest = x0 + band * (i + 0.5), row["merged"] - row["approved"]
        green = base - y(row["approved"])
        parts.append(column(mid - 40, base, 80, green - (2 if rest else 0), TEAL, 0 if rest else 4))
        if rest:
            parts.append(column(mid - 40, base - green, 80, base - y(rest), CONTEXT))
        parts += [text(mid, y(row["merged"]) - 10, f"{row['approved']} of {row['merged']}", 19, INK, "middle", 600), text(mid, base + 26, MONTHS[int(key[5:]) - 1], 17, MUTED, "middle")]
    save("reviews", 1140, 365, parts, "Mono-repo merges approved by someone other than the author, by month")


def timeline():
    parts, x0, x1 = [], 40, 1100
    first = date(2016, 7, 1)
    x = lambda d: x0 + (d - first).days * (x1 - x0) / (date(2027, 1, 1) - first).days
    y = 118
    for a, b, name, fill in [(date(2016, 11, 1), date(2022, 6, 26), "The npm years", GOLD), (date(2022, 6, 26), date(2026, 7, 27), "The open repos", INDIGO), (date(2026, 7, 27), date(2026, 12, 23), "", TEAL)]:
        parts += [rect(x(a) + 1, y, x(b) - x(a) - 2, 24, fill, 4), text((x(a) + x(b)) / 2, y + 17, name, 15, INK if fill == GOLD else "#FFFFFF", "middle", 600)]
    for year in range(2017, 2027):
        parts += [line(x(date(year, 1, 1)), y + 28, x(date(year, 1, 1)), y + 34, MUTED), text(x(date(year, 1, 1)), y + 52, year, 15, MUTED, "middle")]
    for day, name, up in [(date(2016, 11, 1), "tutors 1.0.0", 38), (date(2017, 6, 6), "TypeScript", 76), (date(2019, 6, 27), "Courses as JSON", 76), (date(2022, 6, 26), "The repo opens", 38), (date(2023, 1, 6), "SvelteKit", 76), (date(2024, 11, 18), "Svelte 5", 76)]:
        parts += [line(x(day), up + 8, x(day), y, MUTED), text(x(day), up, name, 17, INK, "start", 600)]
    a, b, z = date(2026, 7, 1), date(2026, 12, 31), 262
    parts.append(f'<path d="M{x(date(2026, 7, 27)):.1f} {y + 26} L{x0} {z - 8} H{x1} L{x(date(2026, 12, 23)):.1f} {y + 26}z" fill="{TEAL}" opacity="0.1"/>')
    parts += [rect(x0, z, x1 - x0, 24, TEAL, 4), text((x0 + x1) / 2, z + 17, "July to December 2026", 15, "#FFFFFF", "middle", 600)]
    zoom = lambda d: x0 + (d - a).days * (x1 - x0) / (b - a).days
    for day, name, more, low in [(date(2026, 7, 27), "One repository", "27 July", 0), (date(2026, 9, 17), "Release harness", "17 September", 0), (date(2026, 10, 14), "17.0, the new look", "14 October", 70), (date(2026, 11, 8), "Studio", "8 November", 0), (date(2026, 12, 14), "The ladder", "14 December", 0), (date(2026, 12, 18), "release-please", "18 December", 70)]:
        parts += [line(zoom(day), z + 24, zoom(day), z + 40 + low, MUTED), text(zoom(day), z + 60 + low, name, 19, INK, "start" if day.month < 12 else "middle" if low else "end", 600), text(zoom(day), z + 82 + low, more, 15, MUTED, "start" if day.month < 12 else "middle" if low else "end")]
    save("timeline", 1140, 425, parts, "Timeline: npm package 2016, open repository 2022, one repository, harness, Studio and ladder in 2026")


def ladder():
    rungs = [("Your folder, read by a program", GOLD), ("The format is a contract", GOLD), ("Packages with boundaries", GOLD), ("The browser arrives", TEAL), ("Every card navigates", TEAL),
             ("Themes, languages, search", TEAL), ("Sign-in, server, database", INDIGO), ("Live classes and quizzes", INDIGO), ("Tests that are tested", CRIMSON), ("The full system", CRIMSON)]
    parts, w, h, n = [], 1140, 440, len(rungs)
    for i, (name, fill) in enumerate(rungs):
        x, y = 20 + i * 76, h - 44 - i * 42
        parts += [rect(x, y, 400, 36, "#FFFFFF", 6), rect(x, y, 44, 36, fill, 6), text(x + 22, y + 25, i + 1, 19, INK if fill == GOLD else "#FFFFFF", "middle", 700), text(x + 58, y + 25, name, 19, INK, weight=600)]
    save("ladder", w, h, parts, "The ten rungs: " + ", ".join(name for name, _ in rungs))


def family():
    parts = ['<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" fill="#636363"/></marker></defs>']
    boxes = {"studio": (0, 40, GOLD, "Studio", "Write and check a course"), "mono": (430, 40, TEAL, "Mono-repo", "Build and show courses"),
             "harness": (860, 40, CRIMSON, "Release harness", "Judge every release"), "ladder": (430, 250, INDIGO, "Ladder", "Learn the code, then join in")}
    for x, y, fill, name, job in boxes.values():
        parts += [rect(x, y, 280, 110, "#FFFFFF", 12), rect(x, y, 8, 110, fill, 3), text(x + 28, y + 48, name, 26, INK, weight=700), text(x + 28, y + 80, job, 18, MUTED)]
    arrows = [(424, 78, 286, 78, "rules and reader", 355, 64), (286, 114, 424, 114, "courses", 355, 138), (716, 78, 854, 78, "signed images", 785, 64), (854, 114, 716, 114, "verdict", 785, 138), (570, 244, 570, 156, "new contributors", 584, 206)]
    for x1, y1, x2, y2, words, tx, ty in arrows:
        parts.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{MUTED}" stroke-width="2" marker-end="url(#a)"/>')
        parts.append(text(tx, ty, words, 16, INK, "middle" if y1 == y2 else "start"))
    save("family", 1140, 380, parts, "Four repositories: Studio writes courses, the mono-repo builds and shows them, the harness judges releases, the ladder brings contributors")


if __name__ == "__main__":
    for draw in (timeline, package_releases, people, activity, tests, reviews, family, ladder):
        draw()
