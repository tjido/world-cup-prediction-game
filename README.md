# World Cup Prediction Game ⚽🌍

A free, no-code-required office prediction game for the FIFA World Cup, built entirely on Google Forms + Sheets + Apps Script. No money, no apps, no third-party services. Players make predictions in a form; a live leaderboard ranks them automatically as results come in.

## How it works
1. A **Google Form** collects each player's predictions: overall champion, a winner and runner-up for all 12 groups, and a tiebreaker.
2. Responses land in a **private master spreadsheet**.
3. The organizer types actual match results into a **Results** tab.
4. An **Apps Script** scores everyone and pushes standings to a **public, view-only leaderboard**.

## Scoring
- Correct group winner: **3 points**
- Correct group runner-up: **2 points**
- Champion, paid in stages as they advance: **+5** semifinal, **+5** final, **+5** title (**15 max**)
- Ties broken by the closest guess of total goals in the final.

The staged champion points are the design's whole point: they keep players who had a rough group stage in contention right up to the final, because a champion on a deep run can erase a bad start.

## Files
| File | What it is |
|------|-----------|
| `1_build_form.gs` | Apps Script that builds the Google Form + responses sheet |
| `2_scoring_and_leaderboard.gs` | Apps Script that scores responses and builds both leaderboards |
| `SETUP.md` | Step-by-step run order |
| `announcement_template.md` | Copy-paste invite for your players (placeholders to fill) |

## Quick start
See **[SETUP.md](SETUP.md)**. In short: run `createWorldCupForm()`, then `setup()`, then `buildPublicLeaderboard()`, each in Google Apps Script, copying links from the execution log as you go.

## Customizing
- **Team lists:** update the `GROUPS` object in *both* `.gs` files if the draw changes.
- **Points:** edit the `W_FIRST / W_SECOND / W_SEMI / W_FINAL / W_TITLE` values in `2_scoring_and_leaderboard.gs`.
- **Colours:** edit the `THEME_*` values in `2_scoring_and_leaderboard.gs`.
- **Gambling-support note:** the form and announcement include a placeholder — add a helpline for your region before sending.

## Notes & limitations
- Players must be signed in to a Google account (the form collects email and limits one response each).
- The script doesn't pull live scores; the organizer enters results manually. This is intentional — it keeps the game dependency-free and dispute-free.
- Tested logic; provided as-is, no warranty. Check it against your own tournament draw before launch.

## License
MIT — see [LICENSE](LICENSE). Free to use, modify, and share.
