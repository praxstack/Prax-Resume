"""The review loop: what is due today, and the Today screen.

Two kinds of things come due:

* **problem redos**, written by Log attempt (``next_redo:`` in a problem note's
  frontmatter); you redo the problem and log the new attempt;
* **flashcards** in the Obsidian Spaced Repetition plugin's own format
  (``Question::Answer`` lines in a note tagged ``#flashcards``, scheduled by
  ``<!--SR:!2026-10-30,3,250-->`` comments). Clip's flashcards prompt and
  Master card write them; the plugin reviews them in Obsidian on the Mac, iPad
  and phone, so forge never keeps a second schedule.

:func:`scan` reads the vault once; :func:`today_items` turns that into a short
list (the council's 5 to 8 items, because a long list is a list you skip).
"""

from __future__ import annotations

import datetime
import pathlib
import re
from dataclasses import dataclass, field
from urllib.parse import quote
from typing import Any, Dict, Iterable, List, Optional, Tuple

from forge.domain.attempt import read_field, read_patterns, split_frontmatter
from forge.domain.offlimits import is_off_limits_dir
from forge.screen import obsidian_url

PARKING_NOTE = "Parking.md"

#: Folders that are not notes. Private folders: forge.domain.offlimits.
_SKIP = {"40-Archive", "node_modules"}
_SR = re.compile(r"!(\d{4}-\d{2}-\d{2}),(\d+),(\d+)")
_SR_COMMENT = re.compile(r"<!--SR:(.*?)-->")
_CARD = re.compile(r"^(?!\s*[-*>|#`]).+?:{2,3}.+$")
#: Dataview inline fields (``up:: [[MOC]]``) look like cards but are not.
_INLINE_FIELD = re.compile(r"^[\w-]+:: ")
_FLASH_TAG = re.compile(r"(^|\s)#flashcards\b", re.M)

MAX_FILES = 8000


@dataclass(frozen=True)
class Redo:
    title: str
    rel_path: str
    due: datetime.date
    url: str = ""
    last_result: str = ""
    pattern: Tuple[str, ...] = ()


@dataclass
class VaultReview:
    redos: List[Redo] = field(default_factory=list)
    cards_due: int = 0
    cards_new: int = 0
    cards_total: int = 0
    #: Cards whose last review (due minus interval) fell in the last 7 days.
    reviewed_week: int = 0
    #: Notes forge wrote in the last 7 days (captures, clips, attempts).
    captured_week: int = 0
    attempts_week: int = 0
    #: Open ``- [ ]`` lines in the Park thought note.
    parked_open: int = 0
    inbox_oldest: List[Tuple[str, datetime.date]] = field(default_factory=list)


def _notes(vault: pathlib.Path) -> Iterable[pathlib.Path]:
    count = 0
    stack = [vault]
    while stack:
        folder = stack.pop()
        try:
            entries = sorted(folder.iterdir())
        except OSError:
            continue
        top = folder == vault
        for entry in entries:
            name = entry.name
            if name.startswith(".") or name in _SKIP or entry.is_symlink():
                continue
            if entry.is_dir():
                if not is_off_limits_dir(name, 0 if top else 1):
                    stack.append(entry)
            elif name.endswith(".md") and "therapy" not in name.lower():
                count += 1
                if count > MAX_FILES:
                    return
                yield entry


def _date(value: object) -> Optional[datetime.date]:
    try:
        return datetime.date.fromisoformat(str(value).strip()[:10])
    except ValueError:
        return None


def count_cards(body: str) -> Tuple[int, List[Tuple[datetime.date, int]]]:
    """(cards in the note, [(due, interval)] of the scheduled ones)."""
    cards = 0
    fenced = False
    for line in body.splitlines():
        if line.lstrip().startswith("```"):
            fenced = not fenced
            continue
        if (
            not fenced
            and "<!--SR" not in line
            and _CARD.match(line)
            and not _INLINE_FIELD.match(line)
            and "http" not in line.split("::")[0]
        ):
            cards += 1
    sched = [
        (d, int(i))
        for comment in _SR_COMMENT.findall(body)
        for (ds, i, _e) in _SR.findall(comment)
        if (d := _date(ds)) is not None
    ]
    return cards, sched


def scan(
    vault: pathlib.Path, today: datetime.date, inbox: str = "00-Inbox/Agent"
) -> VaultReview:
    out = VaultReview()
    week_ago = today - datetime.timedelta(days=7)
    inbox_notes: List[Tuple[str, datetime.date]] = []
    for path in _notes(vault):
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        rel = path.relative_to(vault).as_posix()
        lines, body = split_frontmatter(text)
        created = _date(read_field(lines, "date"))
        origin = read_field(lines, "origin")
        trigger = str(read_field(lines, "trigger") or "")
        if created and created >= week_ago and origin in ("claude",) and trigger:
            out.captured_week += 1
        due = _date(read_field(lines, "next_redo"))
        if due is not None:
            pattern = read_patterns(lines)
            out.redos.append(
                Redo(
                    title=str(read_field(lines, "title") or path.stem),
                    rel_path=rel,
                    due=due,
                    url=str(read_field(lines, "source") or ""),
                    last_result=str(read_field(lines, "last_result") or ""),
                    pattern=tuple(pattern) if isinstance(pattern, list) else (),
                )
            )
            last = _date(read_field(lines, "last_attempt"))
            if last and last >= week_ago:
                out.attempts_week += 1
        tags = read_field(lines, "tags")
        tagged = _FLASH_TAG.search(body) or (
            isinstance(tags, list) and "flashcards" in tags
        )
        if tagged:
            cards, sched = count_cards(body)
            out.cards_total += cards
            out.cards_new += max(0, cards - len(sched))
            out.cards_due += sum(1 for d, _i in sched if d <= today)
            out.reviewed_week += sum(
                1
                for d, i in sched
                if week_ago <= d - datetime.timedelta(days=i) <= today
            )
        if rel == f"{inbox}/{PARKING_NOTE}":
            out.parked_open = sum(
                1 for ln in body.splitlines() if ln.startswith("- [ ] ")
            )
        elif (
            rel.startswith(inbox + "/")
            and not path.name.startswith("_")
            and path.name != "Today.md"
        ):
            inbox_notes.append((rel, created or today))
    out.redos.sort(key=lambda r: (r.due, r.title))
    out.inbox_oldest = sorted(inbox_notes, key=lambda x: (x[1], x[0]))[:3]
    return out


@dataclass(frozen=True)
class Item:
    kind: str  # redo | cards | parked | inbox
    text: str
    link: str = ""


def today_items(r: VaultReview, today: datetime.date, *, limit: int = 8) -> List[Item]:
    items: List[Item] = []
    # Most overdue first; Python's sort is stable, so equal dates keep their order.
    due_redos = sorted((x for x in r.redos if x.due <= today), key=lambda x: x.due)
    for x in due_redos[: max(1, limit - 3)]:
        late = (today - x.due).days
        when = (
            "due today" if late == 0 else f"{late} day{'s' if late != 1 else ''} late"
        )
        pat = f" ({', '.join(x.pattern[:2])})" if x.pattern else ""
        last = f", last: {x.last_result}" if x.last_result else ""
        items.append(
            Item("redo", f"Redo {x.title}{pat}: {when}{last}", x.url or x.rel_path)
        )
    if r.cards_due or r.cards_new:
        new = f" + {r.cards_new} new" if r.cards_new else ""
        items.append(
            Item(
                "cards",
                f"Review {r.cards_due} due card{'s' if r.cards_due != 1 else ''}{new} (Hyper+R)",
            )
        )
    if r.parked_open:
        items.append(
            Item(
                "parked",
                f"Clear parked thoughts: {r.parked_open} open",
                f"00-Inbox/Agent/{PARKING_NOTE}",
            )
        )
    for rel, made in r.inbox_oldest:
        if len(items) >= limit:
            break
        items.append(
            Item(
                "inbox",
                f"Sort inbox: {pathlib.PurePosixPath(rel).stem} ({made:%-d %b})",
                rel,
            )
        )
    return items[:limit]


def today_markdown(r: VaultReview, today: datetime.date, *, limit: int = 8) -> str:
    items = today_items(r, today, limit=limit)
    lines = [f"# Today, {today:%a %-d %b}", ""]
    if items:
        for n, it in enumerate(items):
            link = (
                f" [{_short(it.link)}]({it.link})"
                if it.link.startswith("http")
                else (f" [[{it.link[:-3]}]]" if it.link.endswith(".md") else "")
            )
            start = "**Start here:** " if n == 0 else ""
            lines.append(f"- [ ] {start}{it.text}{link}")
    else:
        lines.append("Nothing due. Capture something, or drill a pattern (Hyper+J).")
    upcoming = [x for x in r.redos if x.due > today][:3]
    if upcoming:
        lines += [
            "",
            "**Coming up:** "
            + ", ".join(f"{x.title} ({x.due:%-d %b})" for x in upcoming),
        ]
    lines += [
        "",
        f"This week: captured {r.captured_week}, problems attempted {r.attempts_week}, "
        f"cards reviewed {r.reviewed_week}.",
    ]
    if r.captured_week > 2 * max(1, r.reviewed_week + r.attempts_week):
        lines.append("You're capturing faster than you review. Review first today.")
    return "\n".join(lines) + "\n"


SR_REVIEW_COMMAND = "obsidian-spaced-repetition:srs-review-flashcards"
TODAY_NOTE = "Today.md"


def review_uri(vault_name: str, command: str = SR_REVIEW_COMMAND) -> str:
    """Advanced URI (installed in the vault) runs a plugin command by id."""
    return (
        f"obsidian://advanced-uri?vault={quote(vault_name)}"
        f"&commandid={quote(command, safe='')}"
    )


_MISSED = re.compile(r",?\s*last: (?:wrong|failed)", re.I)


def today_view(
    r: VaultReview, today: datetime.date, vault_name: str, *, limit: int = 8
) -> Dict[str, Any]:
    """What Today shows, as data: the Raycast script screen and the Raycast
    extension's list are both drawn from this, so they always agree.

    When captures outrun reviews, ``lead`` is set and the card review moves to
    the top, so the lead and the order agree."""
    items = today_items(r, today, limit=limit)
    lead = r.captured_week > 2 * max(1, r.reviewed_week + r.attempts_week)
    if lead:
        items.sort(key=lambda it: it.kind != "cards")
    rows = []
    for it in items:
        head, _, tail = it.text.partition(": ")
        hot = re.search(r"\s*\((Hyper\+\w)\)", head)
        hotkey = ""
        if hot:
            head = head[: hot.start()] + head[hot.end() :]
            hotkey = hot.group(1)
        if it.kind == "inbox":
            # "Sort inbox: 2026-10-30-raft-paper (30 Oct)" reads as
            # "Sort raft paper", "in the inbox since 30 Oct".
            m = re.match(r"^(.*) \(([^)]*)\)$", tail)
            name, since = (m.group(1), m.group(2)) if m else (tail, "")
            name = re.sub(r"^\d{4}-\d{2}-\d{2}[-_ ]?", "", name).replace("-", " ")
            name = name[:1].upper() + name[1:]
            head = f"Sort {name}"
            tail = f"in the inbox since {since}" if since else "in the inbox"
        elif it.kind == "parked" and tail.endswith(" open"):
            # "Clear parked thoughts: 2 open" reads as "Clear 2 parked thoughts".
            n = tail.split()[0]
            head = f"Clear {n} parked thought{'' if n == '1' else 's'}"
            tail = ""
        # "1 day late, last: wrong" reads as "1 day late · missed last time".
        missed = bool(_MISSED.search(tail))
        tail = _MISSED.sub(" · missed last time", tail).lstrip(" ·")
        if it.kind == "cards":
            url = review_uri(vault_name)
        elif it.link.startswith("http"):
            # A web page can end in .md too (a GitHub exercise), so check first.
            url = it.link
        elif it.link.endswith(".md"):
            url = obsidian_url(vault_name, it.link)
        else:
            url = ""
        rows.append(
            {
                "kind": it.kind,
                "title": head,
                "status": tail,
                "hotkey": hotkey,
                "late": "late" in tail,
                "missed": missed,
                "url": url,
            }
        )
    coming = [
        {
            "title": x.title,
            "due": x.due.isoformat(),
            "url": x.url or obsidian_url(vault_name, x.rel_path),
        }
        for x in r.redos
        if x.due > today
    ][:3]
    return {
        "date": today.isoformat(),
        "vault": vault_name,
        "lead": "Captures are ahead of reviews." if lead else "",
        "items": rows,
        "coming": coming,
        "week": {
            "captured": r.captured_week,
            "attempted": r.attempts_week,
            "reviewed": r.reviewed_week,
        },
    }


