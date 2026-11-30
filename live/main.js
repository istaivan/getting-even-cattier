import Phaser from 'phaser';
const CATTIER_VERSION = '4.32';
// v2.84 Encore layer (CattierEncore*.js); every hook below is optional-chained.
const ENCORE = () => (typeof window !== 'undefined' ? window.CATTIER_ENCORE : null);
// v3.18 Encore II layer (CattierEncoreII.js): sectors 51-64, new legion, minibosses, ground targets.
// v3.56 Encore III "The Dog Star" (CattierEncoreIII.js): sectors 65-78; C/Zig/Rust Wasm via polyitch (CattierPolyglot.js).
// v3.94 Encore IV "The Wolf Moon" (CattierEncoreIV.js): sectors 79-92; Go (TinyGo) pack formations joins the graft.
// v4.32 Encore V "The Pound Singularity" (CattierEncoreV.js): sectors 93-106; hand-written WAT gravity + infall spirals join the graft.
const ENC2 = () => (typeof window !== 'undefined' ? window.CATTIER_ENCORE_II : null);


// Main game scene for the vertical scrolling shooter
class GameScene extends Phaser.Scene {
    constructor() {
        super({
            key: 'GameScene'
        });
    }
    // Initialize game scene: fonts, player, boss, groups, UI, and physics
    create() {
        // Load Google fonts and apply to text elements
        WebFont.load({
            custom: {
                families: ['Press Start 2P', 'Russo One', 'UnifrakturCook', 'Noto Sans Music'],
                urls: ['vendor/fonts/fonts.css']
            },
            active: () => {
                this.addText();
                ['waveText', 'targetsRemainingText', 'highScoreText', 'highScoreValueText']
                .forEach(t => this[t]?.setFontFamily("'Press Start 2P'"));
                ['spotifyButton', 'soundCloudButton', 'appleButton', 'tidalButton']
                .forEach(t => this[t]?.setFontFamily("'Russo One'"));
                this.updateScoreText(this.score);
                this.updateWaveText(this.wave);
                this.updateTargetsRemainingText(this.airTargetsDefeated, this.airTargetsToDefeat);
                this.updateLivesIcons();
                this.playRandomBackgroundMusic();
            }
        });

        // Pause physics during setup
        this.physics.pause();

        // Setup boss off-screen
        this.boss = this.physics.add.image(this.sys.game.config.width / 2, -200, 'boss')
            .setDepth(1).setAngle(180).setCollideWorldBounds(true).setVisible(false);
        Object.assign(this.boss, {
            health: 50,
            shieldGraphics: null
        });
        this.bossSpawned = false;
        this.bossShields = 0;

        // Initialize game state variables
        Object.assign(this, {
            wave: 1,
            airTargetsToDefeat: 20,
            airTargetsDefeated: 0,
            wideShotLevel: 0,
            homingMissileLevel: 0,
            shieldLevel: 0,
            optionLevel: 0,
            nextLifeScore: 30000,
            highScores: [],
            invulnerable: false,
            invulnerabilityGraphics: null
        });
        this.commandReferenceScreen = null;
        this.options = [];

        // Song database for background music
        this.songDatabase = [{
            name: 'Wah-Wah Walk (Fast Timing Guitar Predominant)',
            spotifyUrl: 'https://open.spotify.com/track/087r592zIAocCgT9XTlZeP',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/wah-wah-walk-fast-timing-guitar-predominant',
            appleUrl: 'https://geo.music.apple.com/us/album/wah-wah-walk-fast-timing-guitar-predominant/1734610173?i=1734610174&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/350150403'
        }, {
            name: 'Moebius Cul-De-Sac',
            spotifyUrl: 'https://open.spotify.com/track/7uRuhcRo3afARY1yMSxHwD',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/moebius-cul-de-sac',
            appleUrl: 'https://geo.music.apple.com/us/album/moebius-cul-de-sac/1721875084?i=1721875095&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/335504510'
        }, {
            name: 'Into The Mousy Girls',
            spotifyUrl: 'https://open.spotify.com/track/2UPTGJ2qr2S08QtGk6vfdJ',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/into-the-mousy-girls',
            appleUrl: 'https://geo.music.apple.com/us/album/into-the-mousy-girls/1721875084?i=1721875092&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/335804320'
        }, {
            name: 'Journey Of Doubt',
            spotifyUrl: 'https://open.spotify.com/track/6fdF7bwCM7JpQn8OS3fap2',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/journey-of-doubt',
            appleUrl: 'https://geo.music.apple.com/us/album/journey-of-doubt/1708695792?i=1708695793&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/317937267'
        }, {
            name: 'Heady Enigma',
            spotifyUrl: 'https://open.spotify.com/track/5qnzonJOEjCv6mFVl4HtEi',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/heady-enigma',
            appleUrl: 'https://geo.music.apple.com/us/album/heady-enigma/1705279468?i=1705279469&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/313742807'
        }, {
            name: 'Boss Stage Karen',
            spotifyUrl: 'https://open.spotify.com/track/0TjTAcrt6Id2XS8wFgR88B',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/boss-stage-karen',
            appleUrl: 'https://geo.music.apple.com/us/album/boss-stage-karen/1728526980?i=1728526981&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/342457194'
        }, {
            name: 'This Is Making Me Positively Truculent',
            spotifyUrl: 'https://open.spotify.com/track/4Hx2VUYNuOz6WxStaC1dBC',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/this-is-making-me-positively-truculent',
            appleUrl: 'https://geo.music.apple.com/us/album/this-is-making-me-positively-truculent/1715230230?i=1715230231&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/329334293'
        }, {
            name: 'Angst Nearing The Ides',
            spotifyUrl: 'https://open.spotify.com/track/11HRYfQ6pD6S1EBQrFBeMJ',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/angst-nearing-the-ides',
            appleUrl: 'https://geo.music.apple.com/us/album/angst-nearing-the-ides/1735664149?i=1735664150&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/351612381'
        }, {
            name: 'Toxoplasma Of Rage',
            spotifyUrl: 'https://open.spotify.com/track/02TPTePxopunfEgX8ZTzUD',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/toxoplasma-of-rage',
            appleUrl: 'https://geo.music.apple.com/us/album/toxoplasma-of-rage/1723438410?i=1723438415&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/339396111'
        }, {
            name: 'Dealing With Incarnate Mockery (Alpha Remaster)',
            spotifyUrl: 'https://open.spotify.com/track/4yhlAZE6E1OAqueLsD2M5w',
            soundCloudUrl: 'https://soundcloud.com/doug-stoothoff/dealing-with-incarnate-mockery-alpha-remaster',
            appleUrl: 'https://geo.music.apple.com/us/album/dealing-with-incarnate-mockery-alpha-remaster/1780063547?i=1780063548&app=music&ls=1',
            tidalUrl: 'http://www.tidal.com/track/399569125'
        }, {
            name: 'Complete And Utter Dog-Ship',
            spotifyUrl: 'https://play.rosebud.ai/assets/dogship.mp3?avIM'
        }];

        // Setup audio and bullet groups
        this.bossSpawnSound = this.sound.add('bossSpawnSound');
        this.bossBullets = this.physics.add.group({
            defaultKey: 'shotgreen'
        });
        this.bossRespawnCount = 0;
        this.currentBackgroundMusic = null;
        this.bossMusic = null;

        // Create song name text
        this.songNameText = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height - 30, '', {
            fontFamily: "'Press Start 2P'",
            fontSize: '12px',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setDepth(100);

        // Create music link buttons
        const buttons = {
            spotifyButton: {
                x: -250,
                color: '#00ff00',
                url: 'spotifyUrl'
            },
            soundCloudButton: {
                x: -80,
                color: '#ff8c00',
                url: 'soundCloudUrl'
            },
            appleButton: {
                x: 80,
                color: '#ff8888',
                url: 'appleUrl'
            },
            tidalButton: {
                x: 250,
                color: '#cccccc',
                url: 'tidalUrl'
            }
        };
        Object.entries(buttons).forEach(([key, {
            x,
            color,
            url
        }]) => {
            this[key] = this.add.text(this.sys.game.config.width / 2 + x, this.sys.game.config.height - 10, `Copy ${url.split('U')[0]} URL`, {
                fontFamily: "'Russo One'",
                fontSize: '12px',
                fill: color
            }).setOrigin(0.5).setInteractive().setDepth(100).on('pointerdown', () => {
                const song = this.songDatabase.find(s => s.name === this.songNameText.text);
                if (song && song[url]) {
                    navigator.clipboard.writeText(song[url]).then(() => {
                        this[key].setText('Copied!');
                        setTimeout(() => this[key].setText(`Copy ${url.split('U')[0]} URL`), 2000);
                    });
                }
            });
        });

        // Create music note visuals
        this.sixteenthNotes = Array(2).fill().map(() =>
            this.add.text(0, 0, '𝅘𝅥𝅮', {
                fontFamily: "'Noto Sans Music'",
                fontSize: '32px',
                fill: '#ffffff'
            })
            .setOrigin(0.5).setDepth(100)
        );

        // Setup background and player - Select terrain based on wave
        const terrainKey = this.getTerrainForWave(this.wave);
        this.background1 = this.add.tileSprite(0, 0, this.sys.game.config.width, this.sys.game.config.height, terrainKey).setOrigin(0, 0).setDepth(-2);
        // parallax haze layer
        this.parallaxLayer = this.add.rectangle(
            this.sys.game.config.width / 2, this.sys.game.config.height / 2,
            this.sys.game.config.width, this.sys.game.config.height, 0x000000, 0.08
        ).setDepth(-1);
        if (typeof window !== 'undefined' && window.CATTIER_FRONTS) {
            window.CATTIER_FRONTS.applyBiomeVisuals(this, this.wave);
        }
        this.player = this.physics.add.image(50, this.sys.game.config.height / 2, 'hero-ship1').setDepth(1).setCollideWorldBounds(true).setAngle(0).setScale(0.8);

        // Create physics groups
        ['bullets: bullet', 'enemyBullets: enemyBullet', 'enemies: enemy-ship1'].forEach(g => {
            const [k, v] = g.split(': ');
            this[k] = this.physics.add.group({
                defaultKey: v
            });
        });
        this.groundTargets = this.physics.add.group();
        this.groundTargetBullets = this.physics.add.group();
        this.optionBullets = this.physics.add.group();
        this.terrainGraphics = this.add.graphics().setDepth(-3);
        this.terrainSprites = this.physics.add.group();
        this.powerUps = this.physics.add.group();
        ['airPilots', 'lowTierTroops', 'midTierTroops', 'highTierTroops', 'bossMice']
        .forEach(g => this[g] = this.physics.add.group());

        // Setup indicators and graphics
        this.shieldIndicator = null;
        this.playerShieldGraphics = this.add.graphics().setDepth(this.player.depth + 1);
        this.playerExtensions = this.add.graphics().setDepth(this.player.depth - 1);

        // Define target tiers - 32 different aerial ships themed to terrains
        this.airTargetTiers = {
            low: {
                assets: ['air01', 'air02', 'air03', 'air04', 'air05', 'air06', 'air07', 'air08'],
                health: 5, score: 10, baseScore: 10, velocity: 200
            },
            mid: {
                assets: ['air09', 'air10', 'air11', 'air12', 'air13', 'air14', 'air15', 'air16',
                         'air17', 'air18', 'air19', 'air20'],
                health: 8, score: 28, baseScore: 28, velocity: 190
            },
            elite: {
                assets: ['air17', 'air18', 'air19', 'air20', 'air21', 'air22', 'air23', 'air24'],
                health: 12, score: 55, baseScore: 55, velocity: 240
            },
            ace: {
                assets: ['air24', 'air25', 'air26', 'air27', 'air28', 'air29', 'air30', 'air31', 'air32'],
                health: 18, score: 100, baseScore: 100, velocity: 150
            }
        };
        this._intBossSpawnedThisWave = false;
        this.currentBiome = null;
        this.intBossGroup = this.physics.add.group();
        this.groundTargetTiers = {
            low: {
                assets: ['ground01', 'ground02', 'ground03', 'ground04', 'ground05'],
                health: 5,
                score: 50,
                baseScore: 50
            },
            mid: {
                assets: ['fortress01', 'fortress02', 'fortress03', 'fortress04', 'fortress05'],
                health: 15,
                score: 1400,
                baseScore: 1400
            },
            high: {
                assets: ['castle01', 'castle02', 'castle03', 'castle04'],
                health: 25,
                score: 200,
                baseScore: 200
            }
        };

        // Setup input keys
        this.cursorKeys = this.input.keyboard.createCursorKeys();
        Object.entries({
            'xKey': 'X',
            'sKey': 'S',
            'wKey': 'W',
            'mKey': 'M',
            'hKey': 'H',
            'rKey': 'R',
            'iKey': 'I',
            'oKey': 'O',
            'escKey': 'ESC',
            'f10Key': 'F10',
            'lKey': 'L',
            'f9Key': 'F9',
            'bKey': 'B',
            'f7Key': 'F7',
            'questionMarkKey': 'SHIFT+/'
        }).forEach(([key, value]) => {
            this[key] = this.input.keyboard.addKey(value.includes('+') ? value.split('+')[1] : value, !value.includes('+'));
        });

        // Setup physics colliders
        this.physics.add.collider(this.bullets, this.enemies, this.hitEnemy, (b, e) => !b.isHoming, this);
        this.physics.add.overlap(this.player, this.enemies, this.handlePlayerEnemyCollision, null, this);
        this.physics.add.overlap(this.player, this.enemyBullets, this.handlePlayerBulletCollision, null, this);
        this.physics.add.overlap(this.player, this.groundTargetBullets, this.handlePlayerGroundBulletCollision, null, this);
        this.physics.add.collider(this.groundTargets, this.bullets, this.hitGroundTarget, null, this);
        this.physics.add.collider(this.player, this.powerUps, this.collectPowerUp, null, this);
        this.physics.add.collider(this.optionBullets, this.enemies, this.hitEnemy, null, this);
        this.physics.add.collider(this.optionBullets, this.groundTargets, this.hitGroundTarget, null, this);
        this.physics.add.collider(this.optionBullets, this.boss, this.hitBoss, (b, bu) => b.active && b.visible, this);

        // Setup world bounds collision listener for option bullets
        this.physics.world.on('worldbounds', (body) => {
            if (body.gameObject && this.optionBullets.contains(body.gameObject)) {
                const bullet = body.gameObject;
                const bounces = bullet.getData('bounces') || 0;
                bullet.setData('bounces', bounces + 1);
                if (bounces >= 5) { // Destroy after 6th bounce (0-5 = 6 bounces)
                    bullet.destroy();
                }
            }
        });

        // Setup particle effects
        this.thrust = this.add.particles(0, 0, 'red', {
            angle: {
                min: 80,
                max: 100
            },
            speed: {
                min: 100,
                max: 200
            },
            scale: {
                start: 0.025,
                end: 0
            },
            blendMode: 'ADD',
            emitting: true
        });
        this.explosion = this.add.particles(0, 0, 'red', {
            speed: {
                min: 100,
                max: 200
            },
            scale: {
                start: 0.025,
                end: 0
            },
            blendMode: 'ADD',
            emitting: false
        });

        // Setup lives and score
        this.lives = 9;
        this.livesIcons = this.add.group({
            key: 'hero-ship1',
            repeat: this.lives - 1,
            setScale: {
                x: 0.5,
                y: 0.5
            }
        });
        this.livesIcons.getChildren().forEach(i => i.setOrigin(0.5, 0.2).setScale(0.2).setAngle(90).setDepth(100));
        this.score = 0;
        this.highScoreText = this.add.text(this.sys.game.config.width / 2, 20, 'HIGH SCORE', {
            fontSize: '16px',
            fill: '#FFF',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5).setDepth(100);
        this.highScoreValueText = this.add.text(this.sys.game.config.width / 2, 40, '0', {
            fontSize: '16px',
            fill: '#FFF',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5).setDepth(100);

        // Load high scores and setup boss colliders
        this.loadHighScores();
        this.updateHighScoreText();
        this.physics.add.collider(this.player, this.bossBullets, this.loseLife, null, this);
        this.physics.add.collider(this.boss, this.bullets, this.hitBoss, (b, bu) => b.active && b.visible, this);
        this.physics.add.collider(this.player, this.boss, this.loseLife, null, this);
        // v2.50 intermediate bosses (intboss01-16)
        this.physics.add.collider(this.intBossGroup, this.bullets, this.hitIntBoss, null, this);
        this.physics.add.collider(this.intBossGroup, this.optionBullets, this.hitIntBoss, null, this);
        this.physics.add.overlap(this.player, this.intBossGroup, this.loseLife, null, this);

        // Finalize setup
        this.gameOver = false;
        this.physics.resume();
        this.flickerRectangle = this.add.rectangle(
            0, 0, this.sys.game.config.width, this.sys.game.config.height, 0xFFFFFF
        ).setOrigin(0, 0).setVisible(false);
        ENCORE()?.attach(this);
        this.input.keyboard.on('keydown-ENTER', () => {
            if (this.gameOver && !this.isEnteringInitials) this.scene.restart();
        });
        this.lastFired = 0;
        this.catHead = this.add.sprite(this.player.x, this.player.y - 10, 'pcat')
            .setScale(0.15).setDepth(2);
        this.catFrame = 1;
        this.time.addEvent({
            delay: 200,
            callback: () => {
                this.catFrame = (this.catFrame % 10) + 1;
                if (this.catHead.active) {
                    this.catHead.setTexture(`pcat${String(this.catFrame).padStart(2, '0')}`);
                }
            },
            loop: true
        });
        this.drawInitialTerrain();
        this.addDamageEffect(this.player, 5);
        this.updateTargetScores();
    }
    updateTargetScores() {
        const multiplier = 1 + (this.wave - 1) * 0.08;
        Object.values(this.airTargetTiers).forEach(tier => tier.score = Math.floor(tier.baseScore * multiplier));
        Object.values(this.groundTargetTiers).forEach(tier => tier.score = Math.floor(tier.baseScore * multiplier));
    }
    // Get terrain texture key based on wave number
    getTerrainForWave(wave) {
        const F = (typeof window !== 'undefined' && window.CATTIER_FRONTS) ? window.CATTIER_FRONTS : null;
        if (F) return F.biomeForWave(wave).terrainKey;
        const terrainIndex = ((wave - 1) % 32) + 1;
        return `terraintarget${terrainIndex}`;
    }
    updatePlayerExtensions(t) {
        if (!this.playerExtensions) return;
        this.playerExtensions.clear();
        this.playerExtensions.setPosition(this.player.x, this.player.y);

        // Draw wide shot weapon protrusions
        if (this.wideShotLevel > 0) {
            const wColor = this.wideShotLevel === 8 ? 
                Phaser.Display.Color.HSVToRGB(t / 1000 % 1, 1, 1).color : 0x00ffff;
            const wSize = 5 + this.wideShotLevel * 2;
            this.playerExtensions.lineStyle(2, wColor, 0.8);
            // Left and right cannons
            for (let i = 0; i < this.wideShotLevel; i++) {
                const offset = 10 + i * 5;
                const length = 15 + i * 3;
                this.playerExtensions.strokeRect(-offset - 3, -length, 6, length);
                this.playerExtensions.strokeRect(offset - 3, -length, 6, length);
            }
        }

        // Draw homing missile pods
        if (this.homingMissileLevel > 0) {
            const hColor = this.homingMissileLevel === 8 ?
                Phaser.Display.Color.HSVToRGB((t / 1000 + 0.5) % 1, 1, 1).color : 0xff00ff;
            this.playerExtensions.lineStyle(2, hColor, 0.8);
            for (let i = 0; i < this.homingMissileLevel; i++) {
                const offset = 15 + i * 4;
                const yOffset = 5 + i * 3;
                // Diamond-shaped pods
                this.playerExtensions.strokePoints([
                    {x: -offset, y: -yOffset},
                    {x: -offset - 4, y: -yOffset - 6},
                    {x: -offset, y: -yOffset - 12},
                    {x: -offset + 4, y: -yOffset - 6},
                    {x: -offset, y: -yOffset}
                ]);
                this.playerExtensions.strokePoints([
                    {x: offset, y: -yOffset},
                    {x: offset + 4, y: -yOffset - 6},
                    {x: offset, y: -yOffset - 12},
                    {x: offset - 4, y: -yOffset - 6},
                    {x: offset, y: -yOffset}
                ]);
            }
        }
    }
    // Main game loop: update player, enemies, terrain, and UI
    update(t) {
        // Scroll background
        this.background1.tilePositionY -= 1;
        // v2.50 Cattier Fronts flight patterns
        if (typeof window !== 'undefined' && window.CATTIER_FRONTS && this.enemies) {
            this.enemies.getChildren().forEach(e => window.CATTIER_FRONTS.tickFlight(this, e, this.time.now));
        }
        if (this.intBossGroup) {
            this.intBossGroup.children.each(b => {
                if (b.y > this.sys.game.config.height + 80) b.destroy();
            });
        }
        if (Phaser.Input.Keyboard.JustDown(this.questionMarkKey)) {
            this.toggleCommandReference();
        }
        if (Phaser.Input.Keyboard.JustDown(this.f10Key)) {
            this.highScores = [];
            this.saveHighScores();
            if (this.gameOver) {
                this.showHighScores();
            } else {
                this.updateHighScoreText();
            }
        }
        ENCORE()?.tick(this, t);
        if (this.gameOver || this.commandReferenceScreen) return;
        // Handle player movement
        this.player.setVelocity(0, 0);
        if (this.cursorKeys.up.isDown) this.player.y -= 5;
        if (this.cursorKeys.down.isDown) this.player.y += 5;
        if (this.cursorKeys.left.isDown) this.player.x -= 5;
        if (this.cursorKeys.right.isDown) this.player.x += 5;
        // Handle shooting and power-ups
        if (this.cursorKeys.space.isDown && t > this.lastFired) this.shootBullet(t);
        if (this.xKey.isDown && t > this.lastFired) this.shootMissile(t);
        if (Phaser.Input.Keyboard.JustDown(this.sKey)) {
            this.shieldLevel = Math.min(this.shieldLevel + 1, 8);
            this.updateShieldIcons();
        }
        if (Phaser.Input.Keyboard.JustDown(this.wKey)) {
            this.wideShotLevel = Math.min(this.wideShotLevel + 1, 8);
            if (this.wideShotLevel > 0) this.updateWeaponIndicator();
        }
        if (Phaser.Input.Keyboard.JustDown(this.mKey)) {
            if (this.bossSpawned) {
                this.playRandomBossMusic();
            } else {
                this.playRandomBackgroundMusic();
            }
        }
        if (Phaser.Input.Keyboard.JustDown(this.hKey)) {
            this.homingMissileLevel = Math.min(this.homingMissileLevel + 1, 8);
            this.updateHomingMissileIndicator();
        }
        if (Phaser.Input.Keyboard.JustDown(this.oKey)) {
            this.optionLevel = Math.min(this.optionLevel + 1, 8);
            this.updateOptions();
            this.updateOptionIndicator();
        }
        if (Phaser.Input.Keyboard.JustDown(this.rKey)) {
            const repairableTargets = this.groundTargets.getChildren().filter(t => t.active && (t.getData('tierKey') === 'mid' || t.getData('tierKey') === 'high'));
            if (repairableTargets.length > 0) {
                const target = Phaser.Math.RND.pick(repairableTargets);
                this.repairBossShield(target);
            }
        }
        if (Phaser.Input.Keyboard.JustDown(this.iKey)) this.toggleInvulnerability();
        if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
            if (this.commandReferenceScreen) {
                this.toggleCommandReference();
            } else {
                this.endGame();
            }
        }
        if (Phaser.Input.Keyboard.JustDown(this.lKey)) {
            this.wave++;
            this._intBossSpawnedThisWave = false;
            this.updateWaveText();
            this.updateTargetScores();
            if (typeof window !== 'undefined' && window.CATTIER_FRONTS) {
                window.CATTIER_FRONTS.applyBiomeVisuals(this, this.wave);
                const tk = this.getTerrainForWave(this.wave);
                if (this.textures.exists(tk)) this.background1.setTexture(tk);
            }
        }
        if (Phaser.Input.Keyboard.JustDown(this.f9Key)) {
            this.wave += 5;
            this._intBossSpawnedThisWave = false;
            this.updateWaveText();
            this.updateTargetScores();
            if (typeof window !== 'undefined' && window.CATTIER_FRONTS) {
                window.CATTIER_FRONTS.applyBiomeVisuals(this, this.wave);
                const tk = this.getTerrainForWave(this.wave);
                if (this.textures.exists(tk)) this.background1.setTexture(tk);
            }
        }
        if (Phaser.Input.Keyboard.JustDown(this.f7Key)) {
            this.winGame();
        }
        if (Phaser.Input.Keyboard.JustDown(this.bKey)) {
            if (this.bossSpawned && this.boss.active) {
                this.boss.health = 0;
                this.hitBoss(this.boss, {
                    destroy: () => {}
                }); // Pass a dummy bullet
            } else {
                this.airTargetsDefeated = this.airTargetsToDefeat;
                this.updateTargetsRemainingText();
                if (!this.bossSpawned) {
                    this.spawnBoss();
                }
            }
        }
        // Update player visuals
        this.thrust.setPosition(this.player.x, this.player.y + 50);
        this.catHead.setPosition(this.player.x, this.player.y - 10);
        this.updatePlayerShield(t);
        this.updatePlayerExtensions(t);
        this.updateOptions(t);
        if (this.invulnerable) {
            if (!this.invulnerabilityGraphics) {
                this.invulnerabilityGraphics = this.add.graphics({
                    fillStyle: {
                        color: 0xff0000,
                        alpha: 0.3
                    }
                });
            }
            this.invulnerabilityGraphics.clear();
            const color = Phaser.Display.Color.HSVToRGB(t / 1000 % 1, 1, 1).color;
            this.invulnerabilityGraphics.fillStyle(color, 0.3);
            this.invulnerabilityGraphics.fillRect(0, 0, this.sys.game.config.width, this.sys.game.config.height);
        } else if (this.invulnerabilityGraphics) {
            this.invulnerabilityGraphics.destroy();
            this.invulnerabilityGraphics = null;
        }
        // Update enemy and troop positions
        [this.airPilots, this.lowTierTroops, this.midTierTroops, this.highTierTroops]
        .forEach(g => g.getChildren().forEach(c => {
            const p = c.getData('enemy') || c.getData('target');
            if (p && p.active) {
                c.setPosition(p.x, p.y + (g === this.airPilots ? -10 : 0));
                const damageGraphics = p.getData('damageGraphics');
                if (damageGraphics) {
                    damageGraphics.setPosition(p.x, p.y);
                }
                if (p.getData('isRetreating')) {
                    // Zig-zag retreat pattern - leisurely and shootable
                    const retreatTime = t - p.getData('retreatStartTime');
                    const zigzagSpeed = 3 + this.wave * 0.3; // Gentle zig-zag
                    const zigzagAmount = 80 + this.wave * 2; // Wider patterns at higher waves
                    p.x += Math.sin(retreatTime / 300) * zigzagSpeed;
                    
                    // 50% chance to change mind and come back after 2 seconds
                    if (retreatTime > 2000 && !p.getData('decidedToReturn')) {
                        p.setData('decidedToReturn', true);
                        if (Math.random() > 0.5) {
                            p.setData('isRetreating', false);
                            p.setData('isReturning', true);
                            const returnSpeed = Math.min(180 + this.wave * 6, 320);
                            p.setVelocityY(returnSpeed);
                        }
                    }
                } else if (p.getData('isReturning')) {
                    // Gentle curved return path
                    const curveAmount = Math.sin(t / 400) * (40 + this.wave);
                    p.x += curveAmount * 0.1;
                } else if (p.getData('isEnraged')) {
                    // More aggressive but still reasonable pursuit
                    const currentSpeed = Math.min(200 + this.wave * 8, 350);
                    this.physics.moveToObject(p, this.player, currentSpeed);
                } else if (p.getData('isErratic')) {
                    // Erratic sideways wobble
                    const wobbleSpeed = Math.sin(t / (250 - this.wave * 3)) * (this.wave * 1.5);
                    p.x += wobbleSpeed;
                }
            } else {
                c.destroy();
            }
        }));

        // Update boss mice positions
        this.bossMice.getChildren().forEach((m, i) => {
            this.boss && this.boss.active ?
                m.setPosition(this.boss.x + (i - 1) * 30, this.boss.y - 20) :
                m.destroy();
        });

        // Update terrain and ground targets
        this.groundTargets.getChildren().forEach(t => {
            const r = t.getData('road');
            if (r) r.y += 1;
            const damageGraphics = t.getData('damageGraphics');
            if (damageGraphics) {
                damageGraphics.setPosition(t.x, t.y);
            }
        });
        this.terrainGraphics.y += 1;
        this.terrainSprites.incY(1);
        this.terrainSprites.children.each(s => {
            if (s.y > this.sys.game.config.height + 100) s.destroy();
        });
        if (this.terrainGraphics.y > 0) {
            this.terrainGraphics.y = -this.sys.game.config.height * 2;
            this.drawInitialTerrain(true);
        }

        // Spawn air targets randomly
        if (Phaser.Math.Between(0, 100) > 98) this.spawnAirTarget();

        // Update bullets
        this.bullets.children.each(b => {
            if (b.isHoming && b.target && b.target.active) {
                this.physics.moveToObject(b, b.target, 400);
                b.setAngle(Phaser.Math.RadToDeg(
                    Phaser.Math.Angle.Between(b.x, b.y, b.target.x, b.target.y)
                ));
            } else if (b.y < 0 || b.y > this.sys.game.config.height) {
                b.getData('fins')?.destroy();
                b.destroy();
            } else if (!b.isHoming && b.y < 0) b.destroy();
        });

        // Update option bullets - clean up if they get stuck at bottom
        this.optionBullets.children.each(b => {
            if (b.y > this.sys.game.config.height + 50) {
                b.destroy();
            }
        });

        // Clean up enemies and enemy bullets
        this.enemies.children.each(e => {
            if (e.y > this.sys.game.config.height) {
                const pilot = e.getData('pilot');
                if (pilot) pilot.destroy();
                e.destroy();
            } else {
                e.x += Math.sin(t / (300 - this.wave * 20)) * (this.wave * 0.5);
                e.setAngle(180 + e.body.velocity.x * 0.1);
            }
        });
        this.enemyBullets.children.each(b => {
            if (b.y > this.sys.game.config.height) b.destroy();
        });

        // Spawn ground targets randomly
        const groundTargetSpawnChance = this.bossSpawned && this.boss.active ? 287.5 : 295;
        if (Phaser.Math.Between(0, 300) > groundTargetSpawnChance) this.spawnGroundTarget();

        // Clean up boss bullets
        this.bossBullets.children.each(b => {
            if (b.x < 0) b.destroy();
        });

        // Update score and lives
        if (this.highScores.length && this.score > this.highScores[0].score) {
            this.updateHighScoreText(this.score);
        }
        this.updateScoreText();
        this.updateWaveText();
        this.updateTargetsRemainingText();
        if (this.score > this.nextLifeScore) {
            this.lives++;
            this.nextLifeScore += 30000;
            const i = this.livesIcons.create(0, 0, 'hero-ship1')
                .setOrigin(0.5, 0.2).setScale(0.2).setAngle(90).setDepth(100);
            this.updateLivesIcons();
            this.showExtendText();
        }

        // Update ground target bullets
        this.groundTargetBullets.children.each(b => {
            if (b.isScudMissile && b.active && this.player && this.player.active) {
                const a = Phaser.Math.Angle.Between(b.x, b.y, this.player.x, this.player.y),
                    c = Phaser.Math.RadToDeg(b.body.velocity.angle()),
                    n = Phaser.Math.Angle.RotateTo(Phaser.Math.DegToRad(c), a, 0.005);
                this.physics.velocityFromAngle(Phaser.Math.RadToDeg(n), 200, b.body.velocity);
                b.setAngle(Phaser.Math.RadToDeg(n) + 90);
            }
            if (b.y > this.sys.game.config.height + 100 || b.y < -100 ||
                b.x < -100 || b.x > this.sys.game.config.width + 100) b.destroy();
        });

        // Clean up ground targets
        this.groundTargets.children.each(t => {
            if (t.y > this.sys.game.config.height + 50) {
                t.getData('road')?.destroy();
                t.destroy();
            }
        });

        // Update power-up visuals
        this.powerUps.children.each(p => {
            const g = p.getData('graphics'),
                ty = p.getData('type'),
                c = p.getData('container');
            c.setPosition(p.x, p.y);
            g.clear();
            const co = Phaser.Display.Color.HSVToRGB(t / 1000 % 1, 1, 1);
            g.lineStyle(4, co.color).fillStyle(co.color, 0.3);
            if (ty === 'W') g.strokeCircle(0, 0, 20);
            else if (ty === 'H') {
                const tr = new Phaser.Geom.Triangle.BuildEquilateral(0, -3, 30);
                Phaser.Geom.Triangle.Rotate(tr, Math.sin(t / 200) * 0.1);
                g.strokeTriangleShape(tr);
            } else if (ty === 'O') {
                g.strokeCircle(0, 0, 22);
                g.strokeCircle(0, 0, 11);
            } else if (ty === 'S') {
                const pe = new Phaser.Geom.Polygon([0, -20, 19, -6, 12, 16, -12, 16, -19, -6]),
                    a = t / 500;
                g.strokePoints(pe.points.map(p => new Phaser.Geom.Point(
                    p.x * Math.cos(a) - p.y * Math.sin(a),
                    p.x * Math.sin(a) + p.y * Math.cos(a)
                )), true);
            }
        });

        // Update indicators and shields
        this.shieldIndicator?.update(t);
        this.weaponIndicator?.update(t);
        this.updateWeaponIndicator();
        this.homingMissileIndicator?.update(t);
        this.updateBossShields(t);
        this.updateSongNameDisplay(t);
        if ((this.bossSpawned || this.isDogShipWave) && this.boss.active && this.bossShields < this.wave) {
            this.groundTargets.getChildren().forEach(target => {
                const tier = target.getData('tierKey');
                if ((tier === 'mid' || tier === 'high') && target.active && t > target.getData('nextRepairTime')) {
                    this.repairBossShield(target);
                    target.setData('nextRepairTime', t + Phaser.Math.Between(2000, 4000));
                }
            });
        }
    }
    // Update player shield visuals
    updatePlayerShield(t) {
        this.playerShieldGraphics.clear();
        if (this.shieldLevel <= 0) return;
        this.playerShieldGraphics.setPosition(this.player.x, this.player.y);
        for (let i = 0; i < this.shieldLevel; i++) {
            const rX = this.player.width * this.player.scaleX / 2 + 8 + i * 4,
                rY = (this.player.height * this.player.scaleY / 2 + 8) * 1.4 + i * 2,
                [c, a] = this.shieldLevel === 8 ? [Phaser.Display.Color.HSVToRGB((t / 1000 + i * 0.1) % 1, 1, 1).color,
                    0.4 + Math.sin(t / 150 + i * 0.5) * 0.3
                ] : [Phaser.Display.Color.HSVToRGB(0.33, 0.6, 0.5 + this.shieldLevel / 8 * 0.5).color,
                    0.2 + i / this.shieldLevel * 0.4
                ];
            this.playerShieldGraphics.lineStyle(3, c, a).strokeEllipse(0, 0, rX, rY);
        }
    }
    repairBossShield(target) {
        if (this.bossShields < this.wave) {
            this.bossShields++;
        }
        this.createLightningEffect(target, this.boss);

        const tier = target.getData('tierKey');
        let message = '';
        if (tier === 'mid') {
            message = 'FORTRESS REPAIRED BOSS SHIELD !!';
        } else if (tier === 'high') {
            message = 'CASTLE REPAIRED BOSS SHIELD !!';
        }
        if (message) {
            this.displayRepairMessage(message);
        }
    }
    createLightningEffect(start, end) {
        const lightningGfx = this.add.graphics().setDepth(200);
        const startPos = new Phaser.Math.Vector2(start.x, start.y);
        const endPos = new Phaser.Math.Vector2(end.x, end.y);
        const midX = (startPos.x + endPos.x) / 2;
        const midY = (startPos.y + endPos.y) / 2;
        const controlX = midX + Phaser.Math.Between(-100, 100);
        const controlY = midY - Phaser.Math.Between(100, 200);
        const curve = new Phaser.Curves.QuadraticBezier(startPos, new Phaser.Math.Vector2(controlX, controlY), endPos);
        const points = curve.getPoints(32);
        lightningGfx.lineStyle(2, 0x88ffff, 1);
        lightningGfx.beginPath();
        for (let i = 0; i < points.length; i++) {
            const p = points[i];
            if (i === 0) {
                lightningGfx.moveTo(p.x, p.y);
            } else {
                lightningGfx.lineTo(p.x, p.y);
            }
        }
        lightningGfx.strokePath();
        const emitter = this.add.particles(0, 0, 'red', {
            speed: 0,
            scale: {
                start: 0.1,
                end: 0
            },
            blendMode: 'ADD',
            lifespan: 400,
            tint: 0x00ffff,
            emitZone: {
                source: curve,
                type: 'edge',
                quantity: 64
            },
            emitting: true
        });

        this.time.delayedCall(200, () => {
            emitter.stop();
        });
        this.tweens.add({
            targets: lightningGfx,
            alpha: 0,
            duration: 500,
            onComplete: () => {
                lightningGfx.destroy();
                this.time.delayedCall(400, () => emitter.manager.destroy());
            }
        });
    }
    displayRepairMessage(message) {
        const x = this.sys.game.config.width / 2,
            y = this.sys.game.config.height / 2;
        const bg = this.add.graphics({
            x,
            y
        }).setDepth(199);
        const repairText = this.add.text(
            x,
            y,
            message, {
                fontFamily: "'Press Start 2P'",
                fontSize: '32px',
                fill: '#ffffff',
                stroke: '#ff00ff',
                strokeThickness: 6,
                align: 'center',
                wordWrap: {
                    width: this.sys.game.config.width * 0.9
                }
            }
        ).setOrigin(0.5).setDepth(200).setScale(1);
        const textBounds = repairText.getBounds();
        bg.x = textBounds.x - 20;
        bg.y = textBounds.y - 20;
        this.tweens.add({
            targets: [repairText, bg],
            alpha: 0,
            duration: 300,
            delay: 2700,
            ease: 'Power1',
            onComplete: () => {
                repairText.destroy();
                bg.destroy();
            }
        });
        this.tweens.add({
            targets: repairText,
            scale: 1.1,
            duration: 150,
            repeat: -1,
            yoyo: true,
            ease: 'Sine.easeInOut',
            onUpdate: (tween, target) => {
                const color = Phaser.Display.Color.HSVToRGB(this.time.now / 500 % 1, 1, 1).color;
                const strokeColor = Phaser.Display.Color.IntegerToColor(color);
                target.setStroke(strokeColor.rgba);
                bg.clear().fillStyle(0x000000, 0.7)
                    .fillRoundedRect(0, 0, textBounds.width + 40, textBounds.height + 40, 15)
                    .lineStyle(4, color, 0.9)
                    .strokeRoundedRect(0, 0, textBounds.width + 40, textBounds.height + 40, 15);
            }
        });
    }
    // Spawn boss with warning and animations
    spawnBoss() {
        if (this.gameOver || this.bossSpawned) return;
        
        // Safety check: ensure boss exists
        if (!this.boss || !this.boss.scene) {
            console.error('Boss object not properly initialized');
            return;
        }
        
        this.bossSpawned = true;
        this.bossShields = this.wave;
        this.boss.shieldHealth = this.bossShields > 0 ? (this.wave > 12 ? 4 : 10) : 0;
        const isDogShip = this.wave >= ((typeof window !== 'undefined' && window.CATTIER_FRONTS && window.CATTIER_FRONTS.SECTOR_COUNT) || 50); // final sector = dogship wave (64 in v3.18, 78 in v3.56, 92 in v3.94)
        this.isDogShipWave = isDogShip;
        ENCORE()?.onBossSpawn(this);
        if (isDogShip) {
            this.boss.setTexture('dogship').setAngle(270).setScale(1.5).setBlendMode(Phaser.BlendModes.SCREEN);
        } else {
            this.boss.setTexture('boss');
            this.boss.setScale(1);
        }
        const w = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height / 2, 'WARNING! HERE COMES THE STRONG ONE!', {
            fontSize: '32px',
            fill: '#ff0000',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5).setWordWrapWidth(this.sys.game.config.width * 0.8).setAlign('center').setDepth(100);
        this.tweens.add({
            targets: w,
            alpha: {
                from: 1,
                to: 0
            },
            duration: 500,
            ease: 'Linear',
            yoyo: true,
            repeat: 5,
            onStart: () => {
                this.bossSpawnSound.play();
                this.fadeOutMusic(this.currentBackgroundMusic, 2000);
            },
            onUpdate: () => {
                const c = Phaser.Display.Color.RandomRGB();
                w.setColor(`rgb(${c.r},${c.g},${c.b})`);
            },
            onComplete: () => {
                w.destroy();
                this.time.delayedCall(1000, () => {
                    if (isDogShip) {
                        this.playDogShipMusic();
                    } else {
                        this.playRandomBossMusic();
                    }
                    this.boss.setActive(true).setVisible(true).body.setEnable(true);
                    if (!this.boss.shieldGraphics) {
                        this.boss.shieldGraphics = this.add.graphics().setDepth(this.boss.depth + 1);
                    }
                    this.boss.health = this.wave > 12 ? Math.floor((50 + this.wave * 10) / 3) : 50 + this.wave * 10;
                    this.boss.speed = 5 + this.bossRespawnCount;
                    this.boss.setPosition(this.sys.game.config.width / 2, 100);
                    this.bossMice.clear(true, true);
                    for (let i = 0; i < 3; i++) {
                        this.bossMice.create(
                                this.boss.x + (i - 1) * 30,
                                this.boss.y - 20,
                                `mouse0${Phaser.Math.Between(1, 5)}`
                            ).setScale(0.2).setDepth(this.boss.depth + 1)
                            .setTint(Phaser.Display.Color.RandomRGB(100, 255).color);
                    }
                    this.tweens.add({
                        targets: this.boss,
                        x: {
                            from: 100,
                            to: this.sys.game.config.width - 100
                        },
                        duration: 4000,
                        ease: 'Sine.easeInOut',
                        yoyo: true,
                        loop: -1
                    });
                    this.bossShootTimer = this.time.addEvent({
                        delay: 1000,
                        callback: this.shootBossBullet,
                        callbackScope: this,
                        loop: true
                    });
                });
            }
        });
    }
    // Update boss shield visuals
    updateBossShields(t) {
        if (!this.boss.shieldGraphics || !this.boss.active) return;
        this.boss.shieldGraphics.clear().setPosition(this.boss.x, this.boss.y);
        if (this.bossShields > 0) {
            const r = this.boss.width * this.boss.scaleX / 2;
            for (let i = 0; i < this.bossShields; i++) {
                const p = Array(8).fill().map((_, j) => new Phaser.Geom.Point(
                        Math.cos(j / 8 * 2 * Math.PI) * (r + 20 + i * 15),
                        Math.sin(j / 8 * 2 * Math.PI) * (r + 20 + i * 15) / (this.boss.scaleX / this.boss.scaleY)
                    )),
                    a = t / (2000 + i * 200),
                    c = Math.cos(a),
                    s = Math.sin(a);
                p.forEach(pt => {
                    const x = pt.x * c - pt.y * s;
                    pt.y = pt.x * s + pt.y * c;
                    pt.x = x;
                });
                this.boss.shieldGraphics.lineStyle(3, Phaser.Display.Color.HSVToRGB(
                    (t / 3000 + i * 0.1) % 1, 1, 1
                ).color, 0.9).strokePoints(p, true);
            }
        }
    }
    // Shoot player bullets
   shootBullet(t) {
    this.lastFired = t + 250;
    this.sound.play('shootSound');
    const bA = -90,
        s = 10;
    for (let i = 0; i <= this.wideShotLevel; i++) {
        const b = this.bullets.create(this.player.x, this.player.y - 50, 'bullet'),
            a = bA + (i - this.wideShotLevel / 2) * s;
        this.physics.velocityFromAngle(a, 600, b.body.velocity); // Changed from 400 to 600
        b.setAngle(a).setScale(2);
        if (this.wideShotLevel === 8) this.addShimmerEffect(b);
    }
}
    // Shoot homing missiles
    shootMissile(t) {
        const tg = this.groundTargets.getChildren().filter(t => t.active).sort((a, b) =>
            Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y) -
            Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y)
        );
        for (let i = 0; i < Math.min(tg.length, this.homingMissileLevel + 1); i++) {
            const b = this.bullets.create(this.player.x, this.player.y - 50, 'bullet');
            b.isHoming = true;
            b.target = tg[i];
            b.setScale(0.5, 1.5);
            b.setAngle(Phaser.Math.RadToDeg(
                Phaser.Math.Angle.Between(b.x, b.y, b.target.x, b.target.y)
            ));
            const d = 1 - this.homingMissileLevel / 8;
            b.setTint(Phaser.Display.Color.GetColor(255 * d, 255 * d, 255 * d));
            this.addMissileFins(b);
            if (this.homingMissileLevel === 8) this.addShimmerEffect(b, 0.1);
        }
        this.lastFired = t + 250;
        this.sound.play('shootSound');
    }
    // Add shimmer effect to bullets
    addShimmerEffect(tg, sS = 0.05) {
        const e = this.add.particles(0, 0, 'red', {
            speed: 10,
            scale: {
                start: sS,
                end: 0
            },
            blendMode: 'ADD',
            lifespan: 300,
            frequency: 100,
            tint: [0xffff00, 0xffa500, 0xffffff],
            follow: tg,
            emitting: true
        });
        tg.on('destroy', () => {
            e.stop();
            this.time.delayedCall(300, () => e.destroy());
        });
    }
    // Add fins to homing missiles
    addMissileFins(b) {
        const f = this.add.graphics();
        b.setData('fins', f);
        const u = () => {
            if (!b.active) {
                f.destroy();
                b.getData('finUpdater')?.destroy();
                return;
            }
            f.clear().lineStyle(2, 0xffffff, 1);
            const a = Phaser.Math.DegToRad(b.angle),
                l = b.height * b.scaleY / 2,
                fl = 10,
                fa = Math.PI / 1.5,
                [rX, rY] = [Math.cos(a) * l, Math.sin(a) * l],
                [f1X, f1Y] = [b.x - rX + Math.cos(a + fa) * fl, b.y - rY + Math.sin(a + fa) * fl],
                [f2X, f2Y] = [b.x - rX + Math.cos(a - fa) * fl, b.y - rY + Math.sin(a - fa) * fl],
                [frX, frY] = [Math.cos(a) * l, Math.sin(a) * l],
                [ff1X, ff1Y] = [b.x + frX + Math.cos(a + fa) * fl, b.y + frY + Math.sin(a + fa) * fl],
                [ff2X, ff2Y] = [b.x + frX + Math.cos(a - fa) * fl, b.y + frY + Math.sin(a - fa) * fl];
            f.beginPath()
                .moveTo(b.x - rX, b.y - rY).lineTo(f1X, f1Y)
                .moveTo(b.x - rX, b.y - rY).lineTo(f2X, f2Y)
                .moveTo(b.x + frX, b.y + frY).lineTo(ff1X, ff1Y)
                .moveTo(b.x + frX, b.y + frY).lineTo(ff2X, ff2Y)
                .strokePath();
        };
        b.setData('finUpdater', this.time.addEvent({
            delay: 16,
            loop: true,
            callback: u,
            callbackScope: this
        }));
    }
    // Shoot boss bullets with varying patterns
    shootBossBullet() {
        if (!this.boss.visible) return;
        const p = this.wave % 4;
        switch (p) {
            case 0:
                for (let i = 0; i < this.wave; i++)
                    this.createBossBullet(this.boss.x, this.boss.y, 90 + (i - (this.wave - 1) / 2) * 15);
                break;
            case 1:
                for (let i = 0; i < this.wave; i++)
                    this.createBossBullet(this.boss.x, this.boss.y,
                        (this.time.now / 10) % 360 + i * (360 / Math.max(1, this.wave)));
                break;
            case 2:
                if (this.player && this.player.active)
                    for (let i = 0; i < this.wave; i++)
                        this.createBossBullet(this.boss.x, this.boss.y,
                            Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(
                                this.boss.x, this.boss.y, this.player.x, this.player.y
                            )) + (i - (this.wave - 1) / 2) * 5);
                break;
            case 3:
                for (let i = 0; i < this.wave * 2; i++)
                    this.createBossBullet(this.boss.x, this.boss.y, Phaser.Math.Between(0, 360));
                break;
        }
    }
    // Create a single boss bullet
    createBossBullet(x, y, a) {
        const b = this.bossBullets.create(x, y, 'shotgreen');
        this.physics.velocityFromAngle(a, 200 + this.wave * 10, b.body.velocity);
        b.setAngle(a - 90).setScale(0.5 + this.wave * 0.05).setBlendMode(Phaser.BlendModes.ADD);
        const iT = Phaser.Display.Color.HSVToRGB(0, 1, 1).color;
        b.setTint(iT);
        this.tweens.add({
            targets: b,
            props: {
                tint: {
                    getStart: () => iT,
                    getEnd: () => Phaser.Display.Color.HSVToRGB(1, 1, 1).color
                }
            },
            duration: 500 + Math.random() * 500,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
            onUpdate: (tw, t) => t.setTint(Phaser.Display.Color.HSVToRGB(
                (this.time.now / (2000 - this.wave * 100)) % 1, 1, 1
            ).color)
        });
        if (this.wave > 2) {
            const e = this.add.particles(0, 0, 'red', {
                speed: 20,
                scale: {
                    start: 0.2,
                    end: 0
                },
                blendMode: 'ADD',
                lifespan: 300,
                frequency: 100 - this.wave * 10,
                follow: b,
                emitting: true
            });
            this.time.delayedCall(2000, () => e.stop());
        }
    }
    // Handle bullet hitting enemy
    hitEnemy(b, e) {
        b.destroy();
        e.health--;
        ENCORE()?.onHit(this, e);
        if (e.health <= 0) {
            const s = e.scoreValue;
            this.score += s;
            this.updateHighScoreText();
            this.airTargetsDefeated++;
            this.displayScore(e.x, e.y, s);
            ENCORE()?.onKill(this, e, s);
            const pilot = e.getData('pilot');
            if (pilot) {
                pilot.destroy();
            }
            const shootTimer = e.getData('shootTimer');
            if (shootTimer) {
                shootTimer.remove();
            }
            const damageGraphics = e.getData('damageGraphics');
            if (damageGraphics) {
                damageGraphics.destroy();
            }
            e.destroy();
            this.sound.play('enemyExplosionSound');
            this.explosion.explode(15, e.x, e.y);
            if (Phaser.Math.Between(1, 5) === 1) this.spawnPowerUp(e.x, e.y, 'W');
            else if (Phaser.Math.Between(1, 10) === 1) this.spawnPowerUp(e.x, e.y, 'H');
            else if (Phaser.Math.Between(1, 8) === 1) this.spawnPowerUp(e.x, e.y, 'O');
            else if (Phaser.Math.Between(1, 5) === 1) this.spawnPowerUp(e.x, e.y, 'S');
            if (!this.bossSpawned && this.airTargetsToDefeat > 0 &&
                this.airTargetsDefeated >= this.airTargetsToDefeat) this.spawnBoss();
        } else {
            e.setTint(0xff0000);
            this.time.delayedCall(100, () => {
                if (e.active) {
                    e.clearTint();
                }
            });
            const randomChoice = Phaser.Math.RND.frac();
            if (randomChoice < 0.6) {
                // 60% chance: Retreat upward with zig-zag pattern (more shootable)
                e.setData('isRetreating', true);
                e.setData('retreatStartTime', this.time.now);
                const retreatSpeed = Math.min(150 + this.wave * 5, 300); // Capped retreat speed
                e.setVelocityY(-retreatSpeed);
            } else if (randomChoice < 0.8) {
                // 20% chance: Come back aggressively toward player
                e.setData('isEnraged', true);
                const enrageSpeed = Math.min(200 + this.wave * 8, 350); // Slower than before
                e.body.velocity.y = enrageSpeed;
            } else {
                // 20% chance: Erratic sideways movement
                e.setData('isErratic', true);
            }
        }
        this.updateDamageEffect(e);
    }
    // Handle bullet hitting boss
    hitBoss(b, bu) {
        bu.destroy();
        if (this.bossShields > 0) {
            this.boss.shieldHealth--;
            if (this.boss.shieldHealth <= 0) {
                this.bossShields--;
                if (this.bossShields > 0) this.boss.shieldHealth = this.wave > 12 ? 4 : 10;
            }
            this.sound.play('playerHitSound');
            this.createBossHitEffect(b.x, b.y, 'shield');
        } else {
            b.health--;
            b.setTint(0xff0000);
            this.tweens.add({
                targets: b,
                x: b.x + Phaser.Math.Between(-5, 5),
                y: b.y + Phaser.Math.Between(-5, 5),
                duration: 50,
                yoyo: true,
                onComplete: () => b.active && b.clearTint()
            });
            this.createBossHitEffect(b.x, b.y, 'hull');
            if (b.health <= 0) {
                b.setVisible(false).setActive(false).body.setEnable(false);
                this.bossShootTimer?.destroy();
                this.boss.shieldGraphics?.clear();
                this.bossMice.clear(true, true);
                const s = 11200 * this.wave + Phaser.Math.Between(-1000, 1000);
                this.score += s;
                this.updateHighScoreText(this.score);
                const st = this.displayScore(b.x, b.y, s, {
                    fontFamily: "'Russo One'",
                    fontSize: '96px',
                    fill: '#000000',
                    stroke: '#ffffff',
                    strokeThickness: 6
                }).setDepth(100);
                this.tweens.add({
                    targets: st,
                    y: b.y - 150,
                    alpha: 0,
                    scale: 3,
                    duration: 2500,
                    ease: 'Cubic.easeIn',
                    onComplete: () => st.destroy()
                });
                this.createBossExplosion(b.x, b.y);
                ENCORE()?.onBossKill(this, b.x, b.y);
                this.sound.play('enemyExplosionSound');
                this.bossRespawnCount++;
                if (this.isDogShipWave && !this.gameOver) {
                    this.winGame();
                } else if (!this.gameOver && this.airTargetsDefeated >= this.airTargetsToDefeat) {
                    this.wave++;
                    ENCORE()?.onSectorClear(this, this.wave - 1);
                    this._intBossSpawnedThisWave = false;
                    this.fadeOutMusic(this.bossMusic, 2000, () => this.playRandomBackgroundMusic());
                    this.updateTargetScores();
                    if (typeof window !== 'undefined' && window.CATTIER_FRONTS) {
                        window.CATTIER_FRONTS.applyBiomeVisuals(this, this.wave);
                        const tk = this.getTerrainForWave(this.wave);
                        if (this.textures.exists(tk)) this.background1.setTexture(tk);
                    }
                    this.drawInitialTerrain(false);
                    this.airTargetsToDefeat += 5;
                    this.airTargetsDefeated = 0;
                    this.bossSpawned = false;
                }
            } else {
                this.sound.play('enemyExplosionSound');
            }
        }
        this.updateDamageEffect(b);
    }
    // Handle player losing a life
    loseLife(p, e) {
        if (this.invulnerable) return;
        ENCORE()?.onPlayerHit(this);
        e?.destroy();
        if (this.shieldLevel > 0) {
            this.shieldLevel--;
            this.updateShieldIcons();
            this.flickerScreen();
            this.sound.play('playerHitSound');
            return;
        }
        if (this.lives > 0 && Phaser.Math.Between(1, 10) > 5) {
            if (this.homingMissileLevel > 0 && Math.random() > 0.5) {
                this.homingMissileLevel--;
                this.updateHomingMissileIndicator();
            } else if (this.wideShotLevel > 0) {
                this.wideShotLevel--;
                this.updateWeaponIndicator();
            }
            this.flickerScreen();
            this.sound.play('playerHitSound');
            return;
        }
        this.lives--;
        const c = this.livesIcons.getChildren();
        c[c.length - 1]?.destroy();
        this.flickerScreen();
        this.sound.play('playerHitSound');
        if (this.lives <= 0) this.endGame();
        this.playerExtensions?.clear();
    }
    // Handle player/enemy collision with option checking
    handlePlayerEnemyCollision(player, enemy) {
        // Check if enemy hit an option instead - larger radius and bias toward options
        let hitOption = false;
        let closestOption = null;
        let closestDist = 60; // Increased from 30 to 60 for better protection
        
        this.options.forEach(opt => {
            if (opt.sprite.active) {
                const dist = Phaser.Math.Distance.Between(enemy.x, enemy.y, opt.sprite.x, opt.sprite.y);
                if (dist < closestDist) {
                    closestDist = dist;
                    closestOption = opt;
                }
            }
        });
        
        if (closestOption) {
            this.destroyOption(closestOption);
            enemy.destroy();
            const pilot = enemy.getData('pilot');
            if (pilot) pilot.destroy();
            this.explosion.explode(10, closestOption.sprite.x, closestOption.sprite.y);
            this.sound.play('enemyExplosionSound');
            hitOption = true;
        }
        
        if (!hitOption) this.loseLife(player, enemy);
    }
    // Handle player/bullet collision with option checking
    handlePlayerBulletCollision(player, bullet) {
        let hitOption = false;
        let closestOption = null;
        let closestDist = 40; // Increased from 20 to 40 for better protection
        
        this.options.forEach(opt => {
            if (opt.sprite.active) {
                const dist = Phaser.Math.Distance.Between(bullet.x, bullet.y, opt.sprite.x, opt.sprite.y);
                if (dist < closestDist) {
                    closestDist = dist;
                    closestOption = opt;
                }
            }
        });
        
        if (closestOption) {
            this.damageOption(closestOption);
            bullet.destroy();
            hitOption = true;
        }
        
        if (!hitOption) this.loseLife(player, bullet);
    }
    // Handle player/ground bullet collision with option checking
    handlePlayerGroundBulletCollision(player, bullet) {
        let hitOption = false;
        let closestOption = null;
        let closestDist = 40; // Increased from 20 to 40 for better protection
        
        this.options.forEach(opt => {
            if (opt.sprite.active) {
                const dist = Phaser.Math.Distance.Between(bullet.x, bullet.y, opt.sprite.x, opt.sprite.y);
                if (dist < closestDist) {
                    closestDist = dist;
                    closestOption = opt;
                }
            }
        });
        
        if (closestOption) {
            this.damageOption(closestOption);
            bullet.destroy();
            hitOption = true;
        }
        
        if (!hitOption) this.loseLife(player, bullet);
    }
    // Damage an option
    damageOption(opt) {
        if (this.invulnerable) return;
        opt.health--;
        opt.sprite.setTint(0xff0000);
        this.time.delayedCall(100, () => {
            if (opt.sprite.active) opt.sprite.clearTint();
        });
        
        // Update visual damage
        this.updateOptionDamage(opt);
        
        if (opt.health <= 0) {
            this.destroyOption(opt);
        }
    }
    // Update visual damage on option
    updateOptionDamage(opt) {
        if (!opt.damageGraphics || !opt.sprite.active) return;
        opt.damageGraphics.clear();
        opt.damageGraphics.setPosition(opt.sprite.x, opt.sprite.y);
        
        const healthPercentage = opt.health / opt.maxHealth;
        if (healthPercentage < 1) {
            const numDebris = Math.floor((1 - healthPercentage) * 8);
            for (let i = 0; i < numDebris; i++) {
                const offsetX = Phaser.Math.Between(-15, 15);
                const offsetY = Phaser.Math.Between(-15, 15);
                const debrisSize = Phaser.Math.Between(2, 4);
                opt.damageGraphics.fillStyle(0xff0000, 0.7);
                opt.damageGraphics.fillCircle(offsetX, offsetY, debrisSize);
            }
            
            // Add smoke effect when heavily damaged
            if (healthPercentage < 0.3) {
                opt.damageGraphics.fillStyle(0x333333, 0.5);
                for (let i = 0; i < 3; i++) {
                    const offsetX = Phaser.Math.Between(-10, 10);
                    const offsetY = Phaser.Math.Between(-10, 10);
                    opt.damageGraphics.fillCircle(offsetX, offsetY, Phaser.Math.Between(3, 6));
                }
            }
        }
    }
    // Destroy an option
    destroyOption(opt) {
        this.explosion.explode(10, opt.sprite.x, opt.sprite.y);
        this.sound.play('playerHitSound');
        opt.sprite.destroy();
        opt.catHead.destroy();
        if (opt.damageGraphics) {
            opt.damageGraphics.destroy();
        }
        const index = this.options.indexOf(opt);
        if (index > -1) {
            this.options.splice(index, 1);
            this.optionLevel = this.options.length;
            this.updateOptionIndicator();
        }
    }
    // Spawn ground target with troops
    spawnGroundTarget() {
        if (this.encoreBonusActive) return;
        if (!this.terrainPoints?.length) return;
        const s = Phaser.Math.RND.pick(this.terrainPoints),
            x = s.x + Phaser.Math.Between(-10, 10),
            y = s.y,
            rand = Math.random(),
            tK = rand < 0.5 ? 'low' : (rand < 0.8 ? 'mid' : 'high'),
            t = this.groundTargetTiers[tK],
            a = ENC2()?.groundKeyFor(this, tK) || Phaser.Math.RND.pick(t.assets),
            g = this.groundTargets.create(x, y, a);
        Object.assign(g, {
            health: t.health,
            scoreValue: t.score,
            tierKey: tK,
            maxHealth: t.health,
            tier: tK
        });
        if (tK === 'mid' || tK === 'high') {
            g.setData('nextRepairTime', 0);
        }
        this.addDamageEffect(g, t.health);
        g.setVelocityY(60).setDepth(-1).setScale(0.75).setBlendMode(Phaser.BlendModes.MULTIPLY)
            .setAngle(Phaser.Math.Between(0, 360));
        // Set collision body immediately instead of delayed
        const radius = 40; // Fixed radius that works for all ground targets
        g.body.setCircle(radius, (g.width / 2) - radius, (g.height / 2) - radius);
        ENC2()?.onGroundSpawn(this, g);
        if (tK === 'low' || tK === 'mid') {
            const tr = this.lowTierTroops.create(x, y, `mouse0${Phaser.Math.Between(1, 5)}`)
                .setData('target', g).setScale(0.133).setDepth(g.depth - 1);
            this.addTroopAnimation(tr, 'low');
            this.time.addEvent({
                delay: 200,
                callback: () => tr.setX(tr.x + Phaser.Math.Between(-2, 2)),
                loop: true
            });
        } else if (tK === 'high') {
            for (let i = 0; i < 3; i++) {
                const tr = this.highTierTroops.create(x + (i * 20) - 20, y,
                        Phaser.Math.RND.pick(['mouse', 'bird']) + `0${Phaser.Math.Between(1, 5)}`)
                    .setData('target', g).setScale(0.133).setDepth(g.depth - 1);
                this.addTroopAnimation(tr, 'high');
                this.time.addEvent({
                    delay: 200,
                    callback: () => tr.setX(tr.x + Phaser.Math.Between(-2, 2)),
                    loop: true
                });
            }
        }
        const shootTimer = this.time.addEvent({
            delay: 2000,
            callback: () => {
                if (g.active && this.player && this.player.active) {
                    let b = this.groundTargetBullets.create(g.x, g.y, 'enemyBullet');
                    if (tK === 'mid' || tK === 'high') {
                        b.isScudMissile = true;
                        b.setTint(0x0000ff);
                        this.addShimmerEffect(b);
                        this.addExhaust(b);
                        this.physics.velocityFromAngle(-90, 200, b.body.velocity);
                        b.setAngle(0);
                    } else {
                        this.physics.moveToObject(b, this.player, 200);
                        b.angle = Phaser.Math.RadToDeg(
                            Phaser.Math.Angle.Between(b.x, b.y, this.player.x, this.player.y)
                        );
                        b.setTint(0x00ff00);
                    }
                }
            },
            loop: true
        });
        g.setData('shootTimer', shootTimer);
    }
    // Handle bullet hitting ground target
    hitGroundTarget(g, b) {
        b.destroy();
        g.health--;
        if (g.health <= 0) {
            const s = g.scoreValue;
            this.score += s;
            this.updateHighScoreText();
            const fS = g.tierKey === 'mid' ? '48px' : g.tierKey === 'high' ? '40px' : '32px';
            this.displayScore(g.x, g.y, s, {
                fontSize: fS
            });
            g.getData('road')?.destroy();
            [this.lowTierTroops, this.midTierTroops, this.highTierTroops].forEach(t =>
                t.getChildren().forEach(tr => tr.getData('target') === g && tr.destroy()));
            const damageGraphics = g.getData('damageGraphics');
            if (damageGraphics) {
                damageGraphics.destroy();
            }
            const shootTimer = g.getData('shootTimer');
            if (shootTimer) {
                shootTimer.remove();
            }
            ENCORE()?.onGroundKill?.(this, g);
            g.destroy();
            this.sound.play('enemyExplosionSound');
            const [eS, nP, fT, fL, fireSpeed] = g.tierKey === 'low' ? [{
                    start: 0.05,
                    end: 0
                }, 20, [0xffa500], 300, 100] :
                g.tierKey === 'mid' ? [{
                    start: 0.08,
                    end: 0
                }, 40, [0xffa500, 0xff4500], 500, 150] : [{
                    start: 0.12,
                    end: 0
                }, 60, [0xffa500, 0xff4500, 0xff0000], 700, 200];
            const e = this.add.particles(g.x, g.y, 'red', {
                speed: {
                    min: 50,
                    max: 150
                },
                angle: {
                    min: 240,
                    max: 300
                },
                scale: {
                    start: eS.start * 1.5,
                    end: 0
                },
                blendMode: 'NORMAL',
                lifespan: 400,
                tint: [0x654321, 0x8B4513, 0xA0522D],
                emitting: false
            });
            e.explode(nP);
            const f = this.add.particles(g.x, g.y, 'red', {
                speed: fireSpeed,
                angle: {
                    min: 225,
                    max: 315
                },
                scale: eS,
                blendMode: 'ADD',
                lifespan: fL,
                tint: fT,
                emitting: false
            });
            f.explode(nP / 2);
            if (Phaser.Math.Between(1, 5) === 1) this.spawnPowerUp(g.x, g.y, 'H');
            else if (Phaser.Math.Between(1, 8) === 1) this.spawnPowerUp(g.x, g.y, 'O');
            else if (Phaser.Math.Between(1, 5) === 1) this.spawnPowerUp(g.x, g.y, 'S');
            if (this.bossSpawned && this.boss.active && (g.tierKey === 'mid' || g.tierKey === 'high')) {
                this.repairBossShield(g);
            }
        } else {
            g.setTint(0xff0000);
            this.tweens.add({
                targets: g,
                x: g.x + Phaser.Math.Between(-3, 3),
                y: g.y + Phaser.Math.Between(-3, 3),
                duration: 50,
                yoyo: true,
                onComplete: () => g.active && g.clearTint()
            });
        }
        this.updateDamageEffect(g);
    }
    // Spawn air target with pilot - multi-tier + formations (v2.50 Cattier Fronts)
    spawnAirTarget() {
        if (this.encoreBonusActive) return;
        const F = (typeof window !== 'undefined' && window.CATTIER_FRONTS) ? window.CATTIER_FRONTS : null;
        // mid-wave intermediate boss (uses loaded intboss01-16 art)
        if (F && F.shouldSpawnIntBoss(this.wave, this.airTargetsDefeated, this.airTargetsToDefeat, this._intBossSpawnedThisWave)
            && !this.bossSpawned) {
            this._intBossSpawnedThisWave = true;
            this.spawnIntermediateBoss();
            return;
        }
        const form = F ? F.formationForWave(this.wave) : null;
        const offsets = form ? F.formationOffsets(form) : [{ x: 0, y: 0 }];
        const cx = Phaser.Math.Between(90, this.sys.game.config.width - 90);
        offsets.forEach((off) => {
            const tierKey = F ? F.pickAirTier(this.wave) : 'low';
            const tier = this.airTargetTiers[tierKey] || this.airTargetTiers.low;
            const a = F ? F.airAssetFor(this, tierKey, this.wave) : Phaser.Math.RND.pick(tier.assets);
            // fallback if texture missing
            const tex = (this.textures && this.textures.exists(a)) ? a : Phaser.Math.RND.pick(tier.assets);
            const x = Phaser.Math.Clamp(cx + off.x, 40, this.sys.game.config.width - 40);
            const e = this.enemies.create(x, off.y, tex);
            const hp = F ? F.hpForTier(tierKey, this.wave) : tier.health;
            const sc = F ? F.scoreForTier(tierKey, this.wave, tier.baseScore || tier.score) : tier.score;
            const vel = F ? F.velocityForTier(tierKey, this.wave) : (tier.velocity + this.wave * 10);
            e.health = hp;
            e.scoreValue = sc;
            e.setData('tierKey', tierKey);
            e.setData('isEnraged', tierKey === 'ace' || tierKey === 'elite');
            e.setData('isErratic', tierKey === 'elite');
            e.setAngle(180).setFlipY(true)
                .setScale(tierKey === 'ace' ? 0.22 : (tierKey === 'elite' ? 0.18 : 0.15))
                .setBlendMode(Phaser.BlendModes.MULTIPLY);
            if (tierKey === 'ace') e.setTint(0xffcc66);
            else if (tierKey === 'elite') e.setTint(0xff88ff);
            ENC2()?.onAirSpawn(this, e);
            const pattern = F ? F.flightForTier(tierKey, this.wave) : 'dive';
            if (F) F.applyFlightPattern(this, e, pattern, vel);
            else e.setVelocityY(vel);
            // pause-and-return for low tier early waves
            if (tierKey === 'low' && this.wave <= 50) {
                this.time.delayedCall(1000, () => {
                    if (e.active && e.y >= this.sys.game.config.height * 0.75) {
                        e.setVelocityY(0);
                        this.time.delayedCall(1000, () => { if (e.active) e.setVelocityY(-vel); });
                    }
                });
            }
            const p = this.airPilots.create(x, off.y - 10, `bird0${Phaser.Math.Between(1, 5)}`)
                .setScale(0.13).setAngle(90).setDepth(e.depth - 1).setData('enemy', e);
            e.setData('pilot', p);
            const pA = this.time.addEvent({
                delay: 300,
                callback: () => p.active && (p.angle = 90 + Phaser.Math.Between(-10, 10)),
                loop: true
            });
            e.on('destroy', () => pA.remove());
            this.addPilotAnimation(p);
            this.addDamageEffect(e, hp);
            const shootDelay = tierKey === 'ace' ? 900 : (tierKey === 'elite' ? 1400 : (tierKey === 'mid' ? 1700 : 2000));
            const shootTimer = this.time.addEvent({
                delay: shootDelay + Phaser.Math.Between(-300, 300),
                callback: () => {
                    if (e.active && e.y > 0 && this.player && this.player.active) {
                        const fire = (spreadOff) => {
                            let b = this.enemyBullets.create(e.x, e.y + 10, 'enemyBullet');
                            const ang = Phaser.Math.Angle.Between(e.x, e.y, this.player.x, this.player.y) + spreadOff;
                            const spd = tierKey === 'elite' ? 260 : 200;
                            this.physics.velocityFromRotation(ang, spd, b.body.velocity);
                            b.angle = Phaser.Math.RadToDeg(ang) + 180;
                            const tint = tierKey === 'ace' ? 0xffaa00 : (tierKey === 'elite' ? 0xff00ff : 0xff0000);
                            b.setScale(tierKey === 'ace' ? 1.8 : 1.5).setTint(tint).setBlendMode(Phaser.BlendModes.ADD);
                        };
                        fire(0);
                        if (tierKey === 'mid' || tierKey === 'elite' || tierKey === 'ace') {
                            fire(0.22); fire(-0.22);
                        }
                        if (tierKey === 'ace') { fire(0.4); fire(-0.4); }
                    }
                },
                loop: true
            });
            e.setData('shootTimer', shootTimer);
        });
    }
    // Intermediate boss — finally uses intboss01-16 (v2.50)
    spawnIntermediateBoss() {
        const F = (typeof window !== 'undefined' && window.CATTIER_FRONTS) ? window.CATTIER_FRONTS : null;
        const key = F ? F.intBossKeyForWave(this.wave) : ('intboss' + String(((this.wave - 1) % 16) + 1).padStart(2, '0'));
        const tex = (this.textures && this.textures.exists(key)) ? key : key;
        const stats = F ? F.intBossStats(this.wave) : { health: 18 + this.wave * 3, score: 2500 + this.wave * 400, scale: 0.25 };
        const x = this.sys.game.config.width / 2;
        const ib = this.intBossGroup.create(x, -60, tex);
        // v3.18: bullets use a collider here; without this every hit shoved the boss off the top of the screen
        ib.setImmovable(true);
        ib.health = stats.health;
        ib.maxHealth = stats.health;
        ib.scoreValue = stats.score;
        ib.setData('isIntBoss', true);
        ib.setAngle(180).setFlipY(true).setScale(stats.scale).setDepth(2).setBlendMode(Phaser.BlendModes.MULTIPLY);
        ib.setVelocityY(45);
        this.addDamageEffect(ib, stats.health);
        const label = this.add.text(x, 90, 'INTERMEDIATE BOSS', {
            fontSize: '16px', fill: '#ff6666', fontFamily: "'Press Start 2P'", stroke: '#000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(220);
        this.tweens.add({ targets: label, alpha: 0, y: 60, duration: 2000, onComplete: () => label.destroy() });
        // enter then patrol
        this.time.delayedCall(1800, () => {
            if (!ib.active) return;
            ib.setVelocityY(0);
            this.tweens.add({
                targets: ib,
                x: x + 160,
                duration: 2000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        });
        const shootTimer = this.time.addEvent({
            delay: 700,
            callback: () => {
                if (!ib.active || !this.player || !this.player.active) return;
                const pattern = this.wave % 3;
                if (pattern === 0) {
                    for (let i = -3; i <= 3; i++) {
                        let b = this.enemyBullets.create(ib.x, ib.y + 20, 'enemyBullet');
                        const ang = Math.PI / 2 + i * 0.15;
                        this.physics.velocityFromRotation(ang, 210 + this.wave * 4, b.body.velocity);
                        b.setScale(1.4).setTint(0x66ffff).setBlendMode(Phaser.BlendModes.ADD);
                    }
                } else if (pattern === 1) {
                    for (let i = 0; i < 8; i++) {
                        let b = this.enemyBullets.create(ib.x, ib.y + 10, 'enemyBullet');
                        const ang = (this.time.now / 200 + i * Math.PI / 4) % (Math.PI * 2);
                        this.physics.velocityFromRotation(ang, 180, b.body.velocity);
                        b.setScale(1.3).setTint(0xff66aa).setBlendMode(Phaser.BlendModes.ADD);
                    }
                } else {
                    for (let i = -1; i <= 1; i++) {
                        let b = this.enemyBullets.create(ib.x, ib.y + 20, 'enemyBullet');
                        const ang = Phaser.Math.Angle.Between(ib.x, ib.y, this.player.x, this.player.y) + i * 0.12;
                        this.physics.velocityFromRotation(ang, 240, b.body.velocity);
                        b.setScale(1.6).setTint(0xffaa00).setBlendMode(Phaser.BlendModes.ADD);
                    }
                }
            },
            loop: true
        });
        ib.setData('shootTimer', shootTimer);
        ENC2()?.onIntBossSpawn(this, ib);
    }
    hitIntBoss(ib, bullet) {
        if (!ib || !ib.active) return;
        if (bullet && bullet.destroy) bullet.destroy();
        ib.health--;
        this.updateDamageEffect(ib);
        ib.setTint(0xff0000);
        this.time.delayedCall(80, () => { if (ib.active) ib.clearTint(); });
        if (ib.health <= 0) {
            const s = ib.scoreValue || 2500;
            this.score += s;
            this.updateHighScoreText();
            this.displayScore(ib.x, ib.y, s, { fontSize: '40px' });
            ENCORE()?.onIntBossKill(this, ib.x, ib.y, ib);
            const st = ib.getData('shootTimer');
            if (st) st.remove();
            const dg = ib.getData('damageGraphics');
            if (dg) dg.destroy();
            this.sound.play('enemyExplosionSound');
            this.explosion.explode(40, ib.x, ib.y);
            ib.destroy();
            if (Phaser.Math.Between(1, 2) === 1) this.spawnPowerUp(ib.x, ib.y, 'O');
            else this.spawnPowerUp(ib.x, ib.y, 'H');
            // count as several air kills toward boss threshold
            this.airTargetsDefeated = Math.min(this.airTargetsToDefeat, this.airTargetsDefeated + 5);
            this.updateTargetsRemainingText(this.airTargetsDefeated, this.airTargetsToDefeat);
            if (!this.bossSpawned && this.airTargetsDefeated >= this.airTargetsToDefeat) {
                this.spawnBoss();
            }
        }
    }

    // Spawn power-up at position with type
    spawnPowerUp(x, y, type) {
        const p = this.powerUps.create(x, y),
            g = this.add.graphics();
        p.setData('type', type).setData('graphics', g)
            .setCollideWorldBounds(true).setBounce(1)
            .setVelocity(Phaser.Math.Between(-100, 100), Phaser.Math.Between(-100, 100));
        const t = this.add.text(0, 0, type, {
            fontSize: '24px',
            fill: '#fff',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5);
        p.setData('container', this.add.container(0, 0, [g, t]));
    }
    // Handle power-up collection
    collectPowerUp(p, pu) {
        ENCORE()?.onPowerUp(this, pu.getData('type'));
        const t = pu.getData('type'),
            [l, m] = t === 'W' ? ['wideShotLevel', 8] :
            t === 'H' ? ['homingMissileLevel', 8] :
            t === 'O' ? ['optionLevel', 8] : ['shieldLevel', 8];
        if (this[l] < m) {
            this[l]++;
            if (t === 'W') this.updateWeaponIndicator();
            if (t === 'H') this.updateHomingMissileIndicator();
            if (t === 'O') {
                this.updateOptions();
                this.updateOptionIndicator();
            }
            if (t === 'S') this.updateShieldIcons();
        } else {
            const bonusScore = 1000 + Math.max(0, this.wave - 1) * 80;
            this.score += bonusScore;
            const s = this.add.text(pu.x, pu.y, bonusScore, {
                fontSize: '24px',
                fontFamily: "'Press Start 2P'"
            }).setOrigin(0.5).setDepth(100);
            this.tweens.add({
                targets: s,
                y: s.y - 50,
                alpha: 0,
                duration: 1000,
                ease: 'Power1',
                onUpdate: () => {
                    const c = Phaser.Display.Color.RandomRGB();
                    s.setColor(`rgba(${c.r},${c.g},${c.b},${s.alpha})`);
                },
                onComplete: () => s.destroy()
            });
        }
        pu.getData('container').destroy();
        pu.destroy();
    }
    // Update shield indicator
    updateShieldIcons() {
        if (this.shieldLevel > 0) {
            if (!this.shieldIndicator) {
                this.shieldIndicator = this.createShieldIndicator(
                    this.sys.game.config.width - 50, 30
                );
            }
            this.shieldIndicator.setLevel(this.shieldLevel);
        } else if (this.shieldIndicator) {
            this.shieldIndicator.destroy();
            this.shieldIndicator = null;
        }
    }
    // Create shield indicator
    createShieldIndicator(x, y) {
        return this.createPowerUpIndicator(x, y, 'S');
    }
    // Update weapon indicator
    updateWeaponIndicator() {
        if (this.wideShotLevel > 0) {
            if (!this.weaponIndicator) {
                this.weaponIndicator = this.createWeaponIndicator(
                    this.sys.game.config.width - 50, 80
                );
            }
            this.weaponIndicator?.setLevel(this.wideShotLevel);
        } else if (this.weaponIndicator) {
            this.weaponIndicator.destroy();
            this.weaponIndicator = null;
        }
    }
    // Create weapon indicator
    createWeaponIndicator(x, y) {
        return this.createPowerUpIndicator(x, y, 'W');
    }
    // Update homing missile indicator
    updateHomingMissileIndicator() {
        if (this.homingMissileLevel > 0) {
            if (!this.homingMissileIndicator) {
                this.homingMissileIndicator = this.createHomingMissileIndicator(
                    this.sys.game.config.width - 50, 150
                );
            }
            this.homingMissileIndicator?.setLevel(this.homingMissileLevel);
        } else if (this.homingMissileIndicator) {
            this.homingMissileIndicator.destroy();
            this.homingMissileIndicator = null;
        }
    }
    // Create homing missile indicator
    createHomingMissileIndicator(x, y) {
        return this.createPowerUpIndicator(x, y, 'H');
    }
    // Update option indicator
    updateOptionIndicator() {
        if (this.optionLevel > 0) {
            if (!this.optionIndicator) {
                this.optionIndicator = this.createOptionIndicator(
                    this.sys.game.config.width - 50, 200
                );
            }
            this.optionIndicator?.setLevel(this.optionLevel);
        } else if (this.optionIndicator) {
            this.optionIndicator.destroy();
            this.optionIndicator = null;
        }
    }
    // Create option indicator
    createOptionIndicator(x, y) {
        return this.createPowerUpIndicator(x, y, 'O');
    }
    // Update options positioning and rendering
    updateOptions(t) {
        if (!t) t = this.time.now;
        
        // Update option count to match level
        while (this.options.length < this.optionLevel) {
            this.createOption();
        }
        while (this.options.length > this.optionLevel) {
            const opt = this.options.pop();
            opt.sprite.destroy();
            opt.catHead.destroy();
        }

        // Update option positions in circle around player
        this.options.forEach((opt, i) => {
            const angleStep = (Math.PI * 2) / this.optionLevel;
            const angle = (t / 1000) + (angleStep * i);
            const radius = 60 + Math.sin(t / 500 + i) * 5;
            opt.sprite.x = this.player.x + Math.cos(angle) * radius;
            opt.sprite.y = this.player.y + Math.sin(angle) * radius;
            opt.catHead.x = opt.sprite.x;
            opt.catHead.y = opt.sprite.y - 8;
            opt.angle = angle;
            
            // Update damage graphics position
            this.updateOptionDamage(opt);
        });

        // Options fire automatically
        if (this.cursorKeys.space.isDown && t > (this.lastOptionFired || 0) + 300) {
            this.options.forEach(opt => this.shootOptionBullet(opt));
            this.lastOptionFired = t;
        }
    }
    // Create a single option escort
    createOption() {
        const opt = {
            sprite: this.physics.add.image(this.player.x, this.player.y, 'hero-ship1')
                .setScale(0.4).setDepth(1).setAngle(0),
            catHead: this.add.sprite(this.player.x, this.player.y - 8, 'pcat01')
                .setScale(0.075).setDepth(2),
            health: 10,
            maxHealth: 10,
            angle: 0,
            damageGraphics: this.add.graphics().setDepth(2)
        };
        this.options.push(opt);
        return opt;
    }
    // Shoot bullet from option
    shootOptionBullet(opt) {
        if (!opt.sprite.active) return;
        const b = this.optionBullets.create(opt.sprite.x, opt.sprite.y, 'bullet');
        const angleToShoot = opt.angle - Math.PI / 2; // Shoot perpendicular to rotation
        this.physics.velocityFromRotation(angleToShoot, 600, b.body.velocity);
        b.setAngle(Phaser.Math.RadToDeg(angleToShoot)).setScale(1.5).setTint(0x00ff00);
        b.setBounce(1, 1).setCollideWorldBounds(true);
        b.setData('bounces', 0);
        // Add collision event to count bounces
        b.body.onWorldBounds = true;
        // Slightly different pitch
        this.sound.play('shootSound', { detune: 200 });
    }
    // Create power-up indicator (W or H)
    createPowerUpIndicator(x, y, type) {
        const g = this.add.graphics(),
            t = this.add.text(0, 0, '', {
                fontSize: '16px',
                fill: '#fff',
                fontFamily: "'Press Start 2P'"
            }).setOrigin(0.5),
            c = this.add.container(x, y, [g, t]).setDepth(100);
        let l = 0;
        const update = time => {
            g.clear();
            const co = Phaser.Display.Color.HSVToRGB(time / 1000 % 1, 1, 1);
            g.lineStyle(3, co.color);
            if (type === 'W') {
                g.strokeEllipse(0, 0, 20 + l * 5, 20);
            } else if (type === 'H') {
                const bL = 15 + l * 4,
                    bW = 8;
                g.strokeRect(-bW / 2, -bL / 2, bW, bL).strokeRect(-bL / 2, -bW / 2, bL, bW);
            } else if (type === 'O') {
                const r = 18 + l * 2;
                g.strokeCircle(0, 0, r);
                g.strokeCircle(0, 0, r / 2);
            } else if (type === 'S') {
                const r = 20 + l * 2;
                const p = new Phaser.Geom.Polygon([
                    new Phaser.Geom.Point(0, -r),
                    new Phaser.Geom.Point(r * 0.95, -r * 0.31),
                    new Phaser.Geom.Point(r * 0.59, r * 0.81),
                    new Phaser.Geom.Point(-r * 0.59, r * 0.81),
                    new Phaser.Geom.Point(-r * 0.95, -r * 0.31)
                ]);
                const a = time / 500;
                const cosA = Math.cos(a);
                const sinA = Math.sin(a);
                const rotatedPoints = p.points.map(point => {
                    const x = point.x * cosA - point.y * sinA;
                    const y = point.x * sinA + point.y * cosA;
                    return new Phaser.Geom.Point(x, y);
                });
                g.strokePoints(rotatedPoints, true);
            }
        };
        return {
            setLevel: nl => {
                l = nl;
                if (t && t.active) {
                    try {
                        t.setText(`${type}${l}`).setColor(l === 8 ? '#ff0000' : '#ffffff');
                    } catch (e) {
                        // Font not loaded yet, will update on next frame
                    }
                }
            },
            update,
            destroy: () => {
                if (c) c.destroy();
                if (g) g.destroy();
                if (t) t.destroy();
            }
        };
    }
    // Add UI text elements
    addText() {
        this.songNameText = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height - 30, '', {
            fontFamily: "'Press Start 2P'",
            fontSize: '12px',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setDepth(100);
        this.instructionsText = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height - 100, "(Use arrow keys to move and space bar to Shoot)", {
            fontSize: '24px',
            fill: '#FFF',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5).setDepth(100);
        this.input.keyboard.on('keydown', () => {
            if (this.instructionsText?.active) this.instructionsText.destroy();
        });
        this.waveText = this.add.text(10, 80, '', {
            fontSize: '12px',
            fill: '#FFF'
        }).setOrigin(0, 0).setDepth(100);
        this.targetsRemainingText = this.add.text(10, 100, '', {
            fontSize: '12px',
            fill: '#FFF'
        }).setOrigin(0, 0).setDepth(100);
        this.scoreText = this.add.text(10, 60, '', {
            fontSize: '12px',
            fill: '#FFF',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0, 0).setDepth(100);
        this.physics.resume();
    }
    // Update lives icons
    updateLivesIcons() {
        Phaser.Actions.GridAlign(this.livesIcons.getChildren(), {
            width: 10,
            height: 1,
            cellWidth: 20,
            cellHeight: 20,
            x: 10,
            y: 10
        });
    }
    // Show "Extend!" text for extra life
    showExtendText() {
        ENCORE()?.onExtend(this);
        const e = this.add.text(
            this.sys.game.config.width / 2,
            this.sys.game.config.height / 2,
            'Extend!', {
                fontFamily: "'UnifrakturCook'",
                fontSize: '128px',
                fill: '#7fffd4'
            }
        ).setOrigin(0.5).setDepth(100).setScale(0.1);
        const s = this.add.particles(0, 0, 'red', {
            speed: 50,
            scale: {
                start: 0.1,
                end: 0
            },
            blendMode: 'ADD',
            lifespan: 500,
            frequency: 50,
            follow: e,
            emitting: true
        });
        this.tweens.add({
            targets: e,
            scaleX: 2,
            scaleY: 2,
            angle: 720,
            alpha: 0,
            duration: 3000,
            ease: 'Cubic.easeIn',
            onUpdate: (t, tgt) => {
                const c = Phaser.Display.Color.HSVToRGB(this.time.now / 1000 % 1, 0.6, 1);
                tgt.setTint(c.color);
            },
            onComplete: () => {
                s.stop();
                this.time.delayedCall(500, () => {
                    if (s.manager) s.manager.destroy();
                });
                e.destroy();
            }
        });
    }
    // Create boss hit effect
    createBossHitEffect(x, y, t) {
        const e = this.add.particles(x, y, 'red', {
            speed: {
                min: 50,
                max: 150
            },
            scale: {
                start: 0.1,
                end: 0
            },
            blendMode: 'ADD',
            lifespan: 300,
            tint: t === 'shield' ? [0x00ffff, 0x00ff00, 0xffff00] : [0xffa500, 0xff4500, 0xff0000],
            emitting: false
        });
        e.explode(20);
    }
    // Create boss explosion effect
    createBossExplosion(x, y) {
        const e = this.add.particles(x, y, 'red', {
            speed: {
                min: 100,
                max: 300
            },
            scale: {
                start: 0.2,
                end: 0
            },
            blendMode: 'ADD',
            lifespan: 800,
            tint: () => Phaser.Display.Color.RandomRGB().color,
            emitting: false
        });
        e.explode(150);
        const s = this.add.particles(x, y, 'red', {
            speed: 50,
            scale: {
                start: 0.15,
                end: 0.01
            },
            blendMode: 'ADD',
            lifespan: 1200,
            frequency: 30,
            tint: () => Phaser.Display.Color.RandomRGB(100, 255).color,
            emitting: false
        });
        s.explode(50);
    }
    // Flicker screen on damage
    flickerScreen() {
        this.flickerRectangle.setVisible(true);
        this.tweens.add({
            targets: this.flickerRectangle,
            alpha: 0,
            duration: 200,
            onComplete: () => this.flickerRectangle.setVisible(false).setAlpha(1)
        });
    }
    // Display score text
    displayScore(x, y, score, style) {
        const dS = {
                fontFamily: "'Russo One'",
                fontSize: '32px',
                fill: '#ffc500'
            },
            s = this.add.text(x, y, score, {
                ...dS,
                ...style
            }).setOrigin(0.5).setDepth(100);
        if (score < 10000) {
            this.tweens.add({
                targets: s,
                y: y - 50,
                alpha: 0,
                duration: 1000,
                ease: 'Power1',
                onComplete: () => s.destroy()
            });
        }
        return s;
    }
    // Update score text
    updateScoreText() {
        if (!this.scoreText?.active) return;
        this.scoreText.setText('1UP: ' + this.score);
        const tS = this.highScores.length > 0 ? this.highScores[0].score : 0,
            iH = this.score > tS && this.score > 0;
        if (iH) {
            const c = Phaser.Display.Color.HSVToRGB(this.time.now / 1000 % 1, 1, 1).color;
            this.scoreText.setTint(c);
            this.highScoreValueText.setTint(c);
            this.highScoreValueText.setText(this.score);
        } else {
            this.scoreText.clearTint().setFill('#FFF');
            this.highScoreValueText.clearTint().setFill('#FFF');
        }
    }
    // Update wave text
    updateWaveText() {
        if (this.waveText?.active) this.waveText.setText('Wave: ' + this.wave);
    }
    // Update targets remaining text
    updateTargetsRemainingText() {
        if (this.targetsRemainingText?.active) {
            const r = this.airTargetsToDefeat - this.airTargetsDefeated;
            this.targetsRemainingText.setText(`Targets Remaining: ${Math.max(0, r)}`);
        }
    }
    // Draw initial terrain with roads and rivers
    drawInitialTerrain(isScrolling = false) {
        const h = this.sys.game.config.height * 3;
        if (!isScrolling) {
            this.terrainGraphics.clear();
            // Update background texture for new wave
            const terrainKey = this.getTerrainForWave(this.wave);
            this.background1.setTexture(terrainKey);
            this.terrainGraphics.y = -h + this.sys.game.config.height;
        } else {
            this.terrainGraphics.clear();
            this.terrainSprites.clear(true, true);
            this.terrainGraphics.y = -h + this.sys.game.config.height;
        }
        this.terrainPoints = [];
        this.riverData = [];
        const _fc = (typeof window !== 'undefined' && window.CATTIER_FRONTS && this.currentBiome)
            ? window.CATTIER_FRONTS.terrainFeatureCounts(this.currentBiome)
            : { roads: 15, rivers: 5, grounds: 20, roadColor: 0x444444, riverColor: 0x1E90FF };
        for (let i = 0; i < _fc.roads; i++) this.drawTerrainFeature(_fc.roadColor, 15, 0.8, true, h);
        for (let i = 0; i < _fc.rivers; i++) {
            const rW = Phaser.Math.Between(20, 50);
            this.drawTerrainFeature(_fc.riverColor, rW, 0.6, false, h);
            this.riverData.push({
                path: this.lastPath,
                width: rW
            });
            if (Phaser.Math.Between(0, 1) > 0.5) {
                this.terrainGraphics.fillStyle(_fc.riverColor, 0.4)
                    .fillCircle(this.lastTerrainX, this.lastTerrainY, rW * Phaser.Math.FloatBetween(1.5, 3));
            }
        }
        // biome scatter haze blobs
        if (this.currentBiome && this.currentBiome.tint) {
            for (let i = 0; i < 10; i++) {
                this.terrainGraphics.fillStyle(this.currentBiome.tint, 0.08)
                    .fillCircle(Phaser.Math.Between(0, this.sys.game.config.width), Phaser.Math.Between(0, h), Phaser.Math.Between(40, 100));
            }
        }
        this.drawBridges();
        for (let i = 0; i < _fc.grounds; i++) this.spawnGroundTarget();
    }
    // Draw terrain feature (road or river)
    drawTerrainFeature(c, lW, a, isRoad, mH) {
        this.terrainGraphics.lineStyle(lW, c, a).beginPath();
        let cX = Phaser.Math.Between(0, this.sys.game.config.width),
            cY = Phaser.Math.Between(0, mH);
        this.terrainGraphics.moveTo(cX, cY);
        const s = Phaser.Math.Between(3, 8),
            p = [new Phaser.Geom.Point(cX, cY)];
        for (let j = 0; j < s; j++) {
            if (isRoad) {
                this.terrainPoints.push({
                    x: cX,
                    y: cY
                });
                if (Phaser.Math.Between(0, 10) > 8) {
                    const rand = Math.random();
                    const tK = rand < 0.5 ? 'low' : (rand < 0.8 ? 'mid' : 'high');
                    const t = this.groundTargetTiers[tK];
                    if (t && t.assets) {
                        const aK = Phaser.Math.RND.pick(t.assets);
                        const sp = this.terrainSprites.create(cX, cY, aK);
                        sp.setDepth(-2).setScale(Phaser.Math.FloatBetween(0.5, 1.0))
                            .setAngle(Phaser.Math.Between(0, 360)).setBlendMode(Phaser.BlendModes.MULTIPLY);
                        sp.y += this.terrainGraphics.y;
                    }
                }
            }
            const d = Phaser.Math.RND.pick(['horizontal', 'vertical']),
                l = Phaser.Math.Between(100, 400),
                nX = cX + (d === 'horizontal' ? Phaser.Math.RND.pick([-1, 1]) * l : 0),
                nY = cY + (d === 'vertical' ? Phaser.Math.RND.pick([-1, 1]) * l : 0);
            this.terrainGraphics.lineTo(nX, nY);
            p.push(new Phaser.Geom.Point(nX, nY));
            cX = nX;
            cY = nY;
        }
        this.terrainGraphics.strokePath();
        this.lastTerrainX = cX;
        this.lastTerrainY = cY;
        this.lastPath = p;
    }
    // Draw bridges over rivers
    drawBridges() {
        this.terrainGraphics.lineStyle(25, 0x663300, 1);
        this.terrainPoints.forEach(rP => {
            this.riverData.forEach(r => {
                for (let i = 0; i < r.path.length - 1; i++) {
                    const rS = new Phaser.Geom.Line(r.path[i].x, r.path[i].y, r.path[i + 1].x, r.path[i + 1].y);
                    if (Phaser.Geom.Line.GetShortestDistance(rS, rP) < r.width / 2 + 10) {
                        const bL = r.path[i].x === r.path[i + 1].x ?
                            new Phaser.Geom.Line(rP.x - 20, rP.y, rP.x + 20, rP.y) :
                            new Phaser.Geom.Line(rP.x, rP.y - 20, rP.x, rP.y + 20);
                        this.terrainGraphics.strokeLineShape(bL);
                    }
                }
            });
        });
    }
    // Add exhaust effect to bullet
    addExhaust(b) {
        const e = this.add.particles(0, 0, 'red', {
            speed: {
                min: 50,
                max: 100
            },
            scale: {
                start: 0.05,
                end: 0
            },
            blendMode: 'ADD',
            lifespan: 200,
            tint: 0xff00ff,
            follow: b,
            emitting: true
        });
        b.on('destroy', () => {
            e.stop();
            this.time.delayedCall(200, () => e.destroy());
        });
    }
    playMusic(musicObject, songs) {
        if (this[musicObject]) this[musicObject].stop();
        const song = Phaser.Math.RND.pick(songs);
        this[musicObject] = this.sound.add(song.key, {
            loop: false
        });
        const semitones = Phaser.Math.Between(-3, 3);
        const rate = Math.pow(2, semitones / 12);
        this[musicObject].setRate(rate).play({
            detune: semitones * 100
        });
        this[musicObject].on('complete', () => this.handleSongCompletion(musicObject), this);
        this.updateSongName(song.name);
        this.updateSongNameDisplay(this.time.now);
    }
    playRandomBackgroundMusic() {
        const bgmSongs = [{
            key: 'bgm1',
            name: 'Wah-Wah Walk (Fast Timing Guitar Predominant)'
        }, {
            key: 'bgm2',
            name: 'Moebius Cul-De-Sac'
        }, {
            key: 'bgm3',
            name: 'Into The Mousy Girls'
        }, {
            key: 'bgm4',
            name: 'Journey Of Doubt'
        }, {
            key: 'bgm5',
            name: 'Heady Enigma'
        }];
        this.playMusic('currentBackgroundMusic', bgmSongs);
    }
    playRandomBossMusic() {
        const bossSongs = [{
            key: 'bossmusic1',
            name: 'Boss Stage Karen'
        }, {
            key: 'bossmusic2',
            name: 'This Is Making Me Positively Truculent'
        }, {
            key: 'bossmusic3',
            name: 'Angst Nearing The Ides'
        }, {
            key: 'bossmusic4',
            name: 'Toxoplasma Of Rage'
        }, {
            key: 'bossmusic5',
            name: 'Dealing With Incarnate Mockery (Alpha Remaster)'
        }];
        this.playMusic('bossMusic', bossSongs);
    }
    playDogShipMusic() {
        this.playMusic('bossMusic', [{
            key: 'dogShipMusic',
            name: 'Complete And Utter Dog-Ship'
        }]);
    }
    handleSongCompletion(musicObject) {
        if (musicObject === 'currentBackgroundMusic' && !this.bossSpawned) {
            this.playRandomBackgroundMusic();
        }
    }
    // Fade out music
    fadeOutMusic(m, d, oC) {
        if (m && m.isPlaying) {
            this.tweens.add({
                targets: m,
                volume: 0,
                duration: d,
                onComplete: () => {
                    m.stop();
                    m.volume = 1;
                    if (oC) oC();
                }
            });
        }
    }
    // Update song name and buttons
    updateSongName(n) {
        if (this.songNameText) {
            this.songNameText.setText(n);
            const s = this.songDatabase.find(s => s.name === n);
            if (s) {
                const setup = (b, u, dT) => {
                    b.off('pointerdown');
                    if (u) {
                        b.on('pointerdown', () => {
                            b.setText('...');
                            navigator.clipboard.writeText(u).then(() => {
                                b.setText('Copied!');
                                setTimeout(() => b.setText(dT), 2000);
                            });
                        });
                        b.setAlpha(1);
                    } else b.setAlpha(0.3);
                };
                setup(this.spotifyButton, s.spotifyUrl, 'Copy Spotify URL');
                setup(this.soundCloudButton, s.soundCloudUrl, 'Copy SoundCloud URL');
                setup(this.appleButton, s.appleUrl, 'Copy Apple URL');
                setup(this.tidalButton, s.tidalUrl, 'Copy Tidal URL');
            }
        }
    }
    // Update song name display with notes
    updateSongNameDisplay(t) {
        if (this.songNameText?.active) {
            const c = Phaser.Display.Color.HSVToRGB(t / 2000 % 1, 0.5, 1);
            this.songNameText.setTint(c.color);
            this.sixteenthNotes.forEach((n, i) => {
                const s = i === 0 ? -1 : 1;
                n.x = this.songNameText.x + s * (this.songNameText.width / 2 + 20);
                n.y = this.songNameText.y + Math.sin(t / 200 + i * Math.PI) * 5;
                this.spotifyButton.y = this.soundCloudButton.y = this.appleButton.y =
                    this.tidalButton.y = this.songNameText.y + 20;
                const nC = Phaser.Display.Color.Interpolate.ColorWithColor(
                    new Phaser.Display.Color(220, 180, 255),
                    new Phaser.Display.Color(255, 255, 255),
                    1, Math.sin(t / 300 + i) * 0.5 + 0.5
                );
                n.setTint(nC.color);
            });
        }
    }
    winGame() {
        if (this.gameOver) return;
        this.gameOver = true;
        ENCORE()?.onGameOver?.(this, true);
        // v2.40 CATTIER MASTERY (victory)
        try {
            const K = (typeof window !== 'undefined' && window.CATTIER_KERNEL) ? window.CATTIER_KERNEL : null;
            const stars = K ? K.mastery_stars(this.score|0, this.wave|0, this.lives|0, 1)
                : 3;
            const starStr = stars >= 3 ? '\u2605\u2605\u2605' : (stars === 2 ? '\u2605\u2605' : '\u2605');
            this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height / 2 + 200,
                'CATTIER MASTERY ' + starStr, { fontSize: '20px', fill: '#ffd700', fontFamily: "'Press Start 2P'" })
                .setOrigin(0.5).setDepth(250);
        } catch (e) {}
        this.fadeOutMusic(this.bossMusic, 1000);
        const winText = this.add.text(
            this.sys.game.config.width / 2,
            this.sys.game.config.height / 2,
            'GOOD JOB!', {
                fontSize: '80px',
                fill: '#ffff00',
                fontFamily: "'Press Start 2P'",
                stroke: '#000000',
                strokeThickness: 8
            }
        ).setOrigin(0.5).setDepth(200).setScale(0);
        this.tweens.add({
            targets: winText,
            scale: 1,
            duration: 1000,
            ease: 'Elastic.easeOut',
            onComplete: () => {
                const bonusText = this.add.text(
                    this.sys.game.config.width / 2,
                    this.sys.game.config.height / 2 + 100,
                    'BONUS POINTS 5,000,000!', {
                        fontSize: '32px',
                        fill: '#ffffff',
                        fontFamily: "'Press Start 2P'",
                        stroke: '#000000',
                        strokeThickness: 6
                    }
                ).setOrigin(0.5).setDepth(200).setAlpha(0);
                this.tweens.add({
                    targets: bonusText,
                    alpha: 1,
                    duration: 500,
                    onComplete: () => {
                        this.score += 5000000;
                        this.updateHighScoreText(this.score);
                        this.updateScoreText(this.time.now);
                        this.time.delayedCall(1000, () => {
                            const newHighScoreText = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height / 2 + 150, 'New High Score: ' + this.score, {
                                fontSize: '24px',
                                fill: '#ff00ff',
                                fontFamily: "'Press Start 2P'"
                            }).setOrigin(0.5).setDepth(200);
                            this.time.delayedCall(2000, () => {
                                [winText, bonusText, newHighScoreText].forEach((text, index) => {
                                    this.fadeOutAndDestroy(text, index === 2 ? () => {
                                        this.physics.pause();
                                        this.enterInitials();
                                    } : null);
                                });
                            });
                        });
                    }
                });
            }
        });
    }
    fadeOutAndDestroy(text, onCompleteCallback) {
        this.tweens.add({
            targets: text,
            alpha: 0,
            scale: text.scale * 3,
            angle: 360,
            duration: 1500,
            ease: 'Cubic.easeIn',
            onUpdate: (tween, target) => {
                const color = Phaser.Display.Color.HSVToRGB(this.time.now / 1000 % 1, 1, 1).color;
                target.setTint(color);
            },
            onComplete: () => {
                text.destroy();
                if (onCompleteCallback) {
                    onCompleteCallback();
                }
            }
        });
    }
    // End game and show game over screen
    endGame() {
        if (this.gameOver) return;
        this.gameOver = true;
        ENCORE()?.onGameOver?.(this, false);
        // v2.40 CATTIER MASTERY
        try {
            const K = (typeof window !== 'undefined' && window.CATTIER_KERNEL) ? window.CATTIER_KERNEL : null;
            const stars = K ? K.mastery_stars(this.score|0, this.wave|0, this.lives|0, 0)
                : (this.score >= 200000 ? 3 : (this.score >= 50000 || this.wave >= 10 ? 2 : 1));
            const starStr = stars >= 3 ? '★★★' : (stars === 2 ? '★★' : '★');
            this._cattierMasteryStars = stars;
            this.time.delayedCall(400, () => {
                const hud = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height / 2 + 80,
                    'CATTIER MASTERY ' + starStr, {
                        fontSize: '18px', fill: '#ffd700', fontFamily: "'Press Start 2P'",
                        stroke: '#000', strokeThickness: 4
                    }).setOrigin(0.5).setDepth(200);
                this.tweens.add({ targets: hud, alpha: 0.35, yoyo: true, duration: 500, repeat: 8 });
            });
        } catch (e) {}
        if (!this.player.active) {
            this.sound.play('gameOverSound');
        }
        this.thrust.stop();
        if (this.player.active) {
            this.explosion.explode(100, this.player.x, this.player.y);
        }
        const g = this.add.text(
            this.sys.game.config.width / 2,
            this.sys.game.config.height / 2 - 20,
            'Game Over', {
                fontSize: '100px',
                fill: '#FF0000',
                fontFamily: "'Press Start 2P'",
                wordWrap: {
                    width: this.sys.game.config.width - 20
                }
            }
        ).setOrigin(0.5).setDepth(100);
        this.physics.pause();
        this.bullets.clear(true, true);
        this.enemies.clear(true, true);
        this.enemyBullets.clear(true, true);
        this.boss.setVisible(false);
        this.bossBullets.clear(true, true);
        this.currentBackgroundMusic?.stop();
        this.bossMusic?.stop();
        this.updateHighScoreText();
        this.time.delayedCall(2500, () => {
            g.destroy();
            const isHighScore = this.score > 0 && (this.highScores.length < 20 || this.score > (this.highScores[19]?.score || 0));
            if (isHighScore) {
                this.enterInitials();
            } else {
                this.showHighScores();
            }
        });
    }
    // Load high scores from local storage
    loadHighScores() {
        const s = localStorage.getItem('highScores');
        this.highScores = s ? JSON.parse(s) : [];
        if (this.highScores.length === 0) {
            for (let i = 0; i < 20; i++) {
                this.highScores.push({
                    initials: 'AAA',
                    score: 105000 - i * 5000
                });
            }
        }
    }
    // Save high scores to local storage
    saveHighScores() {
        localStorage.setItem('highScores', JSON.stringify(this.highScores));
    }
    // Add new high score
    addHighScore(s, i) {
        this.highScores.push({
            score: s,
            initials: i
        });
        this.highScores.sort((a, b) => b.score - a.score).splice(20);
        this.saveHighScores();
    }
    // Update high score text
    updateHighScoreText() {
        const t = this.highScores.length > 0 ? this.highScores[0].score : 0;
        const highScore = this.highScores.length > 0 ? this.highScores[0].score : 0;
        if (this.score > highScore) {
            this.highScoreValueText.setText(this.score);
        } else {
            this.highScoreValueText.setText(highScore);
        }
    }
    // Enter initials for high score
    enterInitials() {
        this.isEnteringInitials = true;
        const w = this.sys.game.config.width,
            h = this.sys.game.config.height;
        this.add.text(w / 2, h / 2 - 100, 'NEW HIGH SCORE!', {
            fontSize: '48px',
            fill: '#ffff00',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5).setDepth(100);
        this.add.text(w / 2, h / 2 - 50, 'Enter Your Initials', {
            fontSize: '24px',
            fill: '#ffffff',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5).setDepth(100);
        let i = ['A', 'A', 'A'],
            cI = 0,
            cS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!@#$%^&*()_+-=[]{}|;:,.<>/?`~',
            iT = i.map((ch, idx) => this.add.text(w / 2 - 60 + idx * 60, h / 2 + 20, ch, {
                fontSize: '48px',
                fill: '#ffffff',
                fontFamily: "'Press Start 2P'"
            }).setOrigin(0.5).setDepth(100)),
            uC = this.add.text(0, 0, '^', {
                fontSize: '32px',
                fill: '#ffff00',
                fontFamily: "'Press Start 2P'"
            }).setOrigin(0.5).setDepth(100),
            dC = this.add.text(0, 0, 'v', {
                fontSize: '32px',
                fill: '#ffff00',
                fontFamily: "'Press Start 2P'"
            }).setOrigin(0.5).setDepth(100);
        const uCh = () => {
            const t = iT[cI];
            uC.setPosition(t.x, t.y - 45);
            dC.setPosition(t.x, t.y + 45);
        };
        uCh();
        const cCh = d => {
            let cIdx = cS.indexOf(i[cI]);
            cIdx = (cIdx + d + cS.length) % cS.length;
            i[cI] = cS[cIdx];
            iT[cI].setText(i[cI]);
        };
        const uL = () => cCh(-1),
            dL = () => cCh(1),
            lL = () => {
                cI = (cI - 1 + 3) % 3;
                uCh();
            },
            rL = () => {
                cI = (cI + 1) % 3;
                uCh();
            },
            eL = () => {
                this.input.keyboard.off('keydown-UP', uL).off('keydown-DOWN', dL)
                    .off('keydown-LEFT', lL).off('keydown-RIGHT', rL).off('keydown-ENTER', eL);
                this.addHighScore(this.score, i.join(''));
                this.isEnteringInitials = false;
                this.showHighScores();
            };
        this.input.keyboard.on('keydown-UP', uL).on('keydown-DOWN', dL)
            .on('keydown-LEFT', lL).on('keydown-RIGHT', rL).on('keydown-ENTER', eL);
    }
    // Show high score screen
    showHighScores() {
        this.scene.start('SplashScreen');
    }
    addDamageEffect(target, maxHealth) {
        target.setData('maxHealth', maxHealth);
        target.setData('damageGraphics', this.add.graphics().setDepth(target.depth + 1));
        target.on('destroy', () => {
            const graphics = target.getData('damageGraphics');
            if (graphics) {
                graphics.destroy();
            }
        });
    }
    updateDamageEffect(target) {
        const damageGraphics = target.getData('damageGraphics');
        if (!damageGraphics) return;
        damageGraphics.clear();
        const healthPercentage = target.health / target.getData('maxHealth');
        if (healthPercentage < 1) {
            const numDebris = Math.floor((1 - healthPercentage) * 10);
            for (let i = 0; i < numDebris; i++) {
                const offsetX = Phaser.Math.Between(-target.width / 4, target.width / 4);
                const offsetY = Phaser.Math.Between(-target.height / 4, target.height / 4);
                const debrisSize = Phaser.Math.Between(2, 5);
                damageGraphics.fillStyle(0x000000, 0.8);
                damageGraphics.fillCircle(offsetX, offsetY, debrisSize);
            }
        }
    }
    addTroopAnimation(troop, tier) {
        // Future implementation for troop animations
    }
    addPilotAnimation(pilot) {
        // Future implementation for pilot animations
    }
    toggleInvulnerability() {
        this.invulnerable = !this.invulnerable;
        if (this.invulnerable) {
            // Optional: Add visual feedback for invulnerability
        } else {
            if (this.invulnerabilityGraphics) {
                this.invulnerabilityGraphics.destroy();
                this.invulnerabilityGraphics = null;
            }
        }
    }
    toggleCommandReference() {
        if (this.commandReferenceScreen) {
            this.commandReferenceScreen.destroy();
            this.commandReferenceScreen = null;
            this.physics.resume();
            if (this.currentBackgroundMusic && !this.currentBackgroundMusic.isPlaying) this.currentBackgroundMusic.resume();
            if (this.bossMusic && !this.bossMusic.isPlaying) this.bossMusic.resume();
            return;
        }
        this.physics.pause();
        if (this.currentBackgroundMusic?.isPlaying) this.currentBackgroundMusic.pause();
        if (this.bossMusic?.isPlaying) this.bossMusic.pause();
        const container = this.add.container(0, 0).setDepth(300);
        const bg = this.add.graphics({
            fillStyle: {
                color: 0x000000,
                alpha: 0.8
            }
        });
        bg.fillRect(0, 0, this.sys.game.config.width, this.sys.game.config.height);
        const title = this.add.text(this.sys.game.config.width / 2, 50, 'Command Reference', {
            fontSize: '32px',
            fill: '#ffff00',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5);
        const commands = [
            'Arrows: Move', 'Space: Shoot', 'X: Homing Missile', 'W: Wide Shot', 'S: Shield', 'H: Homing Missile Level',
            'L: Next Wave', 'F9: +5 Waves', 'B: Spawn/Kill Boss', 'R: Force Fortress/Castle Repair', 'I: Invulnerability',
            'M: Change Music', 'ESC: End/Close Help', 'F10: Reset High Scores', 'F7: Win Game', '?: Help',
            'P: Pause Menu', 'G: FX Level', 'N: Ambience'
        ];
        const columns = [
            [],
            []
        ];
        commands.forEach((cmd, i) => columns[i % 2].push(cmd));
        columns.forEach((col, colIndex) => {
            col.forEach((command, rowIndex) => {
                const [key, desc] = command.split(': ');
                const x = colIndex === 0 ? 100 : this.sys.game.config.width / 2 + 50;
                const y = 120 + rowIndex * 40;
                const keyText = this.add.text(x, y, key, {
                    fontSize: '18px',
                    fill: '#00ff00',
                    fontFamily: "'Press Start 2P'"
                }).setOrigin(0, 0.5);
                const descText = this.add.text(x + 100, y, desc, {
                    fontSize: '18px',
                    fill: '#ffffff',
                    fontFamily: "'Press Start 2P'"
                }).setOrigin(0, 0.5);
                container.add([keyText, descText]);
            });
        });
        container.add([bg, title]);
        const returnText = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height - 30, 'Press ESC to return to game', {
            fontSize: '18px',
            fill: '#ffff00',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5);
        container.add(returnText);
        this.commandReferenceScreen = container;
    }
}
class SplashScreen extends Phaser.Scene {
    constructor() {
        super({
            key: 'SplashScreen'
        });
    }
    create() {
        this.loadHighScores();
        // Start with terrain 1, will cycle through all 32
        this.currentTerrainIndex = 1;
        this.background1 = this.add.tileSprite(
            0, 0, this.sys.game.config.width, this.sys.game.config.height, 'terraintarget1'
        ).setOrigin(0, 0).setDepth(-2);
        
        // Scroll background continuously
        this.time.addEvent({
            delay: 16,
            callback: () => this.background1.tilePositionY -= 0.5,
            loop: true
        });

        // Cycle through all 32 terrains every 8 seconds
        this.time.addEvent({
            delay: 8000,
            callback: () => {
                this.currentTerrainIndex = (this.currentTerrainIndex % 32) + 1;
                this.background1.setTexture(`terraintarget${this.currentTerrainIndex}`);
            },
            loop: true
        });

        // Create groups for attract mode entities
        this.attractAirEnemies = this.physics.add.group();
        this.attractFortresses = this.physics.add.group();
        this.attractCastles = this.physics.add.group();
        this.attractBullets = this.physics.add.group();

        // Spawn aerial enemies periodically (terrain-matched)
        this.time.addEvent({
            delay: 2500,
            callback: () => this.spawnAttractAirEnemy(),
            loop: true
        });

        // Spawn fortresses periodically
        this.time.addEvent({
            delay: 4000,
            callback: () => this.spawnAttractGroundTarget('mid'),
            loop: true
        });

        // Spawn castles periodically
        this.time.addEvent({
            delay: 5000,
            callback: () => this.spawnAttractGroundTarget('high'),
            loop: true
        });

        // Spawn initial entities immediately to populate the screen
        this.time.delayedCall(500, () => {
            this.spawnAttractAirEnemy();
            this.spawnAttractGroundTarget('mid');
        });
        this.time.delayedCall(1500, () => {
            this.spawnAttractAirEnemy();
            this.spawnAttractGroundTarget('high');
        });

        const w = this.sys.game.config.width;
        const h = this.sys.game.config.height;
        const scrollContainer = this.add.container(w / 2, h + 100);
        const titleString = "Getting Even Cattier! v" + CATTIER_VERSION;
        const titleStyle = {
            fontSize: '40px',
            fontFamily: "'Press Start 2P'",
            align: 'center',
            stroke: '#000000',
            strokeThickness: 8
        };
        const titleText = this.add.text(0, 0, titleString, {
            ...titleStyle,
            fill: '#ffff00'
        }).setOrigin(0.5).setScale(0.85, 1);
        titleText.setPadding(4, 4, 12, 4);
        // keep the version number on-screen: shrink horizontally only as much as needed
        titleText.setScale(Math.min(0.85, (w - 56) / Math.max(1, titleText.width)), 1);
        titleText.setShadow(4, 4, '#ff00ff', 5, true, true);
        this.tweens.add({
            targets: titleText,
            scaleY: 0.95,
            duration: 1000,
            repeat: -1,
            yoyo: true,
            ease: 'Sine.easeInOut'
        });
        this.time.addEvent({
            delay: 50,
            callback: () => {
                const hsv = Phaser.Display.Color.HSVToRGB((this.time.now / 1000) % 1, 1, 1);
                const hsv2 = Phaser.Display.Color.HSVToRGB((this.time.now / 1000 + 0.5) % 1, 1, 1);
                titleText.setShadowColor(Phaser.Display.Color.RGBToString(hsv.r, hsv.g, hsv.b, hsv.a));
                titleText.setFill(Phaser.Display.Color.RGBToString(hsv2.r, hsv2.g, hsv2.b, hsv2.a));
            },
            loop: true
        });
        scrollContainer.add(titleText);
        const cat1 = this.add.sprite(-180, 40, 'pcat01').setScale(0.2);
        const cat2 = this.add.sprite(180, 40, 'pcat01').setScale(0.2);
        scrollContainer.add([cat1, cat2]);
        let catFrame = 1;
        this.time.addEvent({
            delay: 200,
            callback: () => {
                catFrame = (catFrame % 10) + 1;
                const frameKey = `pcat${String(catFrame).padStart(2, '0')}`;
                if (cat1.scene) cat1.setTexture(frameKey);
                if (cat2.scene) cat2.setTexture(frameKey);
            },
            loop: true
        });
        const copyrightText = this.add.text(0, 80, '(c) 2026 Douglas P Stoothoff', {
            fontSize: '16px',
            fill: '#ffffff',
            fontFamily: "'Press Start 2P'",
            align: 'center'
        }).setOrigin(0.5);
        scrollContainer.add(copyrightText);
        this.tweens.add({
            targets: copyrightText,
            alpha: 0.5,
            duration: 1000,
            repeat: -1,
            yoyo: true,
            ease: 'Sine.easeInOut',
            onUpdate: (tween, target) => {
                const hsv = Phaser.Display.Color.HSVToRGB((this.time.now / 2000) % 1, 1, 1);
                target.setTint(hsv.color);
            }
        });
        const sC = this.add.container(0, 150);
        scrollContainer.add(sC);
        this.highScores.forEach((e, i) => {
            const y = i * 20,
                rT = `${i + 1}.`.padEnd(4),
                sT = `${rT} ${e.initials}   ${e.score}`;
            sC.add(this.add.text(0, y, sT, {
                fontSize: '12px',
                fill: '#ffff00',
                fontFamily: "'Press Start 2P'"
            }).setOrigin(0.5, 0).setDepth(100));
        });
        const highScoreTitleY = 150 - 30;
        const highScoreTitle = this.add.text(0, highScoreTitleY, 'DAILY CAT-CHAMPIONS', {
            fontSize: '20px',
            fill: '#8B0000',
            stroke: '#ffffff',
            strokeThickness: 6,
            fontFamily: "'Press Start 2P'",
            align: 'center'
        }).setOrigin(0.5);
        scrollContainer.add(highScoreTitle);
        const commandTitleY = 150 + this.highScores.length * 20 + 40;
        const commandTitle = this.add.text(0, commandTitleY, 'Command Reference', {
            fontSize: '24px',
            fill: '#8B0000',
            stroke: '#ffffff',
            strokeThickness: 6,
            fontFamily: "'Press Start 2P'",
            align: 'center'
        }).setOrigin(0.5);
        scrollContainer.add(commandTitle);
        const commands = [
            'Arrows: Move', 'Space: Shoot', 'X: Homing Missile', 'W: Wide Shot', 'S: Shield', 'H: Homing Missile Level',
            'L: Next Wave', 'F9: +5 Waves', 'B: Spawn/Kill Boss', 'R: Force Fortress/Castle Repair', 'I: Invulnerability',
            'M: Change Music', 'ESC: End/Close Help', 'F10: Reset High Scores', 'F7: Win Game', '?: Help',
            'P: Pause Menu', 'G: FX Level', 'N: Ambience'
        ];
        let commandY = commandTitleY + 50;
        commands.forEach(command => {
            const [key, desc] = command.split(': ');
            const commandText = this.add.text(0, commandY, `${key}: ${desc}`, {
                fontSize: '12px',
                fill: '#8B0000',
                stroke: '#ffffff',
                strokeThickness: 3,
                fontFamily: "'Press Start 2P'",
                align: 'center'
            }).setOrigin(0.5);
            scrollContainer.add(commandText);
            commandY += 20;
        });
        const totalHeight = commandY + 100;
        this.tweens.add({
            targets: scrollContainer,
            y: -totalHeight,
            duration: (h + totalHeight + 100) * 15,
            ease: 'Linear',
            repeat: -1,
            onLoop: () => {
                scrollContainer.y = h + 100;
            }
        });
        const enterText = this.add.text(w / 2, this.sys.game.config.height - 50, "Press 'Enter' to Play", {
            fontSize: '20px',
            fill: '#FF6666',
            fontFamily: "'Press Start 2P'"
        }).setOrigin(0.5).setDepth(100);
        this.tweens.add({
            targets: enterText,
            alpha: 0,
            duration: 500,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });
        this.input.keyboard.on('keydown-ENTER', () => {
            this.scene.start('GameScene');
        });
        ENCORE()?.attachSplash(this);
    }
    
    update(time) {
        // Update attract mode entities
        this.attractAirEnemies.children.each(enemy => {
            if (enemy.y > this.sys.game.config.height + 50) {
                enemy.destroy();
            } else {
                // Gentle sine wave movement
                enemy.x += Math.sin(time / 500 + enemy.getData('offset')) * 0.8;
            }
        });

        this.attractFortresses.children.each(fortress => {
            if (fortress.y > this.sys.game.config.height + 50) {
                fortress.destroy();
            }
        });

        this.attractCastles.children.each(castle => {
            if (castle.y > this.sys.game.config.height + 50) {
                castle.destroy();
            }
        });

        this.attractBullets.children.each(bullet => {
            if (bullet.y > this.sys.game.config.height + 50 || bullet.y < -50 ||
                bullet.x < -50 || bullet.x > this.sys.game.config.width + 50) {
                bullet.destroy();
            }
        });
    }

    spawnAttractAirEnemy() {
        // Match aerial enemy to current terrain
        const airKey = `air${String(this.currentTerrainIndex).padStart(2, '0')}`;
        const x = Phaser.Math.Between(100, this.sys.game.config.width - 100);
        const enemy = this.attractAirEnemies.create(x, -50, airKey);
        
        // Flip vertically 180 degrees (remove previous flip)
        enemy.setFlipY(false)
            .setScale(0.125)
            .setDepth(0)
            .setBlendMode(Phaser.BlendModes.MULTIPLY)
            .setData('offset', Math.random() * Math.PI * 2);
        
        // Slow, calm velocity
        enemy.setVelocityY(80);
        
        // Occasionally fire a bullet (25% chance)
        if (Math.random() < 0.25) {
            this.time.addEvent({
                delay: Phaser.Math.Between(1000, 3000),
                callback: () => {
                    if (enemy.active && enemy.y > 50) {
                        this.fireAttractBullet(enemy, 0xff9999);
                    }
                }
            });
        }
    }

    spawnAttractGroundTarget(tier) {
        // tier is 'mid' for fortress, 'high' for castle
        const assetPool = tier === 'mid' 
            ? ['fortress01', 'fortress02', 'fortress03', 'fortress04', 'fortress05']
            : ['castle01', 'castle02', 'castle03', 'castle04'];
        
        const assetKey = Phaser.Math.RND.pick(assetPool);
        const x = Phaser.Math.Between(100, this.sys.game.config.width - 100);
        const group = tier === 'mid' ? this.attractFortresses : this.attractCastles;
        
        const target = group.create(x, -50, assetKey);
        target.setScale(0.5)
            .setDepth(-1)
            .setBlendMode(Phaser.BlendModes.MULTIPLY)
            .setAngle(Phaser.Math.Between(0, 360));
        
        // Very slow, calm velocity
        target.setVelocityY(50);
        
        // Occasionally fire a bullet (30% chance)
        if (Math.random() < 0.3) {
            this.time.addEvent({
                delay: Phaser.Math.Between(1500, 3500),
                callback: () => {
                    if (target.active && target.y > 50 && target.y < this.sys.game.config.height - 50) {
                        this.fireAttractBullet(target, tier === 'mid' ? 0x9999ff : 0xff99ff);
                    }
                }
            });
        }
    }

    fireAttractBullet(source, tint) {
        const bullet = this.attractBullets.create(source.x, source.y, 'enemyBullet');
        bullet.setScale(1.2)
            .setTint(tint)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.6);
        
        // Fire downward with slight angle variation
        const angle = 90 + Phaser.Math.Between(-15, 15);
        this.physics.velocityFromAngle(angle, 150, bullet.body.velocity);
        bullet.setAngle(angle - 90);
    }

    loadHighScores() {
        const s = localStorage.getItem('highScores');
        this.highScores = s ? JSON.parse(s) : [];
        if (this.highScores.length === 0) {
            for (let i = 0; i < 20; i++) {
                this.highScores.push({
                    initials: 'AAA',
                    score: 105000 - i * 5000
                });
            }
        }
    }
}
// Preload scene to load all game assets
class PreloadScene extends Phaser.Scene {
    constructor() {
        super({
            key: 'PreloadScene'
        });
    }
    preload() {
        ENC2()?.preload(this);
        // Load WebFont script
        this.load.script('webfont', 'vendor/webfont.js');
        // Load image assets
        const images = [{
            key: 'hero-ship1',
            url: 'assets/cdn/vehicle-12.png.png'
        }, {
            key: 'bullet',
            url: 'assets/cdn/Shot5.png.png'
        }, {
            key: 'enemy-ship1',
            url: 'assets/cdn/ship_1.png.png'
        }, {
            key: 'enemyBullet',
            url: 'assets/cdn/Shot6.png.png'
        }, {
            key: 'pcat',
            url: 'assets/cdn/pcat01.png'
        }, {
            key: 'red',
            url: 'assets/cdn/klipartz.com.png.png'
        }, {
            key: 'background',
            url: 'assets/cdn/Starfield_01-1024x1024.png.png'
        }, {
            key: 'boss',
            url: 'assets/cdn/boss.png.png'
        }, {
            key: 'shotgreen',
            url: 'assets/cdn/shotgreen.png.png'
        }, {
            key: 'ships2',
            url: 'assets/cdn/ships2.jpg'
        }, {
            key: 'ships1',
            url: 'assets/cdn/ships1.jpg'
        }, {
            key: 'enemies4',
            url: 'assets/cdn/enemies4.jpg'
        }, {
            key: 'enemies3',
            url: 'assets/cdn/enemies3.jpg'
        }, {
            key: 'enemies2',
            url: 'assets/cdn/enemies2.jpg'
        }, {
            key: 'terraintarget1',
            url: 'assets/cdn/terraintarget1.jpg'
        }, {
            key: 'terraintarget2',
            url: 'assets/cdn/terraintarget5.jpg.webp'
        }, {
            key: 'terraintarget3',
            url: 'assets/cdn/terraintarget6.jpg.webp'
        }, {
            key: 'terraintarget4',
            url: 'assets/cdn/terraintarget7.jpg.webp'
        }, {
            key: 'terraintarget5',
            url: 'assets/cdn/terraintarget5.jpg.webp'
        }, {
            key: 'terraintarget6',
            url: 'assets/cdn/terraintarget6.jpg.webp'
        }, {
            key: 'terraintarget7',
            url: 'assets/cdn/terraintarget7.jpg.webp'
        }, {
            key: 'terraintarget8',
            url: 'assets/cdn/terraintarget8.jpg.webp'
        }, {
            key: 'terraintarget9',
            url: 'assets/cdn/terraintarget9.jpg.webp'
        }, {
            key: 'terraintarget10',
            url: 'assets/cdn/terraintarget10.jpg.webp'
        }, {
            key: 'terraintarget11',
            url: 'assets/cdn/terraintarget11.jpg.webp'
        }, {
            key: 'terraintarget12',
            url: 'assets/cdn/terraintarget12.jpg.webp'
        }, {
            key: 'terraintarget13',
            url: 'assets/cdn/terraintarget13.jpg.webp'
        }, {
            key: 'terraintarget14',
            url: 'assets/cdn/terraintarget14.jpg.webp'
        }, {
            key: 'terraintarget15',
            url: 'assets/cdn/terraintarget15.jpg.webp'
        }, {
            key: 'terraintarget16',
            url: 'assets/cdn/terraintarget16.jpg.webp'
        }, {
            key: 'terraintarget17',
            url: 'assets/cdn/terraintarget17.jpg.webp'
        }, {
            key: 'terraintarget18',
            url: 'assets/cdn/terraintarget18.jpg.webp'
        }, {
            key: 'terraintarget19',
            url: 'assets/cdn/terraintarget19.jpg.webp'
        }, {
            key: 'terraintarget20',
            url: 'assets/cdn/terraintarget20.jpg.webp'
        }, {
            key: 'terraintarget21',
            url: 'assets/cdn/terraintarget21.jpg.webp'
        }, {
            key: 'terraintarget22',
            url: 'assets/cdn/terraintarget22.jpg.webp'
        }, {
            key: 'terraintarget23',
            url: 'assets/cdn/terraintarget23.jpg.webp'
        }, {
            key: 'terraintarget24',
            url: 'assets/cdn/terraintarget24.jpg.webp'
        }, {
            key: 'terraintarget25',
            url: 'assets/cdn/terraintarget25.jpg.webp'
        }, {
            key: 'terraintarget26',
            url: 'assets/cdn/terraintarget26.jpg.webp'
        }, {
            key: 'terraintarget27',
            url: 'assets/cdn/terraintarget27.jpg.webp'
        }, {
            key: 'terraintarget28',
            url: 'assets/cdn/terraintarget28.jpg.webp'
        }, {
            key: 'terraintarget29',
            url: 'assets/cdn/terraintarget29.jpg.webp'
        }, {
            key: 'terraintarget30',
            url: 'assets/cdn/terraintarget30.jpg.webp'
        }, {
            key: 'terraintarget31',
            url: 'assets/cdn/terraintarget31.jpg.webp'
        }, {
            key: 'terraintarget32',
            url: 'assets/cdn/terraintarget32.jpg.webp'
        }, {
            key: 'air01',
            url: 'assets/cdn/air01.png.webp'
        }, {
            key: 'air02',
            url: 'assets/cdn/air02.png.webp'
        }, {
            key: 'air03',
            url: 'assets/cdn/air03.png.webp'
        }, {
            key: 'air04',
            url: 'assets/cdn/air04.png.webp'
        }, {
            key: 'air05',
            url: 'assets/cdn/air05.png.webp'
        }, {
            key: 'air06',
            url: 'assets/cdn/air06.png.webp'
        }, {
            key: 'air07',
            url: 'assets/cdn/air07.png.webp'
        }, {
            key: 'air08',
            url: 'assets/cdn/air08.png.webp'
        }, {
            key: 'air09',
            url: 'assets/cdn/air09.png.webp'
        }, {
            key: 'air10',
            url: 'assets/cdn/air10.png.webp'
        }, {
            key: 'air11',
            url: 'assets/cdn/air11.png.webp'
        }, {
            key: 'air12',
            url: 'assets/cdn/air12.png.webp'
        }, {
            key: 'air13',
            url: 'assets/cdn/air13.png.webp'
        }, {
            key: 'air14',
            url: 'assets/cdn/air14.png.webp'
        }, {
            key: 'air15',
            url: 'assets/cdn/air15.png.webp'
        }, {
            key: 'air16',
            url: 'assets/cdn/air16.png.webp'
        }, {
            key: 'air17',
            url: 'assets/cdn/air17.png.webp'
        }, {
            key: 'air18',
            url: 'assets/cdn/air18.png.webp'
        }, {
            key: 'air19',
            url: 'assets/cdn/air19.png.webp'
        }, {
            key: 'air20',
            url: 'assets/cdn/air20.png.webp'
        }, {
            key: 'air21',
            url: 'assets/cdn/air21.png.webp'
        }, {
            key: 'air22',
            url: 'assets/cdn/air22.png.webp'
        }, {
            key: 'air23',
            url: 'assets/cdn/air23.png.webp'
        }, {
            key: 'air24',
            url: 'assets/cdn/air24.png.webp'
        }, {
            key: 'air25',
            url: 'assets/cdn/air25.png.webp'
        }, {
            key: 'air26',
            url: 'assets/cdn/air26.png.webp'
        }, {
            key: 'air27',
            url: 'assets/cdn/air27.png.webp'
        }, {
            key: 'air28',
            url: 'assets/cdn/air28.png.webp'
        }, {
            key: 'air29',
            url: 'assets/cdn/air29.png.webp'
        }, {
            key: 'air30',
            url: 'assets/cdn/air30.png.webp'
        }, {
            key: 'air31',
            url: 'assets/cdn/air31.png.webp'
        }, {
            key: 'air32',
            url: 'assets/cdn/air32.png.webp'
        }, {
            key: 'intboss01',
            url: 'assets/cdn/intboss01.png.webp'
        }, {
            key: 'intboss02',
            url: 'assets/cdn/intboss02.png.webp'
        }, {
            key: 'intboss03',
            url: 'assets/cdn/intboss03.png.webp'
        }, {
            key: 'intboss04',
            url: 'assets/cdn/intboss04.png.webp'
        }, {
            key: 'intboss05',
            url: 'assets/cdn/intboss05.png.webp'
        }, {
            key: 'intboss06',
            url: 'assets/cdn/intboss06.png.webp'
        }, {
            key: 'intboss07',
            url: 'assets/cdn/intboss07.png.webp'
        }, {
            key: 'intboss08',
            url: 'assets/cdn/intboss08.png.webp'
        }, {
            key: 'intboss09',
            url: 'assets/cdn/intboss09.png.webp'
        }, {
            key: 'intboss10',
            url: 'assets/cdn/intboss10.png.webp'
        }, {
            key: 'intboss11',
            url: 'assets/cdn/intboss11.png.webp'
        }, {
            key: 'intboss12',
            url: 'assets/cdn/intboss12.png.webp'
        }, {
            key: 'intboss13',
            url: 'assets/cdn/intboss13.png.webp'
        }, {
            key: 'intboss14',
            url: 'assets/cdn/intboss14.png.webp'
        }, {
            key: 'intboss15',
            url: 'assets/cdn/intboss15.png.webp'
        }, {
            key: 'intboss16',
            url: 'assets/cdn/intboss16.png.webp'
        }, {
            key: 'castle04',
            url: 'assets/cdn/castle04.jpg'
        }, {
            key: 'castle01',
            url: 'assets/cdn/castle01.jpg'
        }, {
            key: 'castle03',
            url: 'assets/cdn/castle03.jpg'
        }, {
            key: 'castle02',
            url: 'assets/cdn/castle02.jpg'
        }, {
            key: 'fortress05',
            url: 'assets/cdn/fortress05.jpg'
        }, {
            key: 'fortress04',
            url: 'assets/cdn/fortress04.jpg'
        }, {
            key: 'fortress03',
            url: 'assets/cdn/fortress03.jpg'
        }, {
            key: 'fortress01',
            url: 'assets/cdn/fortress01.jpg'
        }, {
            key: 'fortress02',
            url: 'assets/cdn/fortress02.jpg'
        }, {
            key: 'ground05',
            url: 'assets/cdn/ground05.jpg'
        }, {
            key: 'ground04',
            url: 'assets/cdn/ground04.jpg'
        }, {
            key: 'ground03',
            url: 'assets/cdn/ground03.jpg'
        }, {
            key: 'ground01',
            url: 'assets/cdn/ground01.jpg'
        }, {
            key: 'ground02',
            url: 'assets/cdn/ground02.jpg'
        }, {
            key: 'pcat01',
            url: 'assets/cdn/pcat01.png'
        }, {
            key: 'pcat02',
            url: 'assets/cdn/pcat02.png'
        }, {
            key: 'pcat03',
            url: 'assets/cdn/pcat03.png'
        }, {
            key: 'pcat04',
            url: 'assets/cdn/pcat04.png'
        }, {
            key: 'pcat05',
            url: 'assets/cdn/pcat05.png'
        }, {
            key: 'pcat06',
            url: 'assets/cdn/pcat06.png'
        }, {
            key: 'pcat07',
            url: 'assets/cdn/pcat07.png'
        }, {
            key: 'pcat08',
            url: 'assets/cdn/pcat08.png'
        }, {
            key: 'pcat09',
            url: 'assets/cdn/pcat09.png'
        }, {
            key: 'pcat10',
            url: 'assets/cdn/pcat10.jpg'
        }, {
            key: 'mouse01',
            url: 'assets/cdn/mouse01.png'
        }, {
            key: 'mouse02',
            url: 'assets/cdn/mouse02.png'
        }, {
            key: 'mouse03',
            url: 'assets/cdn/mouse03.png'
        }, {
            key: 'mouse04',
            url: 'assets/cdn/mouse04.png'
        }, {
            key: 'mouse05',
            url: 'assets/cdn/mouse05.png'
        }, {
            key: 'bird01',
            url: 'assets/cdn/bird01.png'
        }, {
            key: 'bird02',
            url: 'assets/cdn/bird02.png'
        }, {
            key: 'bird03',
            url: 'assets/cdn/bird03.png'
        }, {
            key: 'bird04',
            url: 'assets/cdn/bird04.png'
        }, {
            key: 'bird05',
            url: 'assets/cdn/bird05.png'
        }, {
            key: 'dogship',
            url: 'assets/cdn/dogship.png'
        }];
        images.forEach(({
            key,
            url
        }) => this.load.image(key, url));
        // Load audio assets
        const audio = [{
            key: 'shootSound',
            url: 'assets/cdn/shotsound.wav.wav'
        }, {
            key: 'gameOverSound',
            url: 'assets/cdn/gameover.wav.wav'
        }, {
            key: 'enemyExplosionSound',
            url: 'assets/cdn/enemyexplosion.wav.wav'
        }, {
            key: 'playerHitSound',
            url: 'assets/cdn/playerhit.wav.wav'
        }, {
            key: 'bossSpawnSound',
            url: 'assets/cdn/bossspawn.wav.wav'
        }, {
            key: 'bgm1',
            url: 'assets/cdn/bgm1.mp3'
        }, {
            key: 'bgm2',
            url: 'assets/cdn/bgm2.mp3'
        }, {
            key: 'bgm3',
            url: 'assets/cdn/bgm3.mp3'
        }, {
            key: 'bgm4',
            url: 'assets/cdn/bgm4.mp3'
        }, {
            key: 'bgm5',
            url: 'assets/cdn/bgm5.mp3'
        }, {
            key: 'bossmusic1',
            url: 'assets/cdn/bossmusic1.mp3'
        }, {
            key: 'bossmusic2',
            url: 'assets/cdn/bossmusic2.mp3'
        }, {
            key: 'bossmusic3',
            url: 'assets/cdn/bossmusic3.mp3'
        }, {
            key: 'bossmusic4',
            url: 'assets/cdn/bossmusic4.mp3'
        }, {
            key: 'bossmusic5',
            url: 'assets/cdn/bossmusic5.mp3'
        }, {
            key: 'dogShipMusic',
            url: 'assets/cdn/dogship.mp3'
        }];
        audio.forEach(({
            key,
            url
        }) => this.load.audio(key, url));
        // Load spritesheet
        this.load.spritesheet('cat_sheet', 'assets/cdn/cat_sheet_JPG.jpg', {
            frameWidth: 36,
            frameHeight: 19
        });
    }
    // Start game scene after loading
    create() {
        WebFont.load({
            custom: {
                families: ['Press Start 2P'],
                urls: ['vendor/fonts/fonts.css']
            },
            active: () => {
                this.scene.start('SplashScreen');
            }
        });
    }
}

// Game configuration
const config = {
    type: Phaser.AUTO,
    parent: 'renderDiv',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    width: 800,
    height: 600,
    scene: [PreloadScene, SplashScreen, GameScene],
    physics: {
        default: 'arcade',
        arcade: {
            gravity: {
                y: 0
            },
            debug: false
        }
    }
};
window.phaserGame = new Phaser.Game(config);