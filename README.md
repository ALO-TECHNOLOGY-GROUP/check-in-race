# Check In Race

A monthly attendance race for our department. Everyone taps **Check in** when they arrive.
The earlier you check in, the more points you earn, and your avatar moves along the track.

## Rules (set in `src/app/core/scoring.ts`, `DEFAULT_SETTINGS`)

| Arrival     | Points |
| ----------- | ------ |
| by 8:30     | +100   |
| 8:31 – 8:35 | +80    |
| 8:36 – 8:40 | +60    |
| 8:41 – 8:45 | +40    |
| 8:46 – 8:50 | +20    |
| later       | +0     |

- One race per month: it starts on the 1st and ends at 23:59 on the last day. Everyone starts at 0.
- One check-in per person per race day. Race days are Mon–Fri by default.
- The finish line is the end of the month. A racer who is on time every race day reaches it.
- When a month ends, its final ranking is archived under **History**. The new race then starts at zero automatically.

## How it works: one shared JSON object in Firebase

Everything runs in the browser; there is no server of our own. All data (team, check-ins,
archived months) is one JSON object at `/race` in the Firebase Realtime Database of the
`check-in-race-alo` project. Every device reads and writes it directly over Firebase's web API
(`src/app/core/data-store.ts`): no SDK, no login, no key. Open screens hear about changes live.

- Anyone with the site can read and write `/race`, nothing else (`database.rules.json`). Deploy
  rule changes with `firebase deploy --only database`.
- Saves send only what changed (one check-in, one avatar), so two people checking in at once
  both land.
- **The team lives in the code:** `TEAM` in `src/app/core/seed-data.ts` (Max, Sai, Ta, Top, Tiger).
  To add someone, add a line with the next unused id and push; everyone sees them after the deploy.
  To take someone out of the race but keep them in History, set `active: false`. Never reuse an id.
- `src/app/core/race-api.ts` scores check-ins by the office clock (`Asia/Vientiane`, set in
  `seed-data.ts`), ranks racers, and archives each finished month.
- No logins, no PINs, no admins. Tap your name, then **Check in**.
- Anyone can pick an avatar for anyone on the **Team** page (tap the avatar): 136 medieval-fantasy
  and eastern martial-arts icons from [game-icons.net](https://game-icons.net) (CC BY 3.0, credits
  in `public/avatars/CREDITS.txt`). The list is `src/app/shared/avatar-catalog.ts`.

## Run it locally

Needs Node 24.

```bash
npm install
npm start          # http://localhost:4200
npm test -- --watch=false
npm run build      # static files in dist/check-in-race, host them anywhere
```
