# EO3 HD Party Builder

An unofficial party planner for *Etrian Odyssey III HD*. Plan five explorers with their class, subclass, level, retirement bonus and skill points, then see the whole party's buffs, debuffs, actives and coverage in one place.

**Use it:** https://westonchan.github.io/eo3-hd-party-builder/

## Features

- Formation with front and back rows, up to three per row
- Skill trees for all 12 classes plus the common skills. Click a pip to set a level; raising a skill raises its prerequisites, and lowering one drops skills that no longer qualify
- Hover (or tap) any skill for a card with its description, notes, requirements, target and damage types
- SP counter that shows the level you need when a build goes over budget
- Party overview as compact skill chips, grouped by type (debuffs, healing, attacks, ailments, guards, summons, utility, field, passives) or by member
- Buff targets: pick which ally or row each buff goes to, and each party card shows the buffs landing on that member
- Coverage chips for damage types, binds, ailments and support roles. Hover one to see who provides it, click it to filter
- Build codes for sharing a party, a plain-text export, and your party is remembered in your browser

## Rules used

- Total SP is level + 2, plus a retirement bonus of 4 to 10, plus 5 once a subclass is assigned
- A subclass gets its whole skill tree at full levels, except the subclass's class skill. Yggdroid can't be taken as a subclass. (Halved subclass levels arrived in later games, not EO3.)

## Known gaps

- No per-level numbers such as TP cost, power % or body part. The wiki doesn't list them, and the only source found with HD numbers isn't licensed for reuse.
- Five skills have unconfirmed max levels: White Flame, Charge, Overwatch, Vigilance and Tonsou Jutsu. The wiki notes no cap, so the page allows 10, but another skill sim lists 5. Each one is flagged in its skill notes.
- The Buff, Debuff, Attack and other roles, targets, damage types and coverage are this project's own reading of each skill, not game data.

## Run it locally

Open `index.html` in a browser. There is no build step for the page itself.

## Rebuild the data

```sh
node scripts/build-data.js   # data/wiki/*.wiki + scripts/role-tags.js -> data/skills.json, data/skills.js
node scripts/test.js         # checks the rules and renders every view against a stub DOM
```

Role tags live in `scripts/role-tags.js`; notes on individual skills live in `data/overrides.json`.

## License

- Code (`index.html`, `scripts/`): MIT. See [LICENSE](LICENSE).
- Skill data (`data/`): adapted from the [Etrian Odyssey Wiki](https://etrian.fandom.com/wiki/Classes_(Etrian_Odyssey_III)) and shared under CC BY-SA 3.0. See [data/LICENSE.md](data/LICENSE.md).
- *Etrian Odyssey* belongs to Atlus and SEGA. This is an unofficial fan project with no connection to them.
