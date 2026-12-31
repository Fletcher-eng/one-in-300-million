# Room server

Passes messages between up to 4 players in a race. It runs on the free plan of Cloudflare Workers, needs no database and stores nothing about players.

Deploy: `npm install`, then `npm run deploy`. Test on your own computer: `npm run dev`.

After deploying, give the address to the game with `wss://` in front, for example `wss://one-in-300-million-rooms.YOURNAME.workers.dev`.
If the game is on another website, add that website to `ALLOWED_ORIGINS` in `wrangler.jsonc`.

`src/room.js`, `src/rules.js` and `src/track.js` are copies of the files in `source/pvp`.
