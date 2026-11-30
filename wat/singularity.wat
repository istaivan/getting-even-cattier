;; singularity.wat — Getting Even Cattier! v4.32 Encore V "The Pound Singularity"
;; POLYITCH-BRAG: remix - this file is not tooling: polyitch assembles it with wat2wasm to
;; live/polyitch/pkg-wat/singularity.wasm, which CattierPolyglot.js adopts at boot.
;; TECHNIQUE: arbitration reference - well_pull_x100 is written three times (C kernel, JS twin, this text); the .wat is the judge because nothing between it and the bytes may reassociate or widen the arithmetic.
;; TECHNIQUE: integer gravity - infall(dx,dy,strength) is an inverse-square-ish pull, strength*1000/((d2>>6)+1000), all i32 with clamps chosen so no product can overflow; the Encore V gravity well calls it every frame.
;; TECHNIQUE: wrapping-multiply hash - mix() uses i32.mul, the exact instruction Math.imul names, so the JS twin's spiral jitter is bit-identical without a BigInt in sight.
;; TECHNIQUE: data-segment trig - a 16-step cosine table (x1000) lives in linear memory at offset 0; sine is the same table read a quarter-turn later.
;; Hand-written. Assembled, not compiled: no optimiser has touched this file.
(module
  (memory (export "memory") 1)
  ;; cos16 x1000: 1000 924 707 383 0 -383 -707 -924 -1000 -924 -707 -383 0 383 707 924
  (data (i32.const 0)
    "\e8\03\00\00" "\9c\03\00\00" "\c3\02\00\00" "\7f\01\00\00"
    "\00\00\00\00" "\81\fe\ff\ff" "\3d\fd\ff\ff" "\64\fc\ff\ff"
    "\18\fc\ff\ff" "\64\fc\ff\ff" "\3d\fd\ff\ff" "\81\fe\ff\ff"
    "\00\00\00\00" "\7f\01\00\00" "\c3\02\00\00" "\9c\03\00\00")

  (func $cos16 (param $k i32) (result i32)
    (i32.load (i32.shl (i32.and (local.get $k) (i32.const 15)) (i32.const 2))))

  (func $sin16 (param $k i32) (result i32)
    (call $cos16 (i32.add (local.get $k) (i32.const 12))))

  (func $clampn (param $n i32) (result i32)
    (if (result i32) (i32.lt_s (local.get $n) (i32.const 1))
      (then (i32.const 1))
      (else (if (result i32) (i32.gt_s (local.get $n) (i32.const 12))
        (then (i32.const 12))
        (else (local.get $n))))))

  ;; murmur-flavoured finaliser over (seed, slot); wraps exactly like Math.imul
  (func $mix (param $seed i32) (param $i i32) (result i32)
    (local $h i32)
    (local.set $h (i32.mul
      (i32.xor (local.get $seed) (i32.const 0x85EBCA6B))
      (i32.or (i32.shl (local.get $i) (i32.const 1)) (i32.const 1))))
    (local.set $h (i32.xor (local.get $h) (i32.shr_u (local.get $h) (i32.const 15))))
    (local.set $h (i32.mul (local.get $h) (i32.const 0x2C1B3C6D)))
    (i32.xor (local.get $h) (i32.shr_u (local.get $h) (i32.const 12))))

  ;; twin of cattier_well_pull_x100 in tools/wasm/cattier_kernel.c
  (func (export "well_pull_x100") (param $s i32) (result i32)
    (local $p i32)
    (if (i32.le_u (local.get $s) (i32.const 92)) (then (return (i32.const 0))))
    (local.set $p (i32.add (i32.const 6000)
      (i32.mul (i32.sub (local.get $s) (i32.const 93)) (i32.const 900))))
    (select (i32.const 16000) (local.get $p)
      (i32.gt_u (local.get $p) (i32.const 16000))))

  ;; pull magnitude (x100 px/s) at offset (dx,dy) px from the well
  (func (export "infall") (param $dx i32) (param $dy i32) (param $st i32) (result i32)
    (local $d2 i32)
    (if (i32.le_s (local.get $st) (i32.const 0)) (then (return (i32.const 0))))
    (if (i32.gt_s (local.get $st) (i32.const 16000)) (then (local.set $st (i32.const 16000))))
    (if (i32.gt_s (local.get $dx) (i32.const 2000)) (then (local.set $dx (i32.const 2000))))
    (if (i32.lt_s (local.get $dx) (i32.const -2000)) (then (local.set $dx (i32.const -2000))))
    (if (i32.gt_s (local.get $dy) (i32.const 2000)) (then (local.set $dy (i32.const 2000))))
    (if (i32.lt_s (local.get $dy) (i32.const -2000)) (then (local.set $dy (i32.const -2000))))
    (local.set $d2 (i32.add (i32.mul (local.get $dx) (local.get $dx))
                            (i32.mul (local.get $dy) (local.get $dy))))
    (i32.div_s (i32.mul (local.get $st) (i32.const 1000))
               (i32.add (i32.shr_s (local.get $d2) (i32.const 6)) (i32.const 1000))))

  ;; infall spiral formation: slot i of n, arms wound by seed
  (func $slot (param $i i32) (param $n i32) (result i32)
    (if (result i32) (i32.lt_s (local.get $i) (i32.const 0))
      (then (i32.const 0))
      (else (if (result i32) (i32.ge_s (local.get $i) (local.get $n))
        (then (i32.sub (local.get $n) (i32.const 1)))
        (else (local.get $i))))))

  (func $angle (param $i i32) (param $seed i32) (result i32)
    (i32.and (i32.add (i32.mul (local.get $i) (i32.const 5))
                      (i32.and (local.get $seed) (i32.const 15))) (i32.const 15)))

  (func $radius (param $i i32) (param $n i32) (result i32)
    (i32.sub (i32.const 132)
      (i32.div_s (i32.mul (local.get $i) (i32.const 96)) (local.get $n))))

  (func (export "spiral_x") (param $i i32) (param $n i32) (param $seed i32) (result i32)
    (local.set $n (call $clampn (local.get $n)))
    (local.set $i (call $slot (local.get $i) (local.get $n)))
    (i32.add
      (i32.div_s (i32.mul (call $cos16 (call $angle (local.get $i) (local.get $seed)))
                          (call $radius (local.get $i) (local.get $n)))
                 (i32.const 1000))
      (i32.sub (i32.shr_u (call $mix (local.get $seed) (local.get $i)) (i32.const 28))
               (i32.const 8))))

  (func (export "spiral_y") (param $i i32) (param $n i32) (param $seed i32) (result i32)
    (local.set $n (call $clampn (local.get $n)))
    (local.set $i (call $slot (local.get $i) (local.get $n)))
    (i32.add
      (i32.sub
        (i32.div_s (i32.mul (i32.mul (call $sin16 (call $angle (local.get $i) (local.get $seed)))
                                     (call $radius (local.get $i) (local.get $n)))
                            (i32.const 5))
                   (i32.const 8000))
        (i32.const 30))
      (i32.sub (i32.and (i32.shr_u (call $mix (local.get $seed) (local.get $i)) (i32.const 24))
                        (i32.const 15))
               (i32.const 8))))

  (func (export "singularity_version") (result i32) (i32.const 432))
)
