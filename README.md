# CONTRA: VANGUARD — Operation Galuga (2633 AD)

[![Live Demo](https://img.shields.io/badge/Play%20Live-cntra.vercel.app-e63946?style=for-the-badge)](https://cntra.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-f5b700?style=for-the-badge)](./LICENSE)
[![Multiplayer](https://img.shields.io/badge/Co--op-2P%20Local%20%26%20WebRTC%20Online-00e5ff?style=for-the-badge)](https://cntra.vercel.app)

> **What is this repo?**  
> **Contra: Vanguard** is a modern, next-generation **2-Player Co-op Run-and-Gun** web game inspired by the classic *Contra* storyline—rebuilt from scratch with HTML5 Canvas, procedural WebAudio synthwave music/SFX, an interactive 10-sector Galuga Island tactical map, and **zero-install browser multiplayer** (Local 2P, Online WebRTC P2P Room Codes, and Solo + AI Wingman).

Play immediately in your browser: **[https://cntra.vercel.app](https://cntra.vercel.app)**

---

## Key Features

- **3 Game Modes**
  - **2P Local Co-op**: Same-screen co-op for **Vanguard-1 (Bill Rizer)** and **Vanguard-2 (Lance Bean)** with shared dynamic camera, keyboard/mouse, and automatic Gamepad API support.
  - **2P Online Co-op (Serverless WebRTC P2P)**: Create a 4-character Room Code on `cntra.vercel.app` and share it with a friend to play online with no local server required (falls back to local WebSocket relay when running `server.js` locally).
  - **Solo + AI Wingman**: Play solo alongside an autonomous AI partner.
- **10-Level Galuga Archipelago Campaign**
  1. **Sector 01 — Galuga Jungle Drop** (Boss: *Iron Bastion Wall*)
  2. **Sector 02 — Waterfall Ascent** (Boss: *Goliath-X Hydro-Mech*)
  3. **Sector 03 — Outer Base Breach** (Boss: *Aegis Core*)
  4. **Sector 04 — Snowfield Outpost** (Boss: *Frostbite Walker*)
  5. **Sector 05 — Energy Zone Reactor** (Boss: *Reactor Sentinel*)
  6. **Sector 06 — Hangar & Skybridge** (Boss: *Valkyrie Red Gunship*)
  7. **Sector 07 — Subterranean Lab** (Boss: *Chimera-07 Bio-Warden*)
  8. **Sector 08 — Alien Hive Approach** (Boss: *Hive Queen Larva*)
  9. **Sector 09 — Red Falcon Citadel** (Boss: *Shadow Commander*)
  10. **Sector 10 — Heart of Red Falcon** (Boss: *Red Falcon Overmind*)
- **Modern, Approachable Combat & UX**
  - Segmented **HP + regenerating Shield**, **i-frame Dash**, **1.5s Co-op Proximity Revive**, and **Smart Auto-Aim Assist** (toggleable).
  - Classic Contra animations: running stride, **mid-air tucked somersault spin**, **prone/crouch** (`S` / `Down`) to duck under projectiles, and 8-way aiming.
  - **5 Iconic Weapons + Overdrive**: *Pulse Rifle (`M`)*, *Spread Gun (`S`)*, *Laser Beam (`L`)*, *Homing Missiles (`H`)*, *Plasma Flame (`F`)*, plus a chargeable **Overdrive** burst.
  - **Procedural WebAudio Engine**: Synthesized weapon SFX, explosions, boss alarms, and a 132 BPM synthwave soundtrack—zero external audio assets.

---

## Controls

| Action | Player 1 (Bill) | Player 2 (Lance) | Gamepad |
| :--- | :--- | :--- | :--- |
| **Move / Aim** | `W` `A` `S` `D` | `Arrow Keys` | Left Stick / D-Pad |
| **Prone / Duck** | `S` | `Arrow Down` | Down |
| **Jump (Somersault)** | `Space` / `W` | `Enter` / `Arrow Up` | `A` / Cross |
| **Shoot** | `F` / `Left Click` | `K` / `/` | `X` / Right Trigger |
| **Dash (i-frames)** | `G` / `Shift` | `L` / `.` | `B` / Circle |
| **Overdrive** | `Q` / `Right Click` | `;` / `'` | `Y` / Triangle |
| **Pause / Settings** | `Esc` | `Esc` | `Start` |

---

## What's Inside the Repo

```text
├── public/
│   ├── index.html          # Game shell, Contra title screen, Galuga Island SVG map & HUD
│   ├── css/style.css       # Military steel-plate & crimson/gold Contra UI styling
│   └── js/
│       ├── main.js         # InputManager (Keyboard/Mouse/Gamepad) & NetworkClient (WebRTC P2P + WS)
│       ├── engine.js       # 60fps Canvas loop, 2P camera, procedural textures & biome rendering
│       ├── entities.js     # Bill & Lance commandos, 7 enemy classes, 10 bosses, weapons & particles
│       ├── levels.js       # 10 handcrafted Galuga Archipelago sectors & weapon definitions
│       ├── ui.js           # Campaign Holo-Map, Mission Briefing, Live HUD & Settings
│       └── audio.js        # Procedural WebAudio SFX & 132 BPM synthwave sequencer
├── api/health.js           # Serverless health endpoint
├── server.js               # Optional local HTTP + WebSocket 2P room relay server
├── vercel.json             # Vercel static deployment config (serves public/)
└── LICENSE                 # MIT License
```

---

## Running Locally (Optional)

You can play online anytime at **[https://cntra.vercel.app](https://cntra.vercel.app)**, or run locally with Node.js:

```bash
git clone https://github.com/shubhransh-gupta/cntra.git
cd cntra
npm install
npm start
# Open http://localhost:3000
```

---

## License

Licensed under the [MIT License](./LICENSE).
