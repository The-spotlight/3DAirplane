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
  keys: Set<string>
): void {
  const halfWidth = GAME_WIDTH / 2
  const halfHeight = GAME_HEIGHT / 2
  const halfDepth = GAME_DEPTH / 2
  
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) {
    player.position.x = Math.max(-halfWidth + player.size.width / 2, player.position.x - player.speed)
  }
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) {
    player.position.x = Math.min(halfWidth - player.size.width / 2, player.position.x + player.speed)
  }
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) {
    player.position.y = Math.min(halfHeight - player.size.height / 2, player.position.y + player.speed)
  }
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) {
    player.position.y = Math.max(-halfHeight + player.size.height / 2, player.position.y - player.speed)
  }
  if (keys.has('q') || keys.has('Q')) {
    player.position.z = Math.max(-halfDepth, player.position.z - player.speed)
  }
  if (keys.has('e') || keys.has('E')) {
    player.position.z = Math.min(halfDepth, player.position.z + player.speed)
  }
}

export const POWER_UP_SIZE: Size = { width: 2.5, height: 2.5 }

export const POWER_UP_CONFIGS: Record<PowerUpType, PowerUpConfig> = {
  shield: {
    type: 'shield',
    name: '护盾',
    description: '临时无敌',
    duration: 8000,
    dropChance: 0.12,
    color: 0x00ffff,
    icon: '🛡️'
  },
  firepower: {
    type: 'firepower',
    name: '火力增强',
    description: '双倍伤害',
    duration: 10000,
    dropChance: 0.15,
    color: 0xff4500,
    icon: '🔥'
  },
  health: {
    type: 'health',
    name: '生命恢复',
    description: '恢复30点生命',
    duration: 0,
    dropChance: 0.18,
    color: 0x00ff00,
    icon: '❤️'
  },
  speed: {
    type: 'speed',
    name: '速度提升',
    description: '移动速度翻倍',
    duration: 12000,
    dropChance: 0.20,
    color: 0xffff00,
    icon: '⚡'
  },
  clearAll: {
    type: 'clearAll',
    name: '全屏清除',
    description: '清除所有敌机',
    duration: 0,
    dropChance: 0.08,
    color: 0xff00ff,
    icon: '💥'
  }
}

export function createPowerUp(position: Position, type?: PowerUpType): PowerUp {
  const selectedType = type || selectRandomPowerUpType()
  
  if (!POWER_UP_CONFIGS[selectedType]) {
    console.warn(`Invalid power-up type: ${selectedType}, falling back to health`)
    return {
      position: { x: position.x ?? 0, y: position.y ?? 0, z: position.z ?? 0 },
      size: POWER_UP_SIZE,
      speed: 0.3,
      active: true,
      type: 'health',
      rotation: 0
    }
  }
  
  return {
    position: { 
      x: position.x ?? 0, 
      y: position.y ?? 0, 
      z: position.z ?? 0 
    },
    size: POWER_UP_SIZE,
    speed: 0.3,
    active: true,
    type: selectedType,
    rotation: 0
  }
}

export function selectRandomPowerUpType(): PowerUpType {
  const types = Object.keys(POWER_UP_CONFIGS) as PowerUpType[]
  
  if (types.length === 0) {
    return 'health'
  }
  
  const totalChance = types.reduce((sum, type) => {
    const chance = POWER_UP_CONFIGS[type]?.dropChance
    return sum + (typeof chance === 'number' && chance > 0 ? chance : 0)
  }, 0)
  
  if (totalChance <= 0) {
    return types[0] || 'health'
  }
  
  let random = Math.random() * totalChance
  
  for (const type of types) {
    const chance = POWER_UP_CONFIGS[type]?.dropChance ?? 0
    random -= chance
    if (random <= 0) {
      return type
    }
  }
  
  return types[types.length - 1] || 'health'
}

export function shouldDropPowerUp(enemyType: 'normal' | 'fast' | 'boss'): boolean {
  const dropChances: Record<string, number> = {
    boss: 0.8,
    fast: 0.25,
    normal: 0.15
  }
  
  const baseChance = dropChances[enemyType] ?? 0.1
  return Math.random() < baseChance
}

export function checkMilestone(score: number, lastMilestone: number): { reached: boolean; newMilestone: number } {
  const milestoneInterval = 500
  
  const safeScore = typeof score === 'number' && !isNaN(score) ? Math.max(0, score) : 0
  const safeLastMilestone = typeof lastMilestone === 'number' && !isNaN(lastMilestone) ? Math.max(0, lastMilestone) : 0
  
  const newMilestone = Math.floor(safeScore / milestoneInterval) * milestoneInterval
  return {
    reached: newMilestone > safeLastMilestone,
    newMilestone
  }
}

export function validatePowerUpType(type: unknown): PowerUpType | null {
  const validTypes: PowerUpType[] = ['shield', 'firepower', 'health', 'speed', 'clearAll']
  if (typeof type === 'string' && validTypes.includes(type as PowerUpType)) {
    return type as PowerUpType
  }
  return null
}

export function clampPosition(position: Position): Position {
  const halfWidth = GAME_WIDTH / 2
  const halfHeight = GAME_HEIGHT / 2
  const halfDepth = GAME_DEPTH / 2
  
  const safeX = typeof position.x === 'number' && !isNaN(position.x) ? position.x : 0
  const safeY = typeof position.y === 'number' && !isNaN(position.y) ? position.y : 0
  const safeZ = typeof position.z === 'number' && !isNaN(position.z) ? position.z : 0
  
  return {
    x: Math.max(-halfWidth, Math.min(halfWidth, safeX)),
    y: Math.max(-halfHeight, Math.min(halfHeight, safeY)),
    z: Math.max(-halfDepth, Math.min(halfDepth, safeZ))
  }
}
