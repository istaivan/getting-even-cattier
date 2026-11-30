// main.zig - Getting Even Cattier! v3.56: the Dog Star route chart.
// TECHNIQUE: seeded integer random walk - the 14 Encore III stars (sectors 65-78) are laid out once per run from a seed, so every pilot gets a different sky that is still reproducible from that seed.
// TECHNIQUE: neighbour relaxation in fixed point - two in-place smoothing passes pull each star toward its neighbours' mean, so the route reads as a constellation line instead of noise.
// TECHNIQUE: squared-distance lore edges - besides the route, close non-adjacent stars are linked (integer d^2 test, no sqrt), giving the chart its constellation shape.
// The JS twin is live/CattierPolyglot.js (chartTwin). Both use u32 xorshift and
// truncating integer division, so the same seed draws the same chart in either.
const N: u32 = 14;
const MAX_EDGES: u32 = 24;

var sx: [14]i32 = [_]i32{0} ** 14;
var sy: [14]i32 = [_]i32{0} ** 14;
var smag: [14]u32 = [_]u32{0} ** 14;
var ea: [24]u32 = [_]u32{0} ** 24;
var eb: [24]u32 = [_]u32{0} ** 24;
var edge_n: u32 = 0;

fn xs(s0: u32) u32 {
    var s = s0;
    s ^= s << 13;
    s ^= s >> 17;
    s ^= s << 5;
    return s;
}

fn clampY(y: i32) i32 {
    if (y < 120) return 120;
    if (y > 880) return 880;
    return y;
}

/// Lays out the chart for `seed`. Returns the number of edges.
export fn chart_build(seed: u32) u32 {
    var s: u32 = seed ^ 0x2545F491;
    if (s == 0) s = 1;
    var y: i32 = 500;
    var i: u32 = 0;
    while (i < N) : (i += 1) {
        s = xs(s);
        const jitter: i32 = @as(i32, @intCast(s % 31)) - 15;
        sx[i] = 50 + @as(i32, @intCast(i)) * 65 + jitter;
        s = xs(s);
        y = clampY(y + @as(i32, @intCast(s % 261)) - 130);
        sy[i] = y;
        s = xs(s);
        smag[i] = 1 + s % 4;
    }
    smag[N - 1] = 6;

    var pass: u32 = 0;
    while (pass < 2) : (pass += 1) {
        var k: u32 = 1;
        while (k < N - 1) : (k += 1) {
            const avg: i32 = @divTrunc(sy[k - 1] + sy[k + 1], 2);
            sy[k] = @divTrunc(sy[k] * 3 + avg, 4);
        }
    }

    edge_n = 0;
    var r: u32 = 0;
    while (r + 1 < N) : (r += 1) {
        ea[edge_n] = r;
        eb[edge_n] = r + 1;
        edge_n += 1;
    }
    var a: u32 = 0;
    while (a < N) : (a += 1) {
        var b: u32 = a + 2;
        while (b < N) : (b += 1) {
            if (edge_n >= MAX_EDGES) return edge_n;
            const dx: i32 = sx[b] - sx[a];
            const dy: i32 = sy[b] - sy[a];
            if (dx * dx + dy * dy < 22500) {
                ea[edge_n] = a;
                eb[edge_n] = b;
                edge_n += 1;
            }
        }
    }
    return edge_n;
}

export fn chart_count() u32 {
    return N;
}
export fn chart_x(i: u32) i32 {
    if (i >= N) return 0;
    return sx[i];
}
export fn chart_y(i: u32) i32 {
    if (i >= N) return 0;
    return sy[i];
}
export fn chart_mag(i: u32) u32 {
    if (i >= N) return 0;
    return smag[i];
}
export fn chart_edges() u32 {
    return edge_n;
}
export fn chart_edge_a(k: u32) u32 {
    if (k >= edge_n) return 0;
    return ea[k];
}
export fn chart_edge_b(k: u32) u32 {
    if (k >= edge_n) return 0;
    return eb[k];
}
