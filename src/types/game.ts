export interface Position {
  x: number
  y: number
  z: number
}

export interface Size {
  width: number
  height: number
}

export interface GameObject {
  position: Position
  size: Size
  speed: number
  active: boolean
}

export interface Player extends GameObject {
  health: number
  maxHealth: number
  damageMultiplier: number
  speedMultiplier: number
  shielded: boolean
}

export interface Enemy extends GameObject {
  type: 'normal' | 'fast' | 'boss'
  score: number
}

export interface Bullet extends GameObject {
  owner: 'player' | 'enemy'
}

export interface Explosion {
  position: Position
  frame: number
  maxFrames: number
}

export type PowerUpType = 'shield' | 'doubleDamage' | 'health' | 'speed' | 'clearAll'

export interface PowerUp extends GameObject {
  type: PowerUpType
  rotation: { x: number; y: number; z: number }
}

export interface ActivePowerUp {
  type: PowerUpType
  endTime: number
  active: boolean
}

export interface GameState {
  score: number
  level: number
  lives: number
  gameOver: boolean
  paused: boolean
  started: boolean
  activePowerUps: ActivePowerUp[]
}
