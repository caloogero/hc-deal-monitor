# Deal Ledger

A links-first healthcare M&A feed. Static site: no build step, no database.

```
index.html                     the whole UI (feed, leaderboards, compare, watchlist, Cmd-K), black terminal theme with a light toggle
data/deals.json                the published deals. Edit this file to add or fix deals.
data/inbox.json                candidate headlines collected automatically. Review, then promote.
scripts/update-deals.mjs       reads RSS feeds into the inbox (never touches deals.json)
scripts/validate.mjs           checks deals.json for mistakes
.github/workflows/update-inbox.yml   runs the update script daily
```

## Deploy on Vercel

1. Upload everything in this folder to a GitHub repo (the files must sit at the repo root, with `index.html` at the top level).
2. In Vercel: Create New, Project, Import the repo.
3. Framework Preset: **Other**. Leave build and output settings empty. Deploy.

Every commit to the repo redeploys the site.

## Run it locally

```
npx serve .
```

Open the address it prints. Opening `index.html` by double-click will not work, because the page loads `data/deals.json` with `fetch`.

## Add a deal

1. Open `data/inbox.json` on GitHub and find a headline worth tracking.
2. Open `data/deals.json`, copy an existing entry, and fill it in from the source article.
3. Delete the item from the inbox (optional, it will not come back, because its URL is already known once it is in deals.json).
4. Commit. Vercel redeploys within a minute.

### Deal fields

| Field | Notes |
|---|---|
| `id` | Short unique slug, e.g. `"surgery-partners"` |
| `date` | `YYYY-MM-DD`, the date the source reported it |
| `buyer` | Full buyer name as written in the source |
| `acq` | Short buyer name used in leaderboards, e.g. `"CD&R"` |
| `target` | Company or asset being bought |
| `sector` | `Providers`, `Payers`, `Health IT`, `Medtech`, `Biopharma`, or add your own |
| `type` | `Acquisition`, `Take-private`, `Joint venture`, `Carve-out`, `Asset purchase`, `Affiliation`, ... |
| `status` | `Pending`, `Closed`, or `LOI` |
| `value` | Number in **$ millions** (`6000` = $6B), or `null` if undisclosed |
| `close` | Expected or actual close, free text |
| `title`, `summary` | Write these in your own words |
| `source`, `url` | Where it was reported, with a link |
| `tags` | Array of short labels |

Run `node scripts/validate.mjs` before committing to catch typos.

## The daily inbox job

The GitHub Action in `.github/workflows/update-inbox.yml` runs `scripts/update-deals.mjs` every day and commits any new candidates to `data/inbox.json`. You can also run it by hand from the repo's Actions tab.

- Edit the `FEEDS` list at the top of the script. **Check that each feed URL opens in your browser first**, and put your real contact email in the User-Agent line.
- The job needs "Read and write permissions" for workflows: repo Settings, Actions, General, Workflow permissions.
- It only collects headlines that mention words like acquire, merger, or definitive agreement. Values, sectors and buyers are **not** extracted, on purpose: those need a human check.

## Ideas for later

- Show the inbox inside the page as a "To review" tab.
- Add SEC EDGAR filings as a second source.
- Use the Claude API to draft a deal entry from an inbox item, with you approving it.
