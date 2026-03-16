import { describe, it, expect } from 'vitest'
import {
  checkCollision,
  createEnemy,
  createBullet,
  createExplosion,
  updatePlayerPosition,
  GAME_WIDTH,
  GAME_HEIGHT,
  GAME_DEPTH,
  ENEMY_SPEEDS,
  ENEMY_SCORES,
  PLAYER_SPEED,
  createPowerUp,
  selectRandomPowerUpType,
  shouldDropPowerUp,
  checkMilestone,
  POWER_UP_CONFIGS,
  POWER_UP_SIZE,
  validatePowerUpType,
  clampPosition
} from './gameLogic'
import type { Player, PowerUpType } from '../types/game'

describe('gameLogic', () => {
  describe('checkCollision', () => {
    it('returns true when two AABB boxes overlap', () => {
      const a = {
        position: { x: 0, y: 0, z: 0 },
        size: { width: 4, height: 4 },
        speed: 1,
        active: true
      }
      const b = {
        position: { x: 2, y: 0, z: 0 },
        size: { width: 4, height: 4 },
        speed: 1,
        active: true
      }
      expect(checkCollision(a, b)).toBe(true)
    })

    it('returns false when two AABB boxes do not overlap', () => {
      const a = {
        position: { x: 0, y: 0, z: 0 },
        size: { width: 2, height: 2 },
        speed: 1,
        active: true
      }
      const b = {
        position: { x: 10, y: 10, z: 10 },
        size: { width: 2, height: 2 },
        speed: 1,
        active: true
      }
      expect(checkCollision(a, b)).toBe(false)
    })

    it('returns false when just touching (no overlap)', () => {
      const a = {
        position: { x: 0, y: 0, z: 0 },
        size: { width: 2, height: 2 },
        speed: 1,
        active: true
      }
      const b = {
        position: { x: 2, y: 0, z: 0 },
        size: { width: 2, height: 2 },
        speed: 1,
        active: true
      }
      expect(checkCollision(a, b)).toBe(false)
    })
  })

  describe('createEnemy', () => {
    it('creates normal enemy with correct type and score', () => {
      const enemy = createEnemy('normal')
      expect(enemy.type).toBe('normal')
      expect(enemy.score).toBe(ENEMY_SCORES.normal)
      expect(enemy.speed).toBe(ENEMY_SPEEDS.normal)
      expect(enemy.active).toBe(true)
    })

    it('creates fast enemy with correct type and score', () => {
      const enemy = createEnemy('fast')
      expect(enemy.type).toBe('fast')
      expect(enemy.score).toBe(ENEMY_SCORES.fast)
      expect(enemy.speed).toBe(ENEMY_SPEEDS.fast)
    })

    it('creates boss enemy with correct type and score', () => {
      const enemy = createEnemy('boss')
      expect(enemy.type).toBe('boss')
      expect(enemy.score).toBe(ENEMY_SCORES.boss)
      expect(enemy.speed).toBe(ENEMY_SPEEDS.boss)
    })

    it('spawns enemy within game bounds (x, y)', () => {
      for (let i = 0; i < 20; i++) {
        const enemy = createEnemy('normal')
        const halfW = GAME_WIDTH / 2
        const halfH = GAME_HEIGHT / 2
        expect(enemy.position.x).toBeGreaterThanOrEqual(-halfW)
        expect(enemy.position.x).toBeLessThanOrEqual(halfW)
        expect(enemy.position.y).toBeGreaterThanOrEqual(-halfH)
        expect(enemy.position.y).toBeLessThanOrEqual(halfH)
      }
    })

    it('spawns enemy behind player (z negative enough)', () => {
      const enemy = createEnemy('normal')
      expect(enemy.position.z).toBeLessThanOrEqual(-GAME_DEPTH / 2)
    })
  })

  describe('createBullet', () => {
    it('creates player bullet with correct owner and position', () => {
      const pos = { x: 1, y: 2, z: 3 }
      const bullet = createBullet(pos, 'player')
      expect(bullet.owner).toBe('player')
      expect(bullet.position).toEqual(pos)
      expect(bullet.active).toBe(true)
    })

    it('creates enemy bullet with correct owner', () => {
      const pos = { x: 0, y: 0, z: 0 }
      const bullet = createBullet(pos, 'enemy')
      expect(bullet.owner).toBe('enemy')
    })
  })

  describe('createExplosion', () => {
    it('creates explosion with given position and frame 0', () => {
      const pos = { x: 5, y: 5, z: 5 }
      const exp = createExplosion(pos)
      expect(exp.position).toEqual(pos)
      expect(exp.frame).toBe(0)
      expect(exp.maxFrames).toBe(20)
    })
  })

  describe('updatePlayerPosition', () => {
    const halfW = GAME_WIDTH / 2

    it('clamps player within bounds when moving right', () => {
      const player: Player = {
        position: { x: halfW - 1, y: 0, z: 0 },
        size: { width: 3, height: 3 },
        speed: PLAYER_SPEED,
        active: true,
        health: 100,
        maxHealth: 100
      }
      updatePlayerPosition(player, new Set(['ArrowRight', 'd', 'D']))
      expect(player.position.x).toBeLessThanOrEqual(halfW - player.size.width / 2)
    })

    it('clamps player within bounds when moving left', () => {
      const player: Player = {
        position: { x: -halfW + 1, y: 0, z: 0 },
        size: { width: 3, height: 3 },
        speed: PLAYER_SPEED,
        active: true,
        health: 100,
        maxHealth: 100
      }
      updatePlayerPosition(player, new Set(['ArrowLeft', 'a', 'A']))
      expect(player.position.x).toBeGreaterThanOrEqual(-halfW + player.size.width / 2)
    })

    it('moves player with ArrowUp', () => {
      const player: Player = {
        position: { x: 0, y: 0, z: 0 },
        size: { width: 3, height: 3 },
        speed: PLAYER_SPEED,
        active: true,
        health: 100,
        maxHealth: 100
      }
      updatePlayerPosition(player, new Set(['ArrowUp']))
      expect(player.position.y).toBe(PLAYER_SPEED)
    })

    it('moves player with Q/E on z-axis', () => {
      const player: Player = {
        position: { x: 0, y: 0, z: 0 },
        size: { width: 3, height: 3 },
        speed: PLAYER_SPEED,
        active: true,
        health: 100,
        maxHealth: 100
      }
      updatePlayerPosition(player, new Set(['q']))
      expect(player.position.z).toBe(-PLAYER_SPEED)
      updatePlayerPosition(player, new Set(['e']))
      expect(player.position.z).toBe(0)
    })
  })

  describe('level formula', () => {
    it('level = floor(score/500) + 1', () => {
      expect(Math.floor(0 / 500) + 1).toBe(1)
      expect(Math.floor(499 / 500) + 1).toBe(1)
      expect(Math.floor(500 / 500) + 1).toBe(2)
      expect(Math.floor(1000 / 500) + 1).toBe(3)
    })
  })

  describe('createPowerUp', () => {
    it('creates power-up with specified type', () => {
      const pos = { x: 10, y: 20, z: 30 }
      const powerUp = createPowerUp(pos, 'shield')
      expect(powerUp.type).toBe('shield')
      expect(powerUp.position).toEqual(pos)
      expect(powerUp.active).toBe(true)
      expect(powerUp.rotation).toBe(0)
      expect(powerUp.size).toEqual(POWER_UP_SIZE)
    })

    it('creates power-up with random type when type not specified', () => {
      const pos = { x: 0, y: 0, z: 0 }
      const validTypes: PowerUpType[] = ['shield', 'firepower', 'health', 'speed', 'clearAll']
      
      for (let i = 0; i < 50; i++) {
        const powerUp = createPowerUp(pos)
        expect(validTypes).toContain(powerUp.type)
      }
    })

    it('creates independent power-up instances', () => {
      const pos = { x: 5, y: 5, z: 5 }
      const powerUp1 = createPowerUp(pos, 'health')
      const powerUp2 = createPowerUp(pos, 'health')
      
      powerUp1.rotation = 10
      expect(powerUp2.rotation).toBe(0)
    })

    it('creates power-up with correct speed', () => {
      const powerUp = createPowerUp({ x: 0, y: 0, z: 0 }, 'speed')
      expect(powerUp.speed).toBe(0.3)
    })
  })

  describe('selectRandomPowerUpType', () => {
    it('returns a valid power-up type', () => {
      const validTypes: PowerUpType[] = ['shield', 'firepower', 'health', 'speed', 'clearAll']
      
      for (let i = 0; i < 100; i++) {
        const type = selectRandomPowerUpType()
        expect(validTypes).toContain(type)
      }
    })

    it('distribution roughly matches configured probabilities', () => {
      const iterations = 1000
      const counts: Record<PowerUpType, number> = {
        shield: 0,
        firepower: 0,
        health: 0,
        speed: 0,
        clearAll: 0
      }
      
      for (let i = 0; i < iterations; i++) {
        const type = selectRandomPowerUpType()
        counts[type]++
      }
      
      const totalChance = Object.values(POWER_UP_CONFIGS).reduce((sum, c) => sum + c.dropChance, 0)
      
      for (const type of Object.keys(counts) as PowerUpType[]) {
        const expectedRatio = POWER_UP_CONFIGS[type].dropChance / totalChance
        const actualRatio = counts[type] / iterations
        expect(Math.abs(actualRatio - expectedRatio)).toBeLessThan(0.1)
      }
    })
  })

  describe('shouldDropPowerUp', () => {
    it('boss has highest drop chance', () => {
      let bossDrops = 0
      for (let i = 0; i < 100; i++) {
        if (shouldDropPowerUp('boss')) bossDrops++
      }
      expect(bossDrops).toBeGreaterThan(60)
    })

    it('fast enemy has medium drop chance', () => {
      let fastDrops = 0
      for (let i = 0; i < 100; i++) {
        if (shouldDropPowerUp('fast')) fastDrops++
      }
      expect(fastDrops).toBeGreaterThan(10)
      expect(fastDrops).toBeLessThan(50)
    })

    it('normal enemy has lowest drop chance', () => {
      let normalDrops = 0
      for (let i = 0; i < 100; i++) {
        if (shouldDropPowerUp('normal')) normalDrops++
      }
      expect(normalDrops).toBeLessThan(30)
    })
  })

  describe('checkMilestone', () => {
    it('detects milestone at 500', () => {
      const result = checkMilestone(500, 0)
      expect(result.reached).toBe(true)
      expect(result.newMilestone).toBe(500)
    })

    it('detects milestone at 1000', () => {
      const result = checkMilestone(1000, 500)
      expect(result.reached).toBe(true)
      expect(result.newMilestone).toBe(1000)
    })

    it('no milestone when score unchanged', () => {
      const result = checkMilestone(400, 0)
      expect(result.reached).toBe(false)
      expect(result.newMilestone).toBe(0)
    })

    it('no milestone when already passed', () => {
      const result = checkMilestone(600, 500)
      expect(result.reached).toBe(false)
      expect(result.newMilestone).toBe(500)
    })

    it('handles zero score', () => {
      const result = checkMilestone(0, 0)
      expect(result.reached).toBe(false)
      expect(result.newMilestone).toBe(0)
    })

    it('handles large scores', () => {
      const result = checkMilestone(5000, 4500)
      expect(result.reached).toBe(true)
      expect(result.newMilestone).toBe(5000)
    })
  })

  describe('POWER_UP_CONFIGS', () => {
    it('all power-up types have valid configurations', () => {
      const types: PowerUpType[] = ['shield', 'firepower', 'health', 'speed', 'clearAll']
      
      for (const type of types) {
        const config = POWER_UP_CONFIGS[type]
        expect(config.type).toBe(type)
        expect(config.name).toBeTruthy()
        expect(config.description).toBeTruthy()
        expect(config.duration).toBeGreaterThanOrEqual(0)
        expect(config.dropChance).toBeGreaterThan(0)
        expect(config.dropChance).toBeLessThanOrEqual(1)
        expect(config.color).toBeGreaterThan(0)
        expect(config.icon).toBeTruthy()
      }
    })

    it('instant effects have zero duration', () => {
      expect(POWER_UP_CONFIGS.health.duration).toBe(0)
      expect(POWER_UP_CONFIGS.clearAll.duration).toBe(0)
    })

    it('timed effects have positive duration', () => {
      expect(POWER_UP_CONFIGS.shield.duration).toBeGreaterThan(0)
      expect(POWER_UP_CONFIGS.firepower.duration).toBeGreaterThan(0)
      expect(POWER_UP_CONFIGS.speed.duration).toBeGreaterThan(0)
    })
  })

  describe('validatePowerUpType', () => {
    it('returns type for valid power-up types', () => {
      expect(validatePowerUpType('shield')).toBe('shield')
      expect(validatePowerUpType('firepower')).toBe('firepower')
      expect(validatePowerUpType('health')).toBe('health')
      expect(validatePowerUpType('speed')).toBe('speed')
      expect(validatePowerUpType('clearAll')).toBe('clearAll')
    })

    it('returns null for invalid types', () => {
      expect(validatePowerUpType('invalid')).toBeNull()
      expect(validatePowerUpType('')).toBeNull()
      expect(validatePowerUpType(null)).toBeNull()
      expect(validatePowerUpType(undefined)).toBeNull()
      expect(validatePowerUpType(123)).toBeNull()
      expect(validatePowerUpType({})).toBeNull()
    })
  })

  describe('clampPosition', () => {
    it('clamps position within game bounds', () => {
      const pos = { x: 1000, y: 1000, z: 1000 }
      const clamped = clampPosition(pos)
      
      expect(clamped.x).toBeLessThanOrEqual(GAME_WIDTH / 2)
      expect(clamped.x).toBeGreaterThanOrEqual(-GAME_WIDTH / 2)
      expect(clamped.y).toBeLessThanOrEqual(GAME_HEIGHT / 2)
      expect(clamped.y).toBeGreaterThanOrEqual(-GAME_HEIGHT / 2)
      expect(clamped.z).toBeLessThanOrEqual(GAME_DEPTH / 2)
      expect(clamped.z).toBeGreaterThanOrEqual(-GAME_DEPTH / 2)
    })

    it('preserves valid positions', () => {
      const pos = { x: 0, y: 0, z: 0 }
      const clamped = clampPosition(pos)
      expect(clamped).toEqual(pos)
    })

    it('handles negative values', () => {
      const pos = { x: -1000, y: -1000, z: -1000 }
      const clamped = clampPosition(pos)
      
      expect(clamped.x).toBe(-GAME_WIDTH / 2)
      expect(clamped.y).toBe(-GAME_HEIGHT / 2)
      expect(clamped.z).toBe(-GAME_DEPTH / 2)
    })

    it('handles undefined/null values gracefully', () => {
      const pos = { x: undefined as unknown as number, y: null as unknown as number, z: NaN }
      const clamped = clampPosition(pos)
      
      expect(clamped.x).toBe(0)
      expect(clamped.y).toBe(0)
      expect(clamped.z).toBe(0)
    })
  })

  describe('edge cases', () => {
    it('createPowerUp handles missing position properties', () => {
      const pos = { x: undefined as unknown as number, y: undefined as unknown as number, z: undefined as unknown as number }
      const powerUp = createPowerUp(pos, 'health')
      
      expect(powerUp.position.x).toBe(0)
      expect(powerUp.position.y).toBe(0)
      expect(powerUp.position.z).toBe(0)
    })

    it('checkMilestone handles NaN', () => {
      const result = checkMilestone(NaN, NaN)
      expect(result.reached).toBe(false)
      expect(result.newMilestone).toBe(0)
    })

    it('checkMilestone handles negative scores', () => {
      const result = checkMilestone(-100, 0)
      expect(result.reached).toBe(false)
      expect(result.newMilestone).toBe(0)
    })

    it('shouldDropPowerUp handles unknown enemy type', () => {
      let drops = 0
      for (let i = 0; i < 100; i++) {
        if (shouldDropPowerUp('unknown' as 'normal')) drops++
      }
      expect(drops).toBeLessThan(30)
    })
  })
})
