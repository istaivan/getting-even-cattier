# Content survey answers ? Getting Even Cattier!

Use these on Steamworks Content Survey / IARC. Not legal advice.

- Violence: cartoon combat between spaceships flown by cats and dogs. Things explode into sparks. No blood, no gore, no real-world military.
- Language: none objectionable.
- Nudity / sexual content: none.
- Substances: none. The "Catnip Bonus Run" is a treat-catching stage; nothing is depicted as a drug.
- Gambling: none.
- User-generated content: none.
- Online: none. No accounts, no chat, no ads. The build makes zero network requests; the release smoke proves it.
- Purchases: none in-game.

Generative AI (Steamworks Content Survey):

- Pre-generated: **yes, visual.** Some sprites and backdrops were made with an AI-assisted game builder (Rosebud) during development and then edited. Encore II terrain bases come from the DPS Polyasset tool's **algorithmic** stills (voronoi, plasma, automata, phyllotaxis): procedural math, not a model. Encore III terrain bases (sectors 65-78) are also Polyasset algorithmic stills; Encore III craft, bosses and ground targets are procedural canvas art in authored code, and the route chart, pilot callsigns and sector rules are computed by authored C, Zig and Rust compiled to WebAssembly. Encore IV (sectors 79-92) follows the same rules: Polyasset algorithmic terrain bases, procedural canvas craft, and wolf-pack formations computed by authored Go (TinyGo) compiled to WebAssembly. Encore V (sectors 93-106) adds Polyasset algorithmic terrain bases, procedural canvas craft, and infall spirals and gravity wells computed by hand-written WebAssembly text (WAT). Most Encore II craft are procedural canvas art in authored code. Music is original (Douglas P. Stoothoff). No generated voice.
- Live-generated: **no.** Nothing calls a generator at runtime. Rosebud vendor scripts ship offline and make no network calls.
- Store-page disclosure text (paste once the AppID exists):
  "Some visual assets were generated with AI tools during development and then edited. The game does not generate content during play."
- Do **not** put that paragraph on the splash screen. It belongs in the survey and the Steamworks store field only.

Age ratings: complete IARC in Steamworks. Germany and Indonesia have their own paths. Do not print a guessed rating on any capsule.

Expected: general audience, cartoon combat. Let the questionnaire decide.
