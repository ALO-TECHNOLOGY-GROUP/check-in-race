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

## How it works: one shared JSON file

Everything runs in the browser; there is no server. All data (team, rules, check-ins, archived
months) is one JSON object in `data.json` in the private repo
`ALO-TECHNOLOGY-GROUP/check-in-race-data`. Every device reads that file and saves it back through
GitHub (`src/app/core/data-store.ts`), so everyone sees the same scoreboard. Each save is a commit.

- **Connecting a device:** the app needs a GitHub key that can edit only that data repo. Share the
  join link `https://alo-technology-group.github.io/check-in-race/#key=<key>` in the team chat;
  opening it once connects that device. Never commit the key: GitHub cancels keys it finds in
  public code. A device without the key shows a banner and keeps its own copy in `localStorage`.
- **Making the key:** GitHub → Settings → Developer settings → Fine-grained tokens → Generate.
  Repository access: only `check-in-race-data`. Permissions: Contents → Read and write.
- The starting data is in `src/app/core/seed-data.ts`: the team of four, **Max, Sai, Ta and Top**.
- `src/app/core/race-api.ts` scores check-ins by the office clock (`Asia/Vientiane`, set in
  `seed-data.ts`), ranks racers, and archives each finished month. Other devices see a check-in
  within about 20 seconds.
- No logins, no PINs, no admins: anyone can do anything. Tap your name, then **Check in**. Anyone
  can add, rename or remove people on the **Team** page.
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
