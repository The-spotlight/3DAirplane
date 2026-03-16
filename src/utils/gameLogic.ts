import { Position, Size, Player, Enemy, Bullet, Explosion, GameObject, PowerUp, PowerUpType } from '../types/game'

export const CANVAS_WIDTH = 800
export const CANVAS_HEIGHT = 600

// 3D 游戏区域：扩大移动空间，避免“挤在一小块”
export const GAME_WIDTH = 90
export const GAME_HEIGHT = 70
export const GAME_DEPTH = 320

export const PLAYER_SIZE: Size = { width: 3, height: 3 }
export const PLAYER_SPEED = 1.2
export const PLAYER_START_POSITION: Position = {
  x: 0,
  y: 0,
  z: GAME_DEPTH / 2 - 20
}

export const BULLET_SIZE: Size = { width: 0.5, height: 1 }
export const PLAYER_BULLET_SPEED = 3
export const ENEMY_BULLET_SPEED = 2

export const ENEMY_SIZES: Record<string, Size> = {
  normal: { width: 4, height: 4 },
  fast: { width: 3, height: 3 },
  boss: { width: 8, height: 8 }
}

// 降低敌人追击速度，避免“追着打几秒就死”
export const ENEMY_SPEEDS: Record<string, number> = {
  normal: 0.32,
  fast: 0.48,
  boss: 0.22
}

export const ENEMY_SCORES: Record<string, number> = {
  normal: 10,
  fast: 20,
  boss: 50
}

export function checkCollision(obj1: GameObject, obj2: GameObject): boolean {
  // 3D AABB 碰撞检测
  const obj1HalfWidth = obj1.size.width / 2
  const obj1HalfHeight = obj1.size.height / 2
  const obj1HalfDepth = obj1.size.width / 2
  
  const obj2HalfWidth = obj2.size.width / 2
  const obj2HalfHeight = obj2.size.height / 2
  const obj2HalfDepth = obj2.size.width / 2
  
  return (
    obj1.position.x - obj1HalfWidth < obj2.position.x + obj2HalfWidth &&
    obj1.position.x + obj1HalfWidth > obj2.position.x - obj2HalfWidth &&
    obj1.position.y - obj1HalfHeight < obj2.position.y + obj2HalfHeight &&
    obj1.position.y + obj1HalfHeight > obj2.position.y - obj2HalfHeight &&
    obj1.position.z - obj1HalfDepth < obj2.position.z + obj2HalfDepth &&
    obj1.position.z + obj1HalfDepth > obj2.position.z - obj2HalfDepth
  )
}

export function createEnemy(type: 'normal' | 'fast' | 'boss' = 'normal'): Enemy {
  const size = ENEMY_SIZES[type]
  return {
    position: {
      x: (Math.random() - 0.5) * GAME_WIDTH,
      y: (Math.random() - 0.5) * GAME_HEIGHT,
      z: -GAME_DEPTH / 2 - size.height
    },
    size,
    speed: ENEMY_SPEEDS[type],
    active: true,
    type,
    score: ENEMY_SCORES[type]
  }
}

export function createBullet(
  position: Position,
  owner: 'player' | 'enemy'
): Bullet {
  return {
    position: { ...position },
    size: BULLET_SIZE,
    speed: owner === 'player' ? PLAYER_BULLET_SPEED : ENEMY_BULLET_SPEED,
    active: true,
    owner
  }
}

export function createExplosion(position: Position): Explosion {
  return {
    position: { ...position },
    frame: 0,
    maxFrames: 20
  }
}

export function updatePlayerPosition(
  player: Player,
  keys: Set<string>
): void {
  const halfWidth = GAME_WIDTH / 2
  const halfHeight = GAME_HEIGHT / 2
  const halfDepth = GAME_DEPTH / 2
  const effectiveSpeed = player.speed * (player.speedMultiplier || 1)
  
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) {
    player.position.x = Math.max(-halfWidth + player.size.width / 2, player.position.x - effectiveSpeed)
  }
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) {
    player.position.x = Math.min(halfWidth - player.size.width / 2, player.position.x + effectiveSpeed)
  }
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) {
    player.position.y = Math.min(halfHeight - player.size.height / 2, player.position.y + effectiveSpeed)
  }
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) {
    player.position.y = Math.max(-halfHeight + player.size.height / 2, player.position.y - effectiveSpeed)
  }
  if (keys.has('q') || keys.has('Q')) {
    player.position.z = Math.max(-halfDepth, player.position.z - effectiveSpeed)
  }
  if (keys.has('e') || keys.has('E')) {
    player.position.z = Math.min(halfDepth, player.position.z + effectiveSpeed)
  }
}

export const POWER_UP_SIZES: Record<PowerUpType, Size> = {
  shield: { width: 2.5, height: 2.5 },
  doubleDamage: { width: 2.5, height: 2.5 },
  health: { width: 2.5, height: 2.5 },
  speed: { width: 2.5, height: 2.5 },
  clearAll: { width: 2.5, height: 2.5 }
}

export const POWER_UP_COLORS: Record<PowerUpType, number> = {
  shield: 0x3b82f6,
  doubleDamage: 0xef4444,
  health: 0x10b981,
  speed: 0xf59e0b,
  clearAll: 0x8b5cf6
}

export const POWER_UP_DURATIONS: Record<PowerUpType, number> = {
  shield: 10000,
  doubleDamage: 15000,
  health: 0,
  speed: 10000,
  clearAll: 0
}

export const POWER_UP_SPEED = 0.2

export function createPowerUp(type: PowerUpType, position?: Position): PowerUp {
  const size = POWER_UP_SIZES[type]
  return {
    position: position || {
      x: (Math.random() - 0.5) * GAME_WIDTH,
      y: (Math.random() - 0.5) * GAME_HEIGHT,
      z: -GAME_DEPTH / 2 - size.height
    },
    size,
    speed: POWER_UP_SPEED,
    active: true,
    type,
    rotation: { x: 0, y: 0, z: 0 }
  }
}
