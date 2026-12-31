"""BGG data pipeline: fetch rankings + details, compute Goldilocks scores, export JSON."""

import html
import io
import json
import logging
import os
from datetime import UTC, datetime, timedelta
from itertools import batched
from pathlib import Path
from xml.etree import ElementTree as ET

import click
import numpy as np
import pandas as pd
import requests
from dotenv import load_dotenv
from requests import RequestException, Session
from requests_cache import CacheMixin
from requests_ratelimiter import LimiterMixin
from tenacity import (
    RetryCallState,
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)
from tqdm import tqdm

from utils import parse_player_counts

load_dotenv()
log = logging.getLogger(__name__)

PIPELINE_DIR = Path(__file__).parent
FRONTEND_DATA_DIR = PIPELINE_DIR.parent / "frontend" / "src" / "data"
BGG_API = "https://boardgamegeek.com/xmlapi2/thing"
RANKINGS_RAW_BASE = "https://raw.githubusercontent.com/beefsack/bgg-ranking-historicals/master"
USER_AGENT = "FindMeABoardgame/1.0 (https://www.findmeaboardgame.com)"
SECONDS_BETWEEN_REQUESTS = 5  # At one a second, BGG answers 429 (too fast) after nearly 50
MAX_RETRY_WAIT = 30
MIN_COMPLETE = 0.95
MUST_HAVE_TOP = 100


class BGGSession(CacheMixin, LimiterMixin, Session):
    """Requests session with optional caching and rate limiting for BGG API."""

    def __init__(self, use_cache: bool = True):
        cache_kwargs = (
            {"cache_name": str(PIPELINE_DIR / "http_cache"), "expire_after": timedelta(days=6)}
            if use_cache
            else {"backend": "memory", "expire_after": 0}
        )
        super().__init__(per_second=1 / SECONDS_BETWEEN_REQUESTS, **cache_kwargs)
        self.headers["User-Agent"] = USER_AGENT
        if token := os.getenv("BGG_BEARER_TOKEN"):
            self.headers["Authorization"] = f"Bearer {token}"


def fetch_latest_rankings() -> tuple[pd.DataFrame, str]:
    """Download the most recent daily BGG rankings CSV from bgg-ranking-historicals."""
    today = datetime.now(UTC).date()
    for days_ago in range(7):
        date_str = (today - timedelta(days=days_ago)).isoformat()
        url = f"{RANKINGS_RAW_BASE}/{date_str}.csv"
        resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=30)
        if resp.status_code == 200:
            log.info(f"Downloaded rankings for {date_str}")
            df = pd.read_csv(io.StringIO(resp.text))
            return _normalize_rankings(df), date_str
    raise RuntimeError("Could not download a recent BGG rankings CSV (checked last 7 days)")


def _normalize_rankings(df: pd.DataFrame) -> pd.DataFrame:
    """Normalize column names from either beefsack historicals or official BGG data dump.

    The daily files sometimes list a game twice, so only its first row is kept.
    """
    rename_map = {
        "ID": "id",
        "Name": "name",
        "Year": "yearpublished",
        "Average": "average",
        "Bayes average": "bayesaverage",
        "Users rated": "usersrated",
    }
    df = df.rename(columns=rename_map)
    required = ["id", "name", "yearpublished", "average", "bayesaverage", "usersrated"]
    return (
        df[required]
        .query("average > 0 and bayesaverage > 0")
        .sort_values(by="bayesaverage", ascending=False)
        .drop_duplicates("id")
        .set_index("id")
    )


def parse_game(item: ET.Element) -> dict:
    """Parse a single game element from the BGG XML API2 response."""

    def val(path: str, attr: str = "value") -> str:
        el = item.find(path)
        return el.attrib.get(attr, "0") if el is not None else "0"

    def links(link_type: str) -> list[str]:
        return [
            html.unescape(el.attrib["value"])
            for el in item.findall(f'link[@type="boardgame{link_type}"]')
        ]

    game_id = int(item.attrib["id"])
    desc_el = item.find("description")
    description = html.unescape((desc_el.text or "").strip()) if desc_el is not None else ""
    thumb_el = item.find("thumbnail")
    thumbnail = (thumb_el.text or "").strip() if thumb_el is not None else ""

    polls = {p.attrib["name"]: p.attrib["value"] for p in item.findall("poll-summary/result")}

    return {
        "id": game_id,
        "link": f"https://boardgamegeek.com/boardgame/{game_id}",
        "yearpublished": int(val("yearpublished")),
        "description": description,
        "thumbnail": thumbnail,
        "complexity": float(val("statistics/ratings/averageweight")),
        "min_players": int(val("minplayers")),
        "max_players": int(val("maxplayers")),
        "playing_time": int(val("playingtime")),
        "categories": links("category"),
        "mechanics": links("mechanic"),
        "types": [
            r.attrib["name"]
            for r in item.findall('statistics/ratings/ranks/rank[@type="family"]')
        ],
        "bestwith": parse_player_counts(polls.get("bestwith")),
        "recommendedwith": parse_player_counts(polls.get("recommmendedwith") or polls.get("recommendedwith")),
    }


def wait_before_retry(state: RetryCallState) -> float:
    """Back off exponentially, or for as long as BGG asks in Retry-After, up to MAX_RETRY_WAIT."""
    wait = wait_exponential(min=2, max=MAX_RETRY_WAIT)(state)
    response = state.outcome.exception().response
    if response is not None:
        asked = response.headers.get("Retry-After", "")
        log.info(f"BGG answered {response.status_code}, Retry-After: {asked or 'not given'}")
        if asked.isdecimal():
            wait = max(wait, min(int(asked), MAX_RETRY_WAIT))
    return wait


def fetch_games(game_ids: list[int], session: BGGSession, batch_size: int = 20) -> pd.DataFrame:
    """Fetch game details from BGG XML API2 in batches, and try a failed batch again.

    BGG can answer with a success status but without some or all of the games, for
    example while a request is queued, so such an answer is retried like an error.
    """

    @retry(
        stop=stop_after_attempt(5),
        wait=wait_before_retry,
        retry=retry_if_exception_type(RequestException),
        reraise=True,
    )
    def fetch_batch(ids: list[int]) -> list[dict]:
        resp = session.get(BGG_API, params={"id": ",".join(map(str, ids)), "stats": 1}, timeout=30)
        resp.raise_for_status()
        games = [parse_game(item) for item in ET.fromstring(resp.text).findall("item")]
        if missing := set(ids) - {game["id"] for game in games}:
            raise RequestException(
                f"BGG answered {resp.status_code} without games {sorted(missing)}"
            )
        return games

    games = []
    batches = list(batched(game_ids, batch_size))
    for batch in tqdm(batches, desc="Fetching from BGG"):
        games.extend(fetch_batch(list(batch)))
    return pd.DataFrame(games).drop_duplicates("id").set_index("id")


def is_pareto_efficient(costs: np.ndarray) -> np.ndarray:
    """Find pareto-efficient points (minimizing all costs).

    Source: https://stackoverflow.com/a/40239615 (CC BY-SA 4.0)
    """
    is_efficient = np.arange(costs.shape[0])
    n_points = costs.shape[0]
    next_point_index = 0
    while next_point_index < len(costs):
        nondominated = np.any(costs < costs[next_point_index], axis=1)
        nondominated[next_point_index] = True
        is_efficient = is_efficient[nondominated]
        costs = costs[nondominated]
        next_point_index = np.sum(nondominated[:next_point_index]) + 1
    mask = np.zeros(n_points, dtype=bool)
    mask[is_efficient] = True
    return mask


def add_goldilocks_scores(df: pd.DataFrame, max_rank: int = 7) -> pd.DataFrame:
    """Assign Goldilocks scores via iterative Pareto front sorting.

    Score 1 = Pareto-optimal (no game has both higher rating and lower complexity).
    Score 2 = Pareto-optimal after removing Score 1, etc.
    Remaining games receive max_rank + 1.
    """
    df = df.dropna(subset=["bayesaverage", "complexity"]).copy()
    df = df[df["complexity"] > 0]
    df["goldilocks_score"] = max_rank + 1

    remaining = df.index.tolist()
    for rank in range(1, max_rank + 1):
        if not remaining:
            break
        subset = df.loc[remaining]
        costs = np.column_stack([-subset["bayesaverage"].values, subset["complexity"].values])
        pareto_ids = subset.index[is_pareto_efficient(costs)].tolist()
        df.loc[pareto_ids, "goldilocks_score"] = rank
        pareto_set = set(pareto_ids)
        remaining = [i for i in remaining if i not in pareto_set]

    return df


