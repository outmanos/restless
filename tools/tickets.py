"""The backlog as tickets: one Markdown file per item in docs/tickets, with a checked header.

  python -X utf8 tools/tickets.py list [--all] [--status S] [--area A] [--platform P] [--grep TEXT]
  python -X utf8 tools/tickets.py list --unconfirmed [TEXT]
  python -X utf8 tools/tickets.py show ID
  python -X utf8 tools/tickets.py new "Title" --area A --platform P [--priority high]
  python -X utf8 tools/tickets.py close ID [--status done|wontfix]
  python -X utf8 tools/tickets.py new "Title" --area A --platform P --when "before each release"
  python -X utf8 tools/tickets.py ran ID "What was done"
  python -X utf8 tools/tickets.py check
  python -X utf8 tools/tickets.py index

A ticket is docs/tickets/NNNN-slug.md and starts with a header between two --- lines.
See docs/tickets/README.md for the fields.
"""

import argparse
import datetime
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "docs", "tickets")
INDEX = os.path.join(DIR, "INDEX.md")

STATUSES = ["open", "continuous", "blocked", "parked", "done", "wontfix"]
OPEN = {"open", "continuous", "blocked", "parked"}
AREAS = ["desktop", "menu", "updates", "theme", "requests", "collections", "editor", "sync", "cli",
         "plugins", "tests", "docs", "release", "upstream", "security"]
PLATFORMS = ["windows", "macos", "linux", "all"]
PRIORITIES = ["high", "medium", "later"]
REQUIRED = ["id", "title", "status", "area", "platform", "opened"]
LISTS = {"depends", "checks", "unconfirmed"}
KNOWN = set(REQUIRED) | LISTS | {"priority", "closed", "decided", "source", "when", "last"}
NAME = re.compile(r"^(\d{4})-[a-z0-9-]+\.md$")


def parse(path):
    text = open(path, encoding="utf8").read()
    if not text.startswith("---\n"):
        raise ValueError("does not start with a --- header")
    end = text.find("\n---\n", 4)
    if end < 0:
        raise ValueError("the header has no closing ---")
    head, body = text[4:end], text[end + 5:]
    fields, current = {}, None
    for n, line in enumerate(head.split("\n"), 2):
        if not line.strip():
            continue
        if line.startswith("  - ") or line.startswith("- "):
            if current not in LISTS:
                raise ValueError(f"line {n}: a list item outside checks, unconfirmed or depends")
            fields[current].append(line.split("- ", 1)[1].strip())
            continue
        key, sep, value = line.partition(":")
        key, value = key.strip(), value.strip()
        if not sep or not key:
            raise ValueError(f"line {n}: not `key: value`")
        if key in fields:
            raise ValueError(f"line {n}: {key} given twice")
        current = key
        if key in LISTS:
            if value.startswith("[") and value.endswith("]"):
                fields[key] = [v.strip() for v in value[1:-1].split(",") if v.strip()]
            elif value:
                raise ValueError(f"line {n}: {key} is a list: [a, b] or one `- item` a line")
            else:
                fields[key] = []
        else:
            fields[key] = value
    return fields, body


def load():
    tickets, errors = [], []
    for name in sorted(os.listdir(DIR)):
        if name in ("README.md", "INDEX.md") or not name.endswith(".md"):
            continue
        path = os.path.join(DIR, name)
        try:
            fields, body = parse(path)
        except ValueError as e:
            errors.append(f"{name}: {e}")
            continue
        fields["_file"], fields["_body"] = name, body
        tickets.append(fields)
    return tickets, errors


def validate(tickets):
    errors = []
    ids = {}
    for t in tickets:
        f = t["_file"]
        for key in REQUIRED:
            if not t.get(key):
                errors.append(f"{f}: no {key}")
        for key in t:
            if not key.startswith("_") and key not in KNOWN:
                errors.append(f"{f}: unknown field {key}")
        m = NAME.match(f)
        if not m:
            errors.append(f"{f}: the name is not NNNN-slug.md (lower case, digits and dashes)")
        elif t.get("id", "").isdigit() and int(t["id"]) != int(m.group(1)):
            errors.append(f"{f}: id {t['id']} is not the file's number")
        if not t.get("id", "").isdigit():
            errors.append(f"{f}: id is not a number")
        elif int(t["id"]) in ids:
            errors.append(f"{f}: id {t['id']} is also {ids[int(t['id'])]}")
        else:
            ids[int(t["id"])] = f
        for key, allowed in (("status", STATUSES), ("area", AREAS), ("platform", PLATFORMS),
                             ("priority", PRIORITIES)):
            if t.get(key) and t[key] not in allowed:
                errors.append(f"{f}: {key} {t[key]} is not one of {', '.join(allowed)}")
        for key in ("opened", "closed", "last"):
            if t.get(key):
                try:
                    datetime.date.fromisoformat(t[key])
                except ValueError:
                    errors.append(f"{f}: {key} is not a date (YYYY-MM-DD)")
        closed = t.get("status") in ("done", "wontfix")
        if closed and not t.get("closed"):
            errors.append(f"{f}: {t['status']} needs a closed date")
        if not closed and t.get("closed"):
            errors.append(f"{f}: closed is set but the status is {t.get('status')}")
        if t.get("status") == "done" and not t.get("checks") and "## Done" not in t["_body"]:
            errors.append(f"{f}: done with no checks needs a `## Done` section saying how it was verified")
        if t.get("status") == "continuous" and not t.get("when"):
            errors.append(f"{f}: continuous needs `when`, the moment it has to be done again")
        if t.get("status") != "continuous" and not closed and (t.get("when") or t.get("last")):
            errors.append(f"{f}: when and last are for continuous tickets")
        for item in t.get("unconfirmed", []):
            if not re.match(r"^[a-z][a-z0-9-]*: \S", item):
                errors.append(f"{f}: unconfirmed item `{item}` is not `where: what`")
        if not t["_body"].strip():
            errors.append(f"{f}: the body is empty")
    for t in tickets:
        for dep in t.get("depends", []):
            if not dep.isdigit() or int(dep) not in ids:
                errors.append(f"{t['_file']}: depends on {dep}, which is not a ticket")
    return errors


