# Lineup Lab | NBA Analytics

Pick five players from 18,387 NBA player-team seasons. Lock in your favorites, fill the remaining spots within budget and simulate 82 games. You can also compare players from different eras or inspect the matchup model.

![Preview of Lineup Lab · Basketball analytics](preview.png)

**[Open the source](https://github.com/endfr1/lineup-lab)** · Download the repository, extract it and open `index.html` in a recent Chrome, Firefox or Edge browser with DecompressionStream support. No account, API key, server or network connection is required after download.

## Explore

- **Lineup** · Choose players on the court, lock favorites, select a decade and optimize the remaining slots. Dynamic programming maximizes total production percentile under a fictional credit cap. A conflict branch prevents selecting two versions of one athlete.
- **Compare** · Search for any two player seasons and inspect seven metrics side by side.
- **Explorer** · Filter by team, season ending year, player, position, decade and minimum games. The first 100 ranked results are displayed.
- **Matchup** · Compare historical teams using season-average pregame Elo and home advantage.
- **Season** · Generate a seeded 82-game schedule, split evenly between home and away, and estimate the distribution of wins over 1,000 trials.
- **Method** · Review all rating assumptions, the model equation and limitations.

## Evaluation

The Python pipeline fits a logistic regression with pregame Elo difference and an intercept for home advantage. One row per home game, NBA regular season only. No final scores or postgame ratings enter the predictors.

| Training | Holdout | Accuracy | Always pick home | Brier score |
|---|---|---|---|---|
| 1980–2010, 33,717 games | 2011–2015, 5,903 games | 67.07% | 59.17% | 0.206 |

These scores apply to historical games with actual pregame ratings. Season-average matchups and the illustrative fantasy Elo conversion are separate scenarios. Neither has been validated as a real forecast. Role coverage measures statistical balance, not observed player chemistry.

## Reproduce

Run `python pipeline.py` with Python 3.10+ to download the two sources, process season percentiles in SQLite, train the regression and rebuild the gzip-packed data in stats.js. Run `node test.js` with Node 18+ to check the data, constraints and reproducibility. All tools use standard libraries.

## Sources

Player data from [CSE 151A](https://github.com/cse151a-nba-project/data) via [Era Draft](https://github.com/endfr1/era-draft-82-0). At least 20 games per team stint, 1973–74 through partial 2023–24. Trades can produce separate stints. Missing turnovers count as zero. Season years use the ending year. Historical box scores are rounded and era-dependent.

Game data from [FiveThirtyEight NBA Elo](https://github.com/fivethirtyeight/data/tree/master/nba-elo) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This project filters games, averages ratings and derives regression coefficients. Third-party data and marks belong to their respective owners. Independent educational project with no NBA affiliation.
