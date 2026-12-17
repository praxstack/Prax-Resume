class CaptureRouter:
    """
    Central router that delegates to strategies.
    Default behavior: Returns None (which triggers manual picker).
    """

    def __init__(self) -> None:
        self.strategies: List[CaptureStrategy] = [
            YouTubeStrategy(),
            GitHubStrategy(),
            StackOverflowStrategy(),
            ArxivStrategy(),
        ]

    def route(self, info: BrowserInfo, content: str) -> Optional[pathlib.Path]:
        for strategy in self.strategies:
            if strategy.can_handle(info.url):
                log(
                    logging.INFO,
                    f"routing strategy match: {strategy.__class__.__name__}",
                    {"url": info.url},
                )
                path = strategy.resolve_path(info, content)
                if path:
                    return path
        return None  # Fallback to manual


# =========================
# === PATH SELECTION ======
# =========================


def create_note_template(
    title: str,
    source_url: str = "",
    source_app: str = "",
    category: str = "general",
) -> str:
    """
    Create a new note template with YAML frontmatter.

    Matches PraxVault Frontmatter Standard:
    - title, date, updated, type, status, tags, aliases
    - Extra capture-specific: source_app, source_url, capture_script
    - Dataview-queryable properties
    - SCHEMA.md additions: source_type, captured_via, up:: uplink
    """
    # Build tags based on category (existing system)
    tag_map = {
        "code": "topic/code-snippets",
        "meeting": "topic/meetings",
        "research": "topic/research",
        "idea": "topic/ideas",
        "documentation": "topic/documentation",
        "general": "topic/general",
    }
    primary_tag = tag_map.get(category, "topic/general")

    # --- SCHEMA.md additions: canonical tags + source_type + captured_via ---
    config = _load_schema_config()
    canonical_tags = config.get("canonical_tags", {})
    schema_tags = canonical_tags.get("GeneralCapture", [])

    # Determine source_type from URL
    source_type = "clipping"
    if source_url:
        url_lower = source_url.lower()
        if "twitter.com" in url_lower or "x.com" in url_lower:
            source_type = "thread"
        elif any(d in url_lower for d in ["arxiv.org", "medium.com", "substack.com"]):
            source_type = "article"

    captured_via = config.get("default_captured_via", "raycast")

    # Merge existing tags + canonical tags (deduplicated)
    all_tags = [primary_tag, "capture/general"]
    for st in schema_tags:
        if st not in all_tags:
            all_tags.append(st)
    tags_yaml = "\n".join(f"  - {t}" for t in all_tags)

    # Generate up:: uplink
    uplink_map = config.get("uplink_map", {})
    uplink = generate_uplink(COURSES_DIR, uplink_map)
    uplink_line = f"{uplink}\n" if uplink else ""

    # Build YAML frontmatter (matches Frontmatter Standard.md + SCHEMA.md)
    template = f"""---
title: "{title}"
date: {now_iso_date()}
updated: {now_iso_date()}
type: capture
status: active
source_type: {source_type}
captured_via: {captured_via}
source: capture/general
tags:
{tags_yaml}
aliases:
  - "{title}"
source_app: "{source_app or "Unknown"}"
source_url: "{source_url or ""}"
capture_script: general-capture
captures: 0
---
{uplink_line}
# {title}

"""

    if source_url:
        template += f"> 🔗 **Source**: [{source_url}]({source_url})\n\n"

    template += """---

## 📝 Captures

<!-- Captured content appends below in chronological order -->

"""
    return template
