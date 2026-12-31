"""Unit tests for BGG data pipeline parsing, Goldilocks scoring and export."""

import json
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
from xml.etree import ElementTree as ET

import pandas as pd
from click.testing import CliRunner
from requests import ConnectionError, HTTPError, RequestException, Timeout

from main import _normalize_rankings, add_goldilocks_scores, fetch_games, main, parse_game
from utils import parse_player_counts


class TestParsePlayerCounts(unittest.TestCase):
    def test_single_and_ranges(self):
        self.assertEqual(parse_player_counts("Best with 4 players"), [4])
        self.assertEqual(parse_player_counts("Best with 2–4 players"), [2, 3, 4])
        self.assertEqual(parse_player_counts("Recommended with 1-3 players"), [1, 2, 3])
        self.assertEqual(parse_player_counts("Recommended with 7–16 players"), list(range(7, 17)))

    def test_lists_and_mixed(self):
        self.assertEqual(parse_player_counts("Best with 4, 6, 8 players"), [4, 6, 8])
        self.assertEqual(parse_player_counts("Best with 2–3, 6 players"), [2, 3, 6])
        self.assertEqual(
            parse_player_counts("Recommended with 4, 6, 8–10, 12 players"),
            [4, 6, 8, 9, 10, 12],
        )

    def test_open_ended_plus(self):
        self.assertEqual(parse_player_counts("Best with 4+ players"), list(range(4, 13)))
        self.assertEqual(parse_player_counts("Best with 5–7+ players"), list(range(5, 13)))
        self.assertEqual(
            parse_player_counts("Best with 4, 6+ players"),
            [4, 6, 7, 8, 9, 10, 11, 12],
        )

    def test_empty_and_none(self):
        self.assertEqual(parse_player_counts(None), [])
        self.assertEqual(parse_player_counts(""), [])


class TestParseGame(unittest.TestCase):
    def test_html_unescaping_and_fields(self):
        xml = """
        <item id="123">
            <description>Great game &amp;mdash; &amp;ldquo;must play&amp;rdquo; &amp;amp; fun!</description>
            <thumbnail>https://example.com/thumb.jpg</thumbnail>
            <minplayers value="2" />
            <maxplayers value="4" />
            <playingtime value="60" />
            <link type="boardgamecategory" value="Science &amp; Fiction" />
            <link type="boardgamemechanic" value="Hand Management" />
            <poll-summary name="suggested_numplayers">
                <result name="bestwith" value="Best with 3 players" />
                <result name="recommmendedwith" value="Recommended with 2–4 players" />
            </poll-summary>
            <statistics>
                <ratings>
                    <averageweight value="2.75" />
                    <ranks><rank type="family" name="strategygames" /></ranks>
                </ratings>
            </statistics>
        </item>
        """
        game = parse_game(ET.fromstring(xml))
        self.assertEqual(game["id"], 123)
        self.assertEqual(game["description"], 'Great game — “must play” & fun!')
        self.assertEqual(game["categories"], ["Science & Fiction"])
        self.assertEqual(game["bestwith"], [3])
        self.assertEqual(game["recommendedwith"], [2, 3, 4])
        self.assertEqual(game["complexity"], 2.75)


class TestGoldilocksScores(unittest.TestCase):
    def test_pareto_ranking(self):
        df = pd.DataFrame(
            {
                "bayesaverage": [8.5, 8.0, 7.5, 7.8],
                "complexity": [3.0, 2.0, 2.5, 3.5],
            },
            index=[1, 2, 3, 4],
        )
        scored = add_goldilocks_scores(df, max_rank=2)
        # Game 1 (8.5, 3.0) and Game 2 (8.0, 2.0) are non-dominated -> score 1
        self.assertEqual(scored.loc[1, "goldilocks_score"], 1)
        self.assertEqual(scored.loc[2, "goldilocks_score"], 1)
        # Remaining: Game 3 (7.5, 2.5) and Game 4 (7.8, 3.5) -> both non-dominated -> score 2
        self.assertEqual(scored.loc[3, "goldilocks_score"], 2)
        self.assertEqual(scored.loc[4, "goldilocks_score"], 2)


class TestNormalizeRankings(unittest.TestCase):
    def test_repeated_game_is_kept_once(self):
        rankings = pd.DataFrame(
            {
                "ID": [10, 20, 30, 20],
                "Name": ["A", "B", "C", "B"],
                "Year": 2020,
                "Average": 8.0,
                "Bayes average": [7.9, 7.8, 7.7, 7.6],
                "Users rated": 1000,
            }
        )
        games = _normalize_rankings(rankings)
        self.assertEqual(list(games.index), [10, 20, 30])
        self.assertEqual(games.loc[20, "bayesaverage"], 7.8)