def render_index(tickets):
    lines = ["# Tickets", "",
             "Made by `tools/tickets.py index`; do not edit by hand. How tickets work: [README.md](README.md).", ""]
    counts = {s: sum(t.get("status") == s for t in tickets) for s in STATUSES}
    lines.append(" · ".join(f"{s}: {counts[s]}" for s in STATUSES))
    lines.append("")
    for status in STATUSES:
        group = [t for t in tickets if t.get("status") == status]
        if not group:
            continue
        if status == "continuous":
            lines += ["## Continuous", "", "Never finished: done again each time (`tickets.py ran`).", "",
                      "| # | Title | When | Last done | Priority |", "|---|---|---|---|---|"]
            for t in sorted(group, key=lambda t: int(t["id"])):
                title, when = t["title"].replace("|", "\\|"), t.get("when", "").replace("|", "\\|")
                lines.append(f"| {int(t['id'])} | [{title}]({t['_file']}) | {when} | {t.get('last', 'never')} | "
                             f"{t.get('priority', '')} |")
            lines.append("")
            continue
        lines += [f"## {status.capitalize()}", "", "| # | Title | Area | Platform | Priority |", "|---|---|---|---|---|"]
        for t in sorted(group, key=lambda t: (t.get("area", ""), int(t["id"]))):
            title = t["title"].replace("|", "\\|")
            lines.append(f"| {int(t['id'])} | [{title}]({t['_file']}) | {t.get('area', '')} | "
                         f"{t.get('platform', '')} | {t.get('priority', '')} |")
        lines.append("")
    owed = [t for t in tickets if t.get("unconfirmed")]
    if owed:
        lines += ["## Checks not yet run", "",
                  "Work that is in, with checks still owed (`tickets.py list --unconfirmed`).", ""]
        for t in sorted(owed, key=lambda t: int(t["id"])):
            title = t["title"].replace("|", "\\|")
            lines.append(f"- {int(t['id'])} [{title}]({t['_file']}) ({t.get('status', '')})")
            lines += [f"  - {item}" for item in t["unconfirmed"]]
        lines.append("")
    return "\n".join(lines)


def cmd_list(args, tickets):
    shown = 0
    owed = args.unconfirmed is not None
    for t in sorted(tickets, key=lambda t: int(t["id"])):
        if args.status and t.get("status") != args.status:
            continue
        if not args.all and not args.status and not owed and t.get("status") not in OPEN:
            continue
        items = [i for i in t.get("unconfirmed", []) if args.unconfirmed.lower() in i.lower()] if owed else []
        if owed and not items:
            continue
        if args.area and t.get("area") != args.area:
            continue
        if args.platform and t.get("platform") not in (args.platform, "all"):
            continue
        if args.grep and args.grep.lower() not in (t["title"] + t["_body"]).lower():
            continue
        pri = f" {t['priority']}" if t.get("priority") else ""
        print(f"{int(t['id']):4}  {t.get('status', ''):10} {t.get('area', ''):13} {t.get('platform', ''):8}{pri}  {t['title']}")
        if t.get("status") == "continuous":
            print(f"        {t.get('when', '')}; last done: {t.get('last', 'never')}")
        for item in items:
            print(f"        - {item}")
        shown += 1
    print(f"({shown} tickets)")


def find(tickets, ident):
    for t in tickets:
        if t["id"].isdigit() and int(t["id"]) == int(ident):
            return t
    sys.exit(f"no ticket {ident}")


