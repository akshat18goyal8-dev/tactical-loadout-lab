# TACTICAL LOADOUT LAB

A responsive VALORANT gaming companion platform built with **React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons**, live **valorant-api.com** data syncing, and optional **Supabase Realtime** community services.

## Four Core Modules

1. **Gamble & Roulette (Virtual Credits Only)**
   - Solo, Duo, Trio, and Five-Stack agent roulettes (no 4-player mode; Solo/Duo/Trio include an optional 5-agent team generator).
   - Five-Stack locking, partial reroll, full reroll, and live team composition analysis.
   - AI Loadout Generator (`ECO`, `BALANCED`, `FULL` strategies strictly capped to available budget, accounting for owned weapons, shields, abilities, round type, and ultimate readiness).
   - Blind Challenge mode (credits-only input).
   - Random Round Roulette (Custom & Full Random with individual parameter locking and mandatory map-specific site validation).
   - Ability Challenge (respects ability costs, charges, and ultimate point requirements).
   - Challenge History & Favourite Agents/Weapons saved in browser `localStorage`.

2. **Valorant Lab**
   - **Agent Academy**: All playable agents grouped by role with Beginner, Intermediate, and Advanced tutorials.
   - **Ability Lab**: Searchable ability breakdown covering how, when, where, and what to combine.
   - **Tactical Lineup Library**: Filterable verified lineups with minimap trajectories + community submission (clearly distinguishing verified vs unverified community entries).
   - **Map Strategies**: Full artwork, interactive minimap callouts, valid sites, mechanics, attacker/defender routes, executions, retakes, and post-plant guides.
   - **Team Composition & Synergy**: Manual 5-agent builder with role analysis, synergy combinations, and per-map/per-site plans.
   - **Weapon Lab**: All standard firearms, damage falloff, stats, search, and side-by-side comparison.
   - **New Agent Learning**: Dedicated spotlight for newly released agents synced from the central database.

3. **Valorant News**
   - 11 structured categories (Official News, Patch Notes, New Agents, Buffs/Nerfs, Weapon Changes, Map Updates, Bugs & Fixes, Known Issues, Unconfirmed Leaks clearly labeled, Esports, Competitive Updates).

4. **Community (Supabase Realtime)**
   - Player Profile cards (optional Riot ID & tagline, never requesting passwords).
   - Public, Recruitment, and Private Chatrooms with real-time messaging, anti-spam validation, rate limiting, block, and report controls.
   - Find Teammates directory (Solo, Duo, Trio, Five-Stack + region, rank, agent, play style, and language filters).
   - Displays an honest configuration notice instead of fake chat activity if Supabase is not configured.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full GitHub Pages and Supabase setup instructions.