def check_complete(df: pd.DataFrame, ranked_ids: list[int], expected: int) -> None:
    """Raise if a game is repeated, a top game or many games are missing, or a field is often empty.

    Top-ranked games have almost no gaps, so falling below MIN_COMPLETE means that
    a source failed or changed its format.
    """
    if repeated := set(df["id"][df["id"].duplicated()]):
        raise click.ClickException(f"Repeated data: games {sorted(repeated)} appear more than once")

    if len(df) < expected * MIN_COMPLETE:
        raise click.ClickException(f"Incomplete data: got {len(df)} of {expected} games")

    if missing := set(ranked_ids[:MUST_HAVE_TOP]) - set(df["id"]):
        raise click.ClickException(f"Incomplete data: top games {sorted(missing)} are missing")

    filled = (df.notna() & df.astype(bool)).mean()
    if (gaps := filled[filled < MIN_COMPLETE]).size:
        shares = ", ".join(f"{field} {share:.0%}" for field, share in gaps.items())
        raise click.ClickException(f"Incomplete data: too few games have these fields: {shares}")


@click.command()
@click.option(
    "-i",
    "--input",
    "input_path",
    type=click.Path(exists=True, path_type=Path),
    default=None,
    help="Optional local rankings CSV (defaults to downloading latest daily BGG rankings)",
)
@click.option(
    "-o",
    "--output",
    "output_path",
    type=click.Path(path_type=Path),
    default=FRONTEND_DATA_DIR / "games.json",
    help="Output JSON path for frontend",
)
@click.option("-n", "--limit", type=int, default=1000, help="Number of top games to process")
@click.option("--max-rank", type=int, default=7, help="Maximum Goldilocks score iterations")
@click.option("--no-cache", is_flag=True, help="Bypass local HTTP cache (recommended for CI)")
@click.option("-v", "--verbose", is_flag=True)
def main(
    input_path: Path | None,
    output_path: Path,
    limit: int,
    max_rank: int,
    no_cache: bool,
    verbose: bool,
):
    """Fetch BGG rankings & details, compute Goldilocks scores, and export frontend JSON."""
    logging.basicConfig(level=logging.DEBUG if verbose else logging.INFO, format="%(message)s")

    if not os.getenv("BGG_BEARER_TOKEN"):
        raise click.ClickException("BGG_BEARER_TOKEN is required (set in env or data_pipeline/.env)")

    if input_path:
        df = _normalize_rankings(pd.read_csv(input_path))
        source_date = datetime.now(UTC).date().isoformat()
    else:
        df, source_date = fetch_latest_rankings()

    if limit:
        df = df.head(limit)
    ranked_ids = list(df.index)
    log.info(f"Loaded {len(ranked_ids)} ranked games (source date: {source_date})")

    session = BGGSession(use_cache=not no_cache)
    details = fetch_games(ranked_ids, session=session)
    df = df.drop(columns=["yearpublished"]).join(details, how="inner")
    df["name"] = df["name"].astype(str).map(html.unescape)
    df = add_goldilocks_scores(df, max_rank=max_rank)

    log.info(
        f"Computed Goldilocks scores for {len(df)} games "
        f"({(df['goldilocks_score'] == 1).sum()} optimal, "
        f"{(df['goldilocks_score'] <= max_rank).sum()} in ranks 1-{max_rank})"
    )

    df = df.reset_index()
    check_complete(df, ranked_ids, expected=limit or len(ranked_ids))
    games = df.where(pd.notna(df), None).to_dict(orient="records")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(games, f, ensure_ascii=False)

    meta_path = output_path.parent / "meta.json"
    meta = {
        "updatedAt": datetime.now(UTC).isoformat(),
        "sourceDate": source_date,
        "gameCount": len(games),
        "maxGoldilocksRank": max_rank,
        "optimalCount": int((df["goldilocks_score"] == 1).sum()),
    }
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    log.info(f"Wrote {len(games)} games to {output_path} and metadata to {meta_path}")


if __name__ == "__main__":
    main()
