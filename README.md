# Final Harvest

Scores a finished game of Agricola together. The host (who has an account) starts a game and picks how many players;
everyone else scans its QR code and fills in their farm on their own phone, with no account. When every score is in,
the results show up on every phone. The host can enter scores for players without a phone, and keeps a history of
their games.

```
server/   Lightning Server (Kotlin): accounts, games and scores. Mongo.
web/      React + Vite app. src/api.ts is generated; don't edit it by hand.
```

## Running locally

```bash
# Server on http://localhost:8086 (embedded Mongo on port 8007; data in server/local/)
cd server && ./gradlew server:serve

# Web app on http://localhost:8919 (proxies /api to the server)
cd web && npm install && npm run dev
```

Email is `console`, so sign in with any address and copy the code from the server's output.

To play with real phones, open the app at your computer's network address (`http://<computer-ip>:8919`) rather than
`localhost`: the QR code points at whatever address you opened.

After changing server endpoints or models, regenerate the SDK while the server runs: `cd web && npm run generate-sdk`.

Tests: `cd server && ./gradlew server:test` and `cd web && npm test`.

## How games work

- **Scores** store the counts from the score pad (`ScoreSheet`), not points. The web app turns them into points in
  `web/src/scoring.ts`, the only copy of Agricola's scoring rules.
- **Who sees what:** until every score is in, other players see only who has entered. Each player's own sheet is
  visible to the device that entered it (by an edit key kept in that browser's localStorage) and to the host.
- **Who can edit:** the device that entered a score, and the host, any time, including after the reveal. Only the
  host can remove a score, change the player count, or delete the game.
- **Live updates:** the game page polls every 3 seconds while it's visible.

## Deploying

Everything personal to Wesley's deployment lives in `server/.../deploy/WesleyDeployment.kt` and the two
`terraform/wesley` folders (`server/server/terraform/wesley`, generated, and `web/terraform/wesley`).

Server (Lambda, Mongo Atlas free tier, SES email, DynamoDB cache) at `api.finalharvest.a.wesleyedwards.xyz`:

1. Run `WesleyDeployment.EditSettings.main` to create or edit the encrypted `server/wesley-aws-settings` (put its
   password in `server/local.properties` as `DEPLOYMENT_SETTINGS_KEY`). It holds `admins`, who get the Root role.
2. Run `WesleyDeployment.Deploy.main`.

Web app (S3 + CloudFront) at `finalharvest.a.wesleyedwards.xyz`: `cd web && npm run deploy`. A built app talks to the
deployed server; set `VITE_API_URL` to point it elsewhere.

Anyone can sign up: logging in with a new email makes an account.