@patch("tenacity.nap.time.sleep")
class TestFetchGames(unittest.TestCase):
    """Ask for games 1 to 3 from a session that gives the listed answers in turn."""

    def answer(self, *ids: int, status: int = 200) -> SimpleNamespace:
        items = "".join(f'<item id="{game_id}" />' for game_id in ids)
        return SimpleNamespace(
            text=f"<items>{items}</items>", status_code=status, raise_for_status=lambda: None
        )

    def test_failed_answers_are_retried(self, _sleep):
        for name, failure in {
            "queued": self.answer(status=202),
            "no games": self.answer(),
            "one game missing": self.answer(1, 3),
            "dropped connection": ConnectionError(),
            "timeout": Timeout(),
        }.items():
            with self.subTest(name):
                session = Mock(**{"get.side_effect": [failure, self.answer(1, 2, 3)]})
                self.assertEqual(list(fetch_games([1, 2, 3], session).index), [1, 2, 3])
                self.assertEqual(session.get.call_count, 2)

    def test_retry_waits_as_long_as_bgg_asks(self, sleep):
        for headers, wait in [
            ({}, 2),
            ({"Retry-After": "1"}, 2),
            ({"Retry-After": "20"}, 20),
            ({"Retry-After": "600"}, 30),
            ({"Retry-After": "Mon, 05 Jan 2026 06:01:00 GMT"}, 2),
        ]:
            with self.subTest(headers=headers), self.assertLogs("main", "INFO"):
                sleep.reset_mock()
                too_fast = HTTPError(response=SimpleNamespace(status_code=429, headers=headers))
                session = Mock(**{"get.side_effect": [too_fast, self.answer(1, 2, 3)]})
                self.assertEqual(list(fetch_games([1, 2, 3], session).index), [1, 2, 3])
                sleep.assert_called_once_with(wait)

    def test_repeated_game_is_kept_once(self, _sleep):
        session = Mock(**{"get.return_value": self.answer(1, 2, 2, 3)})
        self.assertEqual(list(fetch_games([1, 2, 3], session).index), [1, 2, 3])

    def test_games_that_stay_missing_stop_the_run(self, _sleep):
        for ids, missing in [((), r"\[1, 2, 3\]"), ((1, 3), r"\[2\]")]:
            with self.subTest(missing=missing):
                session = Mock(**{"get.return_value": self.answer(*ids)})
                with self.assertRaisesRegex(RequestException, f"without games {missing}"):
                    fetch_games([1, 2, 3], session)
                self.assertEqual(session.get.call_count, 5)


class TestExport(unittest.TestCase):
    """Run the command with 200 ranked games, replacing only the downloads."""

    def export(self, details: pd.DataFrame, ranked: int = 200) -> tuple[int, str, dict[str, str]]:
        """Return the exit code, the output and the exported files, which start as "old"."""
        ids = pd.RangeIndex(1, ranked + 1, name="id")
        rankings = pd.DataFrame(
            {
                "name": "Game",
                "yearpublished": 2020,
                "average": 8.0,
                "bayesaverage": 7.5,
                "usersrated": 1000,
            },
            index=ids,
        )
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.dict(os.environ, {"BGG_BEARER_TOKEN": "test"}),
            patch("main.fetch_latest_rankings", return_value=(rankings, "2026-01-05")),
            patch("main.fetch_games", return_value=details),
        ):
            files = [Path(tmp) / "games.json", Path(tmp) / "meta.json"]
            for file in files:
                file.write_text("old")
            result = CliRunner().invoke(main, ["-n", "200", "-o", str(files[0])])
            return result.exit_code, result.output, {f.name: f.read_text() for f in files}

    def details(self, count: int = 200) -> pd.DataFrame:
        game = {
            "yearpublished": 2020,
            "description": "A game",
            "complexity": 2.5,
            "playing_time": 60,
            "mechanics": ["Hand Management"],
            "bestwith": [3],
        }
        return pd.DataFrame([game] * count, index=pd.RangeIndex(1, count + 1, name="id"))

    def assert_rejected(self, message: str, *args, **kwargs):
        exit_code, output, files = self.export(*args, **kwargs)
        self.assertEqual(exit_code, 1)
        self.assertIn(message, output)
        self.assertEqual(files, {"games.json": "old", "meta.json": "old"})

    def test_few_gaps_are_published(self):
        details = self.details(count=195)
        for game_id in (1, 2, 3):
            details.at[game_id, "mechanics"] = []
            details.at[game_id, "playing_time"] = 0
        details.at[190, "complexity"] = 0
        exit_code, output, files = self.export(details)
        self.assertEqual(exit_code, 0, output)
        self.assertEqual(len(json.loads(files["games.json"])), 194)
        self.assertEqual(json.loads(files["meta.json"])["gameCount"], 194)

    def test_missing_games_change_nothing(self):
        self.assert_rejected("got 180 of 200 games", self.details(count=180))

    def test_short_rankings_change_nothing(self):
        self.assert_rejected("got 180 of 200 games", self.details(), ranked=180)

    def test_missing_top_game_changes_nothing(self):
        details = self.details()
        details.at[5, "complexity"] = 0  # scoring drops games without a complexity
        self.assert_rejected("top games [5] are missing", details)

    def test_repeated_game_changes_nothing(self):
        details = self.details()
        details = pd.concat([details, details.loc[[7]]])
        self.assert_rejected("games [7] appear more than once", details)

    def test_empty_field_changes_nothing(self):
        for field, empty in [("bestwith", []), ("description", ""), ("playing_time", 0)]:
            with self.subTest(field=field):
                details = self.details()
                details[field] = [empty] * len(details)
                self.assert_rejected(f"{field} 0%", details)


if __name__ == "__main__":
    unittest.main()
