# Steam upload procedure — Getting Even Cattier! v4.32

Valve's own pages win if anything here disagrees.
Canonical: `_playbooks/CONFORMING_TO_VALVE_PLAYBOOK.md` (adapted from Rider Of The Nine Planes).

This is **Getting Even Cattier!**. Do not paste another game's copy or AppID.

## Already built (the machine half)

| Piece | Where |
|---|---|
| Electron wrap of `live/` | `desktop/main.js` + `desktop/preload.js` |
| Crash-safe file saves (tmp + fsync + rename, `.bak`) | `%APPDATA%\Getting Even Cattier!\saves\*.json` via `live/CattierSaves.js` |
| Achievements (60) | `live/CattierAchievements.js` + `ACHIEVEMENTS.md` + `achievements/` |
| Standard gamepad, last-input hints | `live/CattierPad.js` |
| Steam depot target | `npm run dist:steam` ? `dist-desktop/win-unpacked/` |
| Portable exe (itch / jam) | `npm run dist` |
| Capsules (title + art; hero has **no words**) | `steam/assets/` |
| Gameplay screenshots, 1920?1080 | `steam/assets/screenshot_0*_1920x1080.jpg` |
| Steam Input file | `steam/input/actions.vdf` |
| Store copy / survey / EULA / privacy | this folder |

AppIDs stay **0**. Do not invent integers. Do not write 480.

## Your steps, in Valve's order

### 0. Once
1. Steamworks onboarding, $100 Steam Direct fee (starts the 30-day clock for a first title).
2. Steamworks issues the AppID. Until then, no `steam_appid.txt`.

### 1. Store checklist
1. `STORE_COPY.md` ? descriptions, tags (first tag: Shoot 'Em Up), sysreq.
2. `CONTENT_SURVEY.md` ? IARC, Germany, Indonesia, AI disclosure.
3. `EULA.md` / `PRIVACY.md` if asked.
4. Capsules from `steam/assets/` (the size is in each filename).
5. Screenshots: 9 gameplay JPGs at 1920?1080 are ready. Mark ? 4 suitable for all ages.
6. **Trailer: still a human task.** Gameplay first, HUD on ? `steam/assets/trailer_1920x1080.mp4`.
7. Price; mark the store ready for review (3?5 business days).

### 2. Auto-Cloud
- Root: `WinAppDataRoaming`
- Path: `Getting Even Cattier!/saves`
- Pattern: `*.json`

Never cloud `.tmp` / `.bak`.

### 3. Steam Input
Upload `steam/input/actions.vdf` as the default config. Until then, the Xbox template plus `CattierPad.js` reaches every verb.

### 4. Depot (the unpacked folder, not the portable exe)
```
npm run dist:steam
```
1. Put the AppID and DepotID into `app_build.vdf` and `depot_build.vdf`.
2. For local testing only, add `steam_appid.txt` next to the exe inside `win-unpacked/`.
3. Upload to a passworded beta branch. Soak it, then set it as default in App Admin.

### 5. Coming Soon, then release
Coming Soon must be live for ? 14 days. Approved titles do not ship themselves: you press Release.

### 6. Achievements
Paste `ACHIEVEMENTS.md` and upload the icons, then bridge `CATTIER_ACH.unlock` to steamworks.js.

### 7. itch stays
`python tools/release.py` still produces the lean HTML zip plus the 4-zip beat. Two payloads; do not fatten itch for Steam.

## Commands (run one heavy job at a time)
```
python tools/valve_check.py
python tools/release.py
npm run dist:steam
& (node -e "console.log(require('electron'))") tools\steam_shots.cjs
python tools/steam_capsules.py
```
KEEP-FOREVER: never delete older zips to make room.
