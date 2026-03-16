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

export type PowerUpType = 'shield' | 'power' | 'health' | 'speed' | 'clear'

export interface PowerUp extends GameObject {
  type: PowerUpType
  rotation: number
}

export interface ActivePowerUp {
  type: PowerUpType
  remainingTime: number
  duration: number
}

export interface PowerUpConfig {
  shield: { duration: number; probability: number }
  power: { duration: number; probability: number }
  health: { healAmount: number; probability: number }
  speed: { duration: number; multiplier: number; probability: number }
  clear: { probability: number }
}

export interface GameState {
  score: number
  level: number
  lives: number
  gameOver: boolean
  paused: boolean
  started: boolean
}
