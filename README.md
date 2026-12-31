# One in 300 Million

A 3D horror race inside the human body. You are one sperm cell in a swarm of 300 million, trying to reach the egg through seven layers while the immune system hunts you.

**Play:** https://fletcher-eng.github.io/one-in-300-million/

## Controls

| Action | Phone | Laptop |
| --- | --- | --- |
| Steer | Push your thumb the way you want to go | Arrow keys |
| Sprint | Hold Sprint | Hold Space |
| Look back | Hold Look back | Hold Q |
| Break the egg | Tap fast | Hammer Space |
| Throw an item | Throw button | E |

## Race others

Up to 4 swimmers on the same track, with bots in the empty places. Grab the floating capsules and throw what is inside: a mucus bomb slows a rival, an acid cloud burns the track, a scent tag sends the hunters after them. If you die you come back as a white blood cell. Land the killing bite on a racer and you swap places. First to break the egg wins.

Bot races work right away. Two friends can play without a server: take turns on one device, or send a link that lets a friend race your ghost. Online rooms need the small server in the `server` folder, which runs on the free plan of Cloudflare Workers:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Fletcher-eng/one-in-300-million/tree/main/server)

Rooms open with a 4 letter code. Names come from a list, there is no chat, and nothing about players is stored.

## Files

The game is `index.html` and racing is `pvp.js`. The sounds in `sounds.js` are free CC0 recordings, credited in `source/sounds/CREDITS.md`. The fonts in `fonts.js` are Spectral and Commissioner, under the SIL Open Font License. The 3D cartoon life at the end is `life.js`, which loads while you swim. Built with Three.js.

The `source` folder has the scripts that sculpt the models in Blender and animate them.
