export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    // Load all assets
  }

  create() {
    // Create the visuals, music, sounds, animation
  }

  setupCamera() {
    this.cameras.main.setBackgroundColor('#0a0a0a');
  }

  update() {
    // Manage what happens within the scene
  }
}