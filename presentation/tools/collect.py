"""Count everything the deck quotes and write it to data.json.

    REPOS=/folder/of/full/clones python3 collect.py

Needs full clones of the six repositories, an authenticated `gh`, and network access to
registry.npmjs.org and npm.jsr.io. Takes about two minutes.
"""
import collections, datetime, json, os, re, subprocess, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(os.environ["REPOS"])
REPOS = {
    "tutors": "development",
    "tutors-apps": "development",
    "tutors-mono-repo": "main",
    "tutors-release-harness": "main",
    "tutors-studio": "main",
    "tutors-ladder-repo": "main",
}
MONO = "tutors-mono-repo"
NPM = """tutors tutors-ts tutors-js tutors-ar tutors-json tutors-json-dev tutors-html @tutors-sdk/tutors-lib
tutors-lib tutors-reader-lib tutors-generator tutors-publish tutors-publish-html tutors-gen-lib tutors-publish-npm
tutors-lib-alpha tutors-html-alpha tutors-json-alpha tutors-lib-beta tutors-html-beta tutors-json-beta""".split()
JSR = [f"@jsr/tutors__{name}" for name in """tutors tutors-lite tutors-create tutors-gen-lib tutors-model-lib tutors-time-lib
tutors-publish tutors-publish-html""".split()]
TEST_DATES = {
    MONO: ["2026-08-06", "2026-08-31", "2026-09-16", "2026-09-28", "2026-10-31", "2026-11-30", "2026-12-23"],
    "tutors-release-harness": ["2026-12-23"],
    "tutors-studio": ["2026-12-23"],
}


def git(repo, *args):
    out = subprocess.run(["git", "-C", str(ROOT / repo), *args], capture_output=True, text=True, check=True)
    return out.stdout


def api(path):
    out = subprocess.run(["gh", "api", f"repos/tutors-sdk/{path}"], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def pages(path):
    rows, page = [], 1
    while True:
        batch = api(f"{path}{'&' if '?' in path else '?'}per_page=100&page={page}")
        rows += batch
        if len(batch) < 100:
            return rows
        page += 1


def person(name, email):
    """One name per human: several people committed under more than one address."""
    text = f"{name} {email}".lower()
    if "[bot]" in text or name.endswith(" bot"):
        return "bots"
    for needle, who in [("harrison", "Jordan Harrison"), ("leastar", "Eamonn de Leastar"), ("griffin", "Leigh Griffin"),
                        ("20041540", "Michael Kelly"), ("hutch", "Ian Hutchinson")]:
        if needle in text:
            return who
    return name


def releases(registry, names):
    years, packages = collections.Counter(), {}
    for package in names:
        # JSR refuses Python's default client name
        request = urllib.request.Request(registry + urllib.parse.quote(package, safe="@"), headers={"User-Agent": "tutors-deck"})
        with urllib.request.urlopen(request) as reply:
            times = json.load(reply)["time"]
        dates = sorted(day[:10] for version, day in times.items() if version not in ("created", "modified"))
        packages[package] = {"releases": len(dates), "first": dates[0], "last": dates[-1]}
        years.update(day[:4] for day in dates)
    return {"by_year": dict(sorted(years.items())), "packages": packages}


def commits():
    seen, repos, months = set(), {}, collections.Counter()
    people = collections.defaultdict(collections.Counter)
    for repo, branch in REPOS.items():
        count = 0
        for line in git(repo, "log", f"origin/{branch}", "--format=%H|%ad|%an|%ae|%P", "--date=short").splitlines():
            sha, day, name, email, parents = line.split("|")
            if sha in seen:  # tutors-apps is a fork: count the shared history once
                continue
            seen.add(sha)
            count += 1
            months[day[:7]] += 1
            if len(parents.split()) < 2:
                people[day[:4]][person(name, email)] += 1
        repos[repo] = count
    ours = ["--no-merges", f"origin/{REPOS[MONO]}"]
    claude = len(git(MONO, "log", "-i", "--grep=co-authored-by: claude", "--format=%h", *ours).split())
    return {"by_repo": repos, "by_month": dict(sorted(months.items())),
            "by_year_and_person": {y: dict(c.most_common()) for y, c in sorted(people.items())},
            "mono_non_merge": int(git(MONO, "rev-list", "--count", *ours)), "mono_claude_co_authored": claude}


def pulls():
    repos, months, people, mono_merged = {}, collections.Counter(), collections.Counter(), []
    for repo in REPOS:
        rows = pages(f"{repo}/pulls?state=all")
        merged = [p for p in rows if p["merged_at"]]
        repos[repo] = {"opened": len(rows), "merged": len(merged)}
        months.update(p["merged_at"][:7] for p in merged)
        people.update(p["user"]["login"] for p in merged if p["user"]["type"] != "Bot" and p["user"]["login"] != "ghost")
        if repo == MONO:
            mono_merged = merged

    def approved(pull):
        author = pull["user"]["login"]
        return any(r["state"] == "APPROVED" and r["user"]["type"] != "Bot" and r["user"]["login"] != author
                   for r in pages(f"{MONO}/pulls/{pull['number']}/reviews"))

    review = collections.defaultdict(lambda: {"merged": 0, "approved": 0})
    last_without = ""
    with ThreadPoolExecutor(6) as pool:
        for pull, ok in zip(mono_merged, pool.map(approved, mono_merged)):
            review[pull["merged_at"][:7]]["merged"] += 1
            review[pull["merged_at"][:7]]["approved"] += ok
            if not ok:
                last_without = max(last_without, pull["merged_at"][:10])
    return {"by_repo": repos, "merged_by_month": dict(sorted(months.items())), "people_with_a_merge": dict(people.most_common()),
            "mono_review": dict(sorted(review.items())), "mono_last_merge_without_approval": last_without}


CASE = re.compile(r"(?m)(?<![\w.$])(?:it|test)(?:\.(?:each|skip|only|concurrent|todo|fails))?(?:\([^()]*\))?\s*\(\s*['\"`]")


def cat(repo, commit, files):
    """Every file's text in one git call, joined."""
    if not files:
        return ""
    asked = "".join(f"{commit}:{f}\n" for f in files)
    out = subprocess.run(["git", "-C", str(ROOT / repo), "cat-file", "--batch"], input=asked.encode(), capture_output=True, check=True)
    return out.stdout.decode("utf-8", "replace")


def practice(repo, day):
    commit = git(repo, "rev-list", "-1", "--first-parent", f"--before={day} 23:59:59", f"origin/{REPOS[repo]}").strip()
    files = git(repo, "ls-tree", "-r", "--name-only", commit).splitlines()
    tests = [f for f in files if re.search(r"\.(test|spec)\.[cm]?[jt]sx?$", f) and "/fixtures/" not in f]
    code = cat(repo, commit, tests)
    features = cat(repo, commit, [f for f in files if f.startswith(("tests/bdd/features", "spec/features")) and f.endswith(".feature")])
    flows = [f for f in files if re.match(r"\.github/workflows/[^/]+\.ya?ml$", f)]
    jobs = 0
    for flow in flows:
        block = re.search(r"(?m)^jobs:\s*\n((?:[ \t].*\n|\s*\n)*)", git(repo, "show", f"{commit}:{flow}"))
        jobs += len(re.findall(r"(?m)^  [A-Za-z0-9_-]+:\s*$", block.group(1))) if block else 0
    return {"day": day, "commit": commit[:8], "tests": len(CASE.findall(code)) + len(re.findall(r"Deno\.test\s*\(", code)),
            "test_files": len(tests), "rules": len(re.findall(r"(?m)^\s*Rule:", features)),
            "scenarios": len(re.findall(r"(?m)^\s*Scenario(?: Outline)?:", features)), "workflows": len(flows), "jobs": jobs}


if __name__ == "__main__":
    data = {"counted_on": datetime.date.today().isoformat(), "npm": releases("https://registry.npmjs.org/", NPM),
            "jsr": releases("https://npm.jsr.io/", JSR), "commits": commits(), "pulls": pulls(),
            "practice": {repo: [practice(repo, day) for day in days] for repo, days in TEST_DATES.items()}}
    target = Path(__file__).with_name("data.json")
    target.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {target}")