def cmd_new(args, tickets):
    if args.area not in AREAS or args.platform not in PLATFORMS:
        sys.exit(f"area is one of {', '.join(AREAS)}; platform one of {', '.join(PLATFORMS)}")
    n = max([int(t["id"]) for t in tickets if t["id"].isdigit()] + [0]) + 1
    slug = re.sub(r"[^a-z0-9]+", "-", args.title.lower()).strip("-")[:50].strip("-")
    path = os.path.join(DIR, f"{n:04d}-{slug}.md")
    head = [f"id: {n}", f"title: {args.title}", f"status: {'continuous' if args.when else 'open'}", f"area: {args.area}", f"platform: {args.platform}",
            f"opened: {datetime.date.today().isoformat()}"]
    if args.priority:
        head.append(f"priority: {args.priority}")
    if args.when:
        head.append(f"when: {args.when}")
    if args.when:
        body = "Why this has to be done again and again.\n\n## Each time\n\n1. The steps, and the check that proves it.\n"
    else:
        body = "What is wanted, and why.\n\n## Done when\n\nThe check that proves it.\n"
    with open(path, "w", encoding="utf8", newline="\n") as f:
        f.write("---\n" + "\n".join(head) + "\n---\n\n" + body)
    print(os.path.relpath(path, ROOT))


def cmd_close(args, tickets):
    t = find(tickets, args.id)
    if t.get("status") == "continuous" and args.status == "done":
        sys.exit("a continuous ticket is never done: use `ran` to record a run, or close it as wontfix to retire it")
    path = os.path.join(DIR, t["_file"])
    text = open(path, encoding="utf8").read()
    end = text.find("\n---\n", 4)
    head = text[:end]
    head = re.sub(r"(?m)^status: .*$", f"status: {args.status}", head)
    head = re.sub(r"(?m)^closed: .*\n?", "", head)
    head += f"\nclosed: {datetime.date.today().isoformat()}"
    with open(path, "w", encoding="utf8", newline="\n") as f:
        f.write(head + text[end:])
    print(f"{t['_file']}: {args.status}; run `tools/tickets.py check`")


def cmd_ran(args, tickets):
    t = find(tickets, args.id)
    if t.get("status") != "continuous":
        sys.exit(f"ticket {args.id} is not continuous")
    path = os.path.join(DIR, t["_file"])
    text = open(path, encoding="utf8").read()
    end = text.find("\n---\n", 4)
    today = datetime.date.today().isoformat()
    head = re.sub(r"(?m)^last: .*\n?", "", text[:end]).rstrip("\n") + f"\nlast: {today}"
    body, sep, runs = text[end:].partition("\n## Runs\n\n")
    with open(path, "w", encoding="utf8", newline="\n") as f:
        f.write(head + body.rstrip("\n") + f"\n\n## Runs\n\n- {today}: {args.note}\n" + runs)
    print(f"{t['_file']}: last done {today}; run `tools/tickets.py index`")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("list")
    p.add_argument("--all", action="store_true")
    p.add_argument("--status")
    p.add_argument("--area")
    p.add_argument("--platform")
    p.add_argument("--grep")
    p.add_argument("--unconfirmed", nargs="?", const="", metavar="TEXT")
    sub.add_parser("show").add_argument("id")
    p = sub.add_parser("new")
    p.add_argument("title")
    p.add_argument("--area", required=True)
    p.add_argument("--platform", required=True)
    p.add_argument("--priority", choices=PRIORITIES)
    p.add_argument("--when", help="makes it a continuous ticket: when it has to be done again")
    p = sub.add_parser("ran")
    p.add_argument("id")
    p.add_argument("note")
    p = sub.add_parser("close")
    p.add_argument("id")
    p.add_argument("--status", default="done", choices=["done", "wontfix"])
    sub.add_parser("check")
    sub.add_parser("index")
    args = ap.parse_args()
    tickets, errors = load()
    if args.cmd == "list":
        cmd_list(args, tickets)
    elif args.cmd == "show":
        t = find(tickets, args.id)
        print(open(os.path.join(DIR, t["_file"]), encoding="utf8").read())
    elif args.cmd == "new":
        cmd_new(args, tickets)
    elif args.cmd == "ran":
        cmd_ran(args, tickets)
    elif args.cmd == "close":
        cmd_close(args, tickets)
    elif args.cmd == "index":
        with open(INDEX, "w", encoding="utf8", newline="\n") as f:
            f.write(render_index(tickets) + "\n")
        print(os.path.relpath(INDEX, ROOT))
    elif args.cmd == "check":
        errors += validate(tickets)
        current = open(INDEX, encoding="utf8").read() if os.path.exists(INDEX) else ""
        if current != render_index(tickets) + "\n":
            errors.append("docs/tickets/INDEX.md is out of date: run `python -X utf8 tools/tickets.py index`")
        for e in errors:
            print(e, file=sys.stderr)
        if errors:
            sys.exit(1)
        print(f"{len(tickets)} tickets, all well formed")


if __name__ == "__main__":
    main()