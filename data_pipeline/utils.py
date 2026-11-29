"""Parsing helpers for BoardGameGeek poll summaries."""

import re

MAX_OPEN_ENDED_PLAYERS = 12
_TOKEN_RE = re.compile(r"(\d+)(?:\s*[–-]\s*(\d+))?(\+)?")


def parse_player_counts(text: str | None) -> list[int]:
    """Parse a BGG poll-summary string into a sorted list of player counts.

    Examples:
        "Best with 3–4 players" -> [3, 4]
        "Recommended with 4, 6, 8–10, 12 players" -> [4, 6, 8, 9, 10, 12]
        "Best with 4+ players" -> [4, 5, 6, 7, 8, 9, 10, 11, 12]
        "Recommended with 3–5+ players" -> [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    """
    if not text or not isinstance(text, str):
        return []

    counts: set[int] = set()
    for start_s, end_s, plus in _TOKEN_RE.findall(text):
        start = int(start_s)
        if plus:
            end = max(MAX_OPEN_ENDED_PLAYERS, int(end_s) if end_s else start)
        elif end_s:
            end = int(end_s)
        else:
            end = start
        counts.update(range(start, end + 1))

    return sorted(counts)
