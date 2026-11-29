"""Unit tests for BGG data pipeline parsing and Goldilocks scoring."""

import unittest
from xml.etree import ElementTree as ET

import pandas as pd

from main import add_goldilocks_scores, parse_game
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


if __name__ == "__main__":
    unittest.main()
