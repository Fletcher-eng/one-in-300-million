# One in 300 Million: PvP design and contract

Browser game, made by a 15 year old, played by school friends on phones and weak laptops. Up to 4 swimmers race the same tunnel, throw things at each other, and fight over the egg. Killed players are never out: they return as white blood cells who hunt the racers. Bots fill empty places. It must be fun within 10 seconds and fair enough that skill wins most of the time.

## The race
* Everyone swims the same seeded track (`track.js`). 1890 units, about 75 to 85 seconds.
* The big follower behind the pack moves on the race clock (`followAt`). If it reaches you, you die.
* **Capsules** come in gates of three. Touch one to get one random item. You hold one item. Odds depend on place (`rollItem`).
* **Throwing** is one button, no aiming: the target is the nearest racer ahead. If you lead, it goes to the nearest racer behind.
  * Mucus bomb: arcs to where the target will be, a ring shows where it lands for the whole flight, so a quick swerve dodges it. Anyone inside at landing is slowed and gets goo on screen.
  * Acid cloud: thrown ahead of the target, or dropped behind when you lead. It stays 8 seconds and burns anyone, even you.
  * Scent tag: sticks to the target. For 7 seconds they can't hide, hunters are faster and see them glow. Swim inside the swarm for 1.3 seconds to rub it off.
* **Death** (acid, strands, cells, follower, wrong fork): you become a **white blood cell**.
* **Hunter mode:** you appear 62 units ahead of the leading racer, facing the pack, drifting slowly forward. Steer to line up, press the button to lunge back at them. A bite does 45% damage. If your bite kills a racer you **swap**: you are reborn as a swimmer where they were, and they become the hunter. Miss them all and you burrow and pop up ahead again.
* **Egg:** all living racers drill side by side (`EGGFIGHT.slots`). First to 100% wins. Hunters tap to charge a bite that knocks 12% off the leader's drilling.
* If every racer is dead the furthest swimmer wins. Races end at 200 s at the latest.
* Bots: easy, normal, hard. They play by the same rules, react with human delays and never cheat on speed.

## Safety
No typing anywhere except the 4 letter room code. Names and emotes come from fixed lists. No chat, no accounts, no personal data, nothing stored on the server, players never see each other's internet address. Rooms are private by code; no public matchmaking.

## Files (plain ES modules; the lead bundles them, stripping import and export lines, so: named exports only, one import per line, no name clashes between files, no default exports)
| File | Owner | What |
|---|---|---|
| `track.js`, `rules.js`, `hooks.py`, `base.html`, `game.html`, `bundle.py`, `DESIGN.md` | lead | do not edit, ask in your report |
| `room.js`, `net.js`, `server/`, `test/room*.mjs` | net | the referee and the connection |
| `bots.js`, `test/bots*.mjs` | bots | bot brains and balance simulation |
| `race.js` | race | everything inside the 3D race |
| `ui.js`, `ui.css` | ui | menus, lobby, race HUD, results |
Work only in `/home/claude/pvp`, only on your files. No git, no publishing, nothing in the background. The machine has 2 slow cores shared by four workers.

## The referee: `room.js`
`export class Room{constructor({now,send,random})}`: pure logic with no timers, no network, no browser. `now()` ms, `send(id,msg)` delivers to one player, `random()` 0..1. Methods: `join(id,msg)`, `leave(id)`, `message(id,msg)`, `tick()` (called about 5 times a second). The same class runs in the Cloudflare server and inside the page for bot only races, so offline and online behave the same.
It never trusts a client: validate every type and range, ignore nonsense, limit rates, never throw.

Player: `{id:'p1'..,name:[a,b],slot:0-3,bot:false|'easy'|'normal'|'hard',host,ready,state:'swim'|'hunt'|'gone',s,x,y,v,hp,drill,item,place}`. The first human is host; the host leaving passes it on. The host's page runs the bots.

