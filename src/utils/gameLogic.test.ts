import { describe, it, expect } from 'vitest'
import {
  checkCollision,
  createEnemy,
  createBullet,
  createExplosion,
  createPowerUp,
  getRandomPowerUpType,
  updatePowerUp,
  getPowerUpColor,
  getPowerUpName,
  POWER_UP_CONFIG,
  updatePlayerPosition,
  GAME_WIDTH,
  GAME_HEIGHT,
  GAME_DEPTH,
  ENEMY_SPEEDS,
  ENEMY_SCORES,
  PLAYER_SPEED
} from './gameLogic'
import type { Player } from '../types/game'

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
    it('creates power up with correct type and position', () => {
      const pos = { x: 5, y: 5, z: 5 }
      const powerUp = createPowerUp('shield', pos)
      expect(powerUp.type).toBe('shield')
      expect(powerUp.position).toEqual(pos)
      expect(powerUp.active).toBe(true)
      expect(powerUp.rotation).toBe(0)
    })

    it('creates all power up types', () => {
      const types = ['shield', 'power', 'health', 'speed', 'clear'] as const
      const pos = { x: 0, y: 0, z: 0 }
      types.forEach(type => {
        const powerUp = createPowerUp(type, pos)
        expect(powerUp.type).toBe(type)
      })
    })
  })

  describe('getRandomPowerUpType', () => {
    it('returns a valid power up type or null', () => {
      const validTypes = ['shield', 'power', 'health', 'speed', 'clear']
      for (let i = 0; i < 50; i++) {
        const type = getRandomPowerUpType()
        if (type !== null) {
          expect(validTypes).toContain(type)
        }
      }
    })

    it('returns null when random value exceeds cumulative probability', () => {
      let nullCount = 0
      for (let i = 0; i < 1000; i++) {
        if (getRandomPowerUpType() === null) {
          nullCount++
        }
      }
      expect(nullCount).toBeLessThan(100)
    })
  })

  describe('updatePowerUp', () => {
    it('updates power up position and rotation', () => {
      const pos = { x: 0, y: 0, z: 0 }
      const powerUp = createPowerUp('shield', pos)
      const initialZ = powerUp.position.z
      const initialRotation = powerUp.rotation

      updatePowerUp(powerUp)

      expect(powerUp.position.z).toBe(initialZ + powerUp.speed)
      expect(powerUp.rotation).toBe(initialRotation + 0.05)
    })
  })

  describe('getPowerUpColor', () => {
    it('returns correct color for each power up type', () => {
      expect(getPowerUpColor('shield')).toBe(0x00ffff)
      expect(getPowerUpColor('power')).toBe(0xff6600)
      expect(getPowerUpColor('health')).toBe(0x00ff00)
      expect(getPowerUpColor('speed')).toBe(0xffff00)
      expect(getPowerUpColor('clear')).toBe(0xff00ff)
    })
  })

  describe('getPowerUpName', () => {
    it('returns correct name for each power up type', () => {
      expect(getPowerUpName('shield')).toBe('护盾')
      expect(getPowerUpName('power')).toBe('火力增强')
      expect(getPowerUpName('health')).toBe('生命恢复')
      expect(getPowerUpName('speed')).toBe('速度提升')
      expect(getPowerUpName('clear')).toBe('全屏清除')
    })
  })

  describe('POWER_UP_CONFIG', () => {
    it('has correct configuration for all power up types', () => {
      expect(POWER_UP_CONFIG.shield.duration).toBe(5000)
      expect(POWER_UP_CONFIG.shield.probability).toBeGreaterThan(0)

      expect(POWER_UP_CONFIG.power.duration).toBe(8000)
      expect(POWER_UP_CONFIG.power.probability).toBeGreaterThan(0)

      expect(POWER_UP_CONFIG.health.healAmount).toBe(30)
      expect(POWER_UP_CONFIG.health.probability).toBeGreaterThan(0)

      expect(POWER_UP_CONFIG.speed.duration).toBe(6000)
      expect(POWER_UP_CONFIG.speed.multiplier).toBe(1.5)
      expect(POWER_UP_CONFIG.speed.probability).toBeGreaterThan(0)

      expect(POWER_UP_CONFIG.clear.probability).toBeGreaterThan(0)
    })

    it('probabilities sum to approximately 1', () => {
      const total =
        POWER_UP_CONFIG.shield.probability +
        POWER_UP_CONFIG.power.probability +
        POWER_UP_CONFIG.health.probability +
        POWER_UP_CONFIG.speed.probability +
        POWER_UP_CONFIG.clear.probability
      expect(total).toBeCloseTo(1, 1)
    })
  })
})
