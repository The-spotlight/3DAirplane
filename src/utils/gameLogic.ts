import { Position, Size, Player, Enemy, Bullet, Explosion, GameObject, PowerUp, PowerUpType, PowerUpConfig } from '../types/game'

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
  keys: Set<string>,
  speedMultiplier: number = 1
): void {
  const halfWidth = GAME_WIDTH / 2
  const halfHeight = GAME_HEIGHT / 2
  const halfDepth = GAME_DEPTH / 2
  const actualSpeed = player.speed * speedMultiplier
  
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) {
    player.position.x = Math.max(-halfWidth + player.size.width / 2, player.position.x - actualSpeed)
  }
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) {
    player.position.x = Math.min(halfWidth - player.size.width / 2, player.position.x + actualSpeed)
  }
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) {
    player.position.y = Math.min(halfHeight - player.size.height / 2, player.position.y + actualSpeed)
  }
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) {
    player.position.y = Math.max(-halfHeight + player.size.height / 2, player.position.y - actualSpeed)
  }
  if (keys.has('q') || keys.has('Q')) {
    player.position.z = Math.max(-halfDepth, player.position.z - actualSpeed)
  }
  if (keys.has('e') || keys.has('E')) {
    player.position.z = Math.min(halfDepth, player.position.z + actualSpeed)
  }
}

// 道具配置
export const POWER_UP_CONFIG: PowerUpConfig = {
  shield: { duration: 5000, probability: 0.15 },
  power: { duration: 8000, probability: 0.20 },
  health: { healAmount: 30, probability: 0.25 },
  speed: { duration: 6000, multiplier: 1.5, probability: 0.20 },
  clear: { probability: 0.20 }
}

// 道具尺寸
export const POWER_UP_SIZE: Size = { width: 2, height: 2 }

// 创建道具
export function createPowerUp(type: PowerUpType, position: Position): PowerUp {
  return {
    position: { ...position },
    size: POWER_UP_SIZE,
    speed: 0.5,
    active: true,
    type,
    rotation: 0
  }
}

// 随机生成道具类型
export function getRandomPowerUpType(): PowerUpType | null {
  const rand = Math.random()
  let cumulative = 0
  
  const types: PowerUpType[] = ['shield', 'power', 'health', 'speed', 'clear']
  
  for (const type of types) {
    cumulative += POWER_UP_CONFIG[type].probability
    if (rand < cumulative) {
      return type
    }
  }
  
  return null
}

// 更新道具位置和旋转
export function updatePowerUp(powerUp: PowerUp): void {
  powerUp.position.z += powerUp.speed
  powerUp.rotation += 0.05
}

// 获取道具颜色
export function getPowerUpColor(type: PowerUpType): number {
  const colors: Record<PowerUpType, number> = {
    shield: 0x00ffff,
    power: 0xff6600,
    health: 0x00ff00,
    speed: 0xffff00,
    clear: 0xff00ff
  }
  return colors[type]
}

// 获取道具名称
export function getPowerUpName(type: PowerUpType): string {
  const names: Record<PowerUpType, string> = {
    shield: '护盾',
    power: '火力增强',
    health: '生命恢复',
    speed: '速度提升',
    clear: '全屏清除'
  }
  return names[type]
}
