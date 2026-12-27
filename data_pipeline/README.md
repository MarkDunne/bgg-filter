# BGG Data Pipeline

Fetches the latest daily BoardGameGeek rankings from [`beefsack/bgg-ranking-historicals`](https://github.com/beefsack/bgg-ranking-historicals), enriches the top 1,000 games via the BGG XML API2, computes iterative Pareto Goldilocks Scores, and writes `frontend/src/data/games.json` and `frontend/src/data/meta.json`.

A run fails and leaves both files as they were if:

- BGG still leaves out a requested game, or can't be reached, after five attempts
- a game is listed more than once
- one of the top 100 games is missing, or more than 5% of all games are
- a field is empty in more than 5% of the games

## Setup

1. Generate an application token at https://boardgamegeek.com/applications
2. Add `BGG_BEARER_TOKEN=...` to `data_pipeline/.env` (locally) and to the repository's GitHub Actions secrets (`BGG_BEARER_TOKEN`) for automated weekly refreshes.

## Commands

```bash
# Run unit tests
just test

# Refresh top 1,000 games
just refresh
```
