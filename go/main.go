// main.go - Getting Even Cattier! v3.94: Wolf Moon pack formations (Go, TinyGo -> Wasm).
// TECHNIQUE: integer-only geometry - six pack shapes (vee, wedge, crescent, pincer, ring, echelon) are laid out with a 16-step fixed-point cosine table, so the Wasm and its JS twin agree to the pixel with no float drift.
// TECHNIQUE: seeded xorshift32 jitter - every wolf gets a small per-slot wobble drawn from the run seed, so packs look hand-flown yet replay exactly from that seed.
// TECHNIQUE: flat export surface - pack_build fills a fixed slot table once and pack_x / pack_y read it back, so no strings or slices cross the Wasm boundary.
package main

const maxSlots = 12

var cos16 = [16]int32{1000, 924, 707, 383, 0, -383, -707, -924, -1000, -924, -707, -383, 0, 383, 707, 924}

var slotX [maxSlots]int32
var slotY [maxSlots]int32
var slotN int32

func xs(s uint32) uint32 {
	s ^= s << 13
	s ^= s >> 17
	s ^= s << 5
	return s
}

func sin16(k int32) int32 { return cos16[(k+12)%16] }

//export pack_build
func packBuild(kind int32, n int32, seed uint32) int32 {
	if n < 1 {
		n = 1
	}
	if n > maxSlots {
		n = maxSlots
	}
	if kind < 0 || kind > 5 {
		kind = 0
	}
	s := seed ^ 0x7F4A7C15
	if s == 0 {
		s = 1
	}
	for i := int32(0); i < n; i++ {
		var x, y int32
		switch kind {
		case 0: // vee
			rank := (i + 1) / 2
			side := int32(1)
			if i%2 == 1 {
				side = -1
			}
			x, y = side*rank*38, -rank*30
		case 1: // wedge: row r holds r+1 wolves
			r, left := int32(0), i
			for left > r {
				left -= r + 1
				r++
			}
			x, y = (2*left-r)*24, -r*32
		case 2: // crescent bowing back from the player
			k := int32(4)
			if n > 1 {
				k = i * 8 / (n - 1)
			}
			x, y = cos16[k]*96/1000, -sin16(k)*48/1000
		case 3: // pincer: two columns closing in
			side := int32(-1)
			if i%2 == 1 {
				side = 1
			}
			row := i / 2
			x, y = side*(110-row*14), -row*34
		case 4: // ring: the howl circle
			k := i * 16 / n
			x, y = cos16[k]*70/1000, sin16(k)*44/1000-40
		default: // echelon
			x, y = i*34-(n-1)*17, -i*22
		}
		s = xs(s)
		x += int32(s%9) - 4
		s = xs(s)
		y += int32(s%9) - 4
		slotX[i], slotY[i] = x, y
	}
	slotN = n
	return n
}

//export pack_x
func packX(i int32) int32 {
	if i < 0 || i >= slotN {
		return 0
	}
	return slotX[i]
}

//export pack_y
func packY(i int32) int32 {
	if i < 0 || i >= slotN {
		return 0
	}
	return slotY[i]
}

//export pack_kinds
func packKinds() int32 { return 6 }

//export pack_version
func packVersion() int32 { return 394 }

func main() {}