### Client to room (all have `t`)
| Message | Meaning |
|---|---|
| `{t:'hi',v:1,name:[a,b]}` | join (first message) |
| `{t:'name',name:[a,b]}` `{t:'ready',on}` | lobby |
| `{t:'bots',n,level}` | host: number of bots to add (0 to 3, capped by free places) and level |
| `{t:'start'}` | host: everyone else must be ready |
| `{t:'p',s,x,y,v,hp,f}` | my state, 12 a second. `f` bits: 1 sprinting, 2 hidden, 4 lunging, 8 tagged |
| `{t:'take',i}` | I touched capsule i |
| `{t:'throw',to,s,x,y}` | use my item on player `to`, landing point (ignored for scent) |
| `{t:'dead',why,by}` | I died: why is acid, strand, cell, tail, fork or bite; `by` is a player id for a bite or thrown item, else null |
| `{t:'bite',to}` | hunter: my lunge touched `to` |
| `{t:'drill',d}` | at the egg, my progress 0..1, up to 10 a second |
| `{t:'gnaw'}` | hunter at egg phase: my bite meter is full |
| `{t:'emote',i}` `{t:'again'}` `{t:'ping',c}` | results and clock |
| `{t:'as',id,m}` | host only: do message m for bot `id` |

### Room to client
| Message | Meaning |
|---|---|
| `{t:'you',id,now}` then `{t:'room',code,phase,host,players,level}` | after joining, and `room` again on every lobby change |
| `{t:'no',why}` | refused: full, started, version, badcode |
| `{t:'go',seed,at,players}` | race starts at room time `at` ms (countdown runs until then) |
| `{t:'p',id,s,x,y,v,hp,f}` | another player's state, passed on at once |
| `{t:'took',i,id,kind}` | capsule i is gone (returns after 6 s, `{t:'back',i}`); only that player also uses `kind` |
| `{t:'throw',id,to,kind,s,x,y,at}` | thrown, lands at room time `at` |
| `{t:'hunter',id,why,by,s}` | that player died and is now a hunter |
| `{t:'bitten',to,by}` | `to` loses HUNTER.bite health (their page applies it and sends `dead` if it kills them) |
| `{t:'swap',id,out,s,x,y}` | hunter `id` is reborn as a swimmer there, `out` became a hunter |
| `{t:'drill',id,d}` `{t:'gnawed',to,by}` | egg fight |
| `{t:'over',winner,order,why,stats}` | why: egg, distance, time. order: ids best first. stats per id: thrown, landed, bites, deaths, best layer |
| `{t:'emote',id,i}` `{t:'left',id}` `{t:'pong',c,now}` | |
A human who leaves mid race, or is silent for 10 s, becomes a normal bot run by the host (`room` message says so) so the race stays full.

## The connection: `net.js`
`connect({code,create,name,server}) -> link` and `offline({name,bots,level}) -> link`. A link has `send(msg)`, `on(type,fn)` (type '*' for all), `id`, `now()` (room clock in ms, smoothed from pings), `close()`, `lag` in ms, and events `open`, `lost`. offline runs a Room in the page with the same messages and no delay. `server` is a wss URL; create asks for a new code.

## Bots: `bots.js`
`export class Bots{constructor({track,level,random})}` with `add(id,start)`, `remove(id)`, `hear(msg)` (every room message), `step(dt,now,world)` where world is `{t:race seconds,players:{id:{s,x,y,v,hp,state,drill,place,...}}}`, returning a list of `{id,m}` messages to send with `as`. The host's page (race.js) drives it; tests drive it without a browser.

## In the race: `race.js`
`export function startRace({link,players,me,seed,at,level,ui}) -> {stop()}`. Uses `window.Game` (see the end of game.html: the object after "everything the PvP module may touch", and every `PV.` call in the file for what a mode must provide: track, died(cause), menu(), broke(), tap(), hidden(h,near,dt), gap(s), pace(s), rival(), rivalX(), anger(), step(dt), draw(dt), hud(), won(), closed()). States: 'ready' for the countdown, 'play', 'egg', 'hunt' (camera looks back at the pack, own swimmer hidden), 'dying' with cause 'win' through `Game.winNow()`.
Calls the UI: `ui.hud({...})` about 10 times a second and `ui.say(kind,data)` for moments.

## The screens: `ui.js`
`export function initUI({Game,connect,offline,startRace})`. Finds `#pvpBtn` in the menu, shows it and owns every PvP page. Look: same as the game (Spectral 200/300 for display, Commissioner for text, bone on near black, quiet left aligned text menus with the swimming tail marker, no pill buttons, no caps labels, no emoji, no hyphens or dashes in any visible text). `ui.css` is added by the bundle.
`ui.hud({place,total,players:[{id,name,slot,s,state,drill,tagged,you}],item,hp,en,state,lunge:0..1,gnaw:0..1,behind,warn})`, `ui.say(kind,data)` with kinds: count(n), item(kind), incoming(kind), hit(kind), landed(kind,name), tagged, clean, hunter(why,name), reborn, bitten(name), layer(name), egg, winner(name), lost, back.