def today_screen(
    r: VaultReview, today: datetime.date, vault_name: str, *, limit: int = 8
) -> str:
    """The Today list for a Raycast script window (Markdown subset, see
    ``forge.screen``): one numbered list, each title linked to its note, the
    status as a quiet tail, no task boxes (they cannot be ticked there)."""
    v = today_view(r, today, vault_name, limit=limit)
    lines = [f"# Today · {today:%a %-d %b}", ""]
    if v["lead"]:
        lines += [f"**Review first.** {v['lead']}", ""]
    if v["items"]:
        for n, it in enumerate(v["items"], 1):
            title = (
                f"**[{it['title']}]({it['url']})**"
                if it["url"]
                else f"**{it['title']}**"
            )
            tail = ", ".join(x for x in (it["status"], it["hotkey"]) if x)
            lines.append(f"{n}. {title}" + (f"  _{tail}_" if tail else ""))
    else:
        lines.append("Nothing due. Capture something, or drill a pattern (Hyper+J).")
    if v["coming"]:
        when = ", ".join(
            f"{c['title']} {datetime.date.fromisoformat(c['due']):%-d %b}"
            for c in v["coming"]
        )
        lines += ["", f"**Coming up**  _{when}_"]
    w = v["week"]
    lines += [
        "",
        "---",
        f"_This week: {w['captured']} captured · {w['attempted']} problems "
        f"attempted · {w['reviewed']} card{'' if w['reviewed'] == 1 else 's'} reviewed_",
    ]
    return "\n".join(lines) + "\n"


_TICKED = re.compile(r"^(\s*)- \[[xX]\] (.*)$")
_OPEN = re.compile(r"^(\s*)- \[ \] (.*)$")
_START = "**Start here:** "


def _tick_key(text: str) -> str:
    # "Start here" moves to whichever item is first; it is not the item.
    return text.removeprefix(_START).strip()


def carry_ticks(old: str, new: str) -> str:
    """``new`` with every ``- [ ]`` item that was ticked in ``old`` ticked
    again, so regenerating a checklist note keeps the work already done."""
    done = set()
    for line in old.replace("\r\n", "\n").split("\n"):
        m = _TICKED.match(line)
        if m:
            done.add(_tick_key(m.group(2)))
    if not done:
        return new
    out = []
    for line in new.split("\n"):
        m = _OPEN.match(line)
        if m and _tick_key(m.group(2)) in done:
            line = f"{m.group(1)}- [x] {m.group(2)}"
        out.append(line)
    return "\n".join(out)


def _short(url: str) -> str:
    return re.sub(r"^https?://(www\.)?", "", url).split("/")[0]


def debt(r: VaultReview, today: datetime.date) -> int:
    """How much review is waiting: due cards plus overdue problem redos."""
    return r.cards_due + sum(1 for x in r.redos if x.due <= today)
