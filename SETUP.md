# Setup — Run Order

Everything happens in your own Google account. ~15 minutes, once. No coding needed beyond copy-paste-run.

## You will create three things
1. **The Form** — what players fill in (one submission each).
2. **The master spreadsheet** (private to you) — Responses + Results + internal Leaderboard tabs.
3. **The public leaderboard** — a separate, view-only file you share with players.

## Step 1 — Build the form
1. Go to **drive.google.com → New → More → Google Apps Script**.
2. Delete the default code, paste in **`1_build_form.gs`**.
3. Run `createWorldCupForm()`. Approve permissions the first time.
4. Open **View → Logs**. Copy the **FORM (share)** link (for players) and the **RESPONSES sheet** link (your master file).
5. Set the form to close at kickoff (do it manually in form settings, or flip it to "not accepting responses" on the day).

## Step 2 — Add scoring to the master spreadsheet
1. Open the **RESPONSES sheet** from Step 1.
2. **Extensions → Apps Script**, delete the default, paste in **`2_scoring_and_leaderboard.gs`**.
3. Run `setup()`. Approve permissions. This builds the **Results** and internal **Leaderboard** tabs and turns on auto-updating.

## Step 3 — Create the public leaderboard
1. In that same script editor, run `buildPublicLeaderboard()`.
2. **View → Logs**: copy the **PUBLIC leaderboard** link. This is the one you share with players.

## During the tournament
- Follow real results on any official source (e.g. the tournament's match centre, or search "World Cup standings").
- As each group finishes, open the master spreadsheet's **Results** tab and pick the actual 1st/2nd from the dropdowns.
- After the semis and final, fill in semifinalists, finalists, champion, and total goals in the final.
- Both leaderboards recalculate automatically.

## Which link goes to whom
| Link | Who | From |
|------|-----|------|
| Form (share) | All players | Step 1 log |
| Master spreadsheet | You only — never share | Step 1 log |
| Public leaderboard | All players | Step 3 log |

## Scoring
- Group winner **3**, runner-up **2**.
- Champion **+5** semifinal, **+5** final, **+5** title (15 max).
- Ties broken by closest guess of total goals in the final.

## Gotchas
- **Never share the master spreadsheet** — players only get the form link and the public leaderboard link.
- The form collects email + limits one response, so players must be signed in to a Google account (fine for an internal org).
- Flag emojis in team names are normalized automatically — enter results however you like.
- Update the team lists in **both** scripts if the tournament draw changes.
