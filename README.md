# EO3 HD Party Builder

An unofficial party planner for *Etrian Odyssey III HD*. Plan five explorers with their class, subclass, level, retirement bonus and skill points, then see the whole party's buffs, debuffs, actives and coverage in one place.

**Use it:** https://westonchan.github.io/eo3-hd-party-builder/

## Features

- Formation with front and back rows, up to three per row, laid out as in the game
- Skill trees for all 12 classes plus the common skills. Click a pip to set a level; raising a skill raises its prerequisites, and lowering one drops skills that no longer qualify
- Hover (or tap) any skill for a card with its per-level values (TP cost, damage, rates and so on, with your current level highlighted), scaling stat, body part, description, notes, requirements, target and damage types
- SP counter that shows the level you need when a build goes over budget
- Party overview as compact skill chips, grouped by type (debuffs, healing, attacks, ailments, guards, summons, utility, field, passives) or by member
- Buff slots: each party card has three buff slots, filled from the buffs the party has learned. Each slot shows the buff's effect at the giver's level, and a row or party buff fills a slot on everyone it reaches
- Coverage chips for damage types, binds, ailments and support roles. Hover one to see who provides it, click it to filter
- Build codes for sharing a party, a plain-text export, and your party is remembered in your browser

## Rules used

- Total SP is level + 2, plus a retirement bonus of 4 to 10, plus 5 once a subclass is assigned
- A subclass gets its whole skill tree at full levels, except the subclass's class skill. Yggdroid can't be taken as a subclass. (Halved subclass levels arrived in later games, not EO3.)
- Each explorer holds up to three buffs at once. Buffs that last for turns take a slot; guards, Knighthood, Dark Ether and the charge skills act for one turn and don't

## Notes on the data

- Skill data comes from [etrianodyssey.wiki](https://etrianodyssey.wiki/wiki/EO3/Hoplite/Skills). Three requirements that wiki lists in error (Rally Order, Eagle Eye, Izuna) follow the Fandom wiki instead; `data/overrides.json` gives the reasons.
- The Buff, Debuff, Attack and other roles, targets, damage types and coverage are this project's own reading of each skill, not game data.

## Run it locally

Open `index.html` in a browser. There is no build step for the page itself.

## Rebuild the data

```sh
node scripts/build-data.js   # data/source/*.wiki + scripts/role-tags.js -> data/skills.json, data/skills.js
node scripts/test.js         # checks the rules and renders every view against a stub DOM
```

To refresh the source pages, download the wikitext of the `EO3/<Class>/Skills` and `EO3/Common Skills` pages from etrianodyssey.wiki into `data/source/`. Role tags live in `scripts/role-tags.js`; requirement corrections live in `data/overrides.json`.

## License

- Code (`index.html`, `scripts/`): MIT. See [LICENSE](LICENSE).
- Skill data (`data/`): adapted from [etrianodyssey.wiki](https://etrianodyssey.wiki) (and, for three requirements, the Etrian Odyssey Wiki on Fandom) and shared under CC BY-SA 4.0. See [data/LICENSE.md](data/LICENSE.md).
- *Etrian Odyssey* belongs to Atlus and SEGA. This is an unofficial fan project with no connection to them.
