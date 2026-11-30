// lib.rs - Getting Even Cattier! v3.56: Dog Star ace callsigns; v3.94: Wolf Moon pack callsigns.
// TECHNIQUE: wasm-bindgen string return - the callsign is composed in Rust and handed to JS as a real String, which is the job the raw-integer kernels cannot do.
// TECHNIQUE: seeded xorshift table pick - one u32 seed per ace selects name, number and handle, so a pilot's callsign is stable for the whole engagement and identical in the JS twin.
// TECHNIQUE: kennel tag checksum - a second stream (seed ^ 0xC0FFEE) gives the ace a K9 registry tag shown under the boss WARNING banner.
// The JS twin is live/CattierPolyglot.js (callsignTwin / kennelTagTwin / wolfCallsignTwin).
use wasm_bindgen::prelude::*;

const PREFIX: [&str; 16] = [
    "REX", "FIDO", "SPOT", "DUKE", "BISCUIT", "ROVER", "BRUNO", "MAX",
    "PEPPER", "ZEUS", "BINGO", "SCOUT", "MOOSE", "WAFFLES", "TANK", "COOKIE",
];
const HANDLE: [&str; 12] = [
    "THE SNIFFER", "GOODBOY", "TAILSPIN", "SQUEAKS", "FETCHMASTER", "WAGGLES",
    "IRONPAW", "DROOL", "HOWLER", "BARKSTAR", "SIT-STAY", "ZOOMIES",
];

const WOLF: [&str; 12] = [
    "LUPA", "FANG", "GREYMANE", "SKOLL", "HATI", "AKELA",
    "RAKSHA", "LOBO", "SHADOW", "TUNDRA", "ASH", "NIGHTPAW",
];
const RANK: [&str; 8] = ["ALPHA", "BETA", "SCOUT", "HUNTER", "TRACKER", "HOWLER", "RUNT", "ELDER"];

fn xs(mut s: u32) -> u32 {
    s ^= s << 13;
    s ^= s >> 17;
    s ^= s << 5;
    s
}

#[wasm_bindgen]
pub fn callsign(seed: u32) -> String {
    let mut s = seed ^ 0x9E37_79B9;
    if s == 0 {
        s = 1;
    }
    s = xs(s);
    let p = PREFIX[(s % 16) as usize];
    s = xs(s);
    let h = HANDLE[(s % 12) as usize];
    s = xs(s);
    let n = 2 + s % 98;
    format!("{}-{} \"{}\"", p, n, h)
}

#[wasm_bindgen]
pub fn kennel_tag(seed: u32) -> String {
    let mut s = seed ^ 0x00C0_FFEE;
    if s == 0 {
        s = 1;
    }
    s = xs(xs(s));
    format!("K9-{}", 1000 + s % 9000)
}

#[wasm_bindgen]
pub fn wolf_callsign(seed: u32) -> String {
    let mut s = seed ^ 0x0F00_D1E5;
    if s == 0 {
        s = 1;
    }
    s = xs(s);
    let r = RANK[(s % 8) as usize];
    s = xs(s);
    let w = WOLF[(s % 12) as usize];
    s = xs(s);
    format!("{} {}-{}", r, w, 1 + s % 9)
}

#[wasm_bindgen]
pub fn callsign_version() -> u32 {
    394
}
