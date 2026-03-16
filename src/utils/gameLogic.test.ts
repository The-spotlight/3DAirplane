import { describe, it, expect } from 'vitest'
import {
  checkCollision,
  createEnemy,
  createBullet,
  createExplosion,
  updatePlayerPosition,
  createPowerUp,
  GAME_WIDTH,
  GAME_HEIGHT,
  GAME_DEPTH,
  ENEMY_SPEEDS,
  ENEMY_SCORES,
  PLAYER_SPEED,
  POWER_UP_SIZES,
  POWER_UP_DURATIONS,
  POWER_UP_SPEED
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
        maxHealth: 100,
        damageMultiplier: 1,
        speedMultiplier: 1,
        shielded: false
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
        maxHealth: 100,
        damageMultiplier: 1,
        speedMultiplier: 1,
        shielded: false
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
        maxHealth: 100,
        damageMultiplier: 1,
        speedMultiplier: 1,
        shielded: false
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
        maxHealth: 100,
        damageMultiplier: 1,
        speedMultiplier: 1,
        shielded: false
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
    const powerUpTypes: PowerUpType[] = ['shield', 'doubleDamage', 'health', 'speed', 'clearAll']

    it.each(powerUpTypes)('creates %s power-up with correct properties', (type) => {
      const powerUp = createPowerUp(type)
      expect(powerUp.type).toBe(type)
      expect(powerUp.active).toBe(true)
      expect(powerUp.speed).toBe(POWER_UP_SPEED)
      expect(powerUp.size).toEqual(POWER_UP_SIZES[type])
      expect(powerUp.rotation).toEqual({ x: 0, y: 0, z: 0 })
    })

    it('uses provided position when given', () => {
      const position = { x: 5, y: 3, z: -10 }
      const powerUp = createPowerUp('shield', position)
      expect(powerUp.position).toEqual(position)
    })

    it('generates random position within game bounds when not provided', () => {
      const powerUp = createPowerUp('health')
      expect(powerUp.position.x).toBeGreaterThanOrEqual(-GAME_WIDTH / 2)
      expect(powerUp.position.x).toBeLessThanOrEqual(GAME_WIDTH / 2)
      expect(powerUp.position.y).toBeGreaterThanOrEqual(-GAME_HEIGHT / 2)
      expect(powerUp.position.y).toBeLessThanOrEqual(GAME_HEIGHT / 2)
    })
  })

  describe('POWER_UP_DURATIONS', () => {
    it('instant effects have 0 duration', () => {
      expect(POWER_UP_DURATIONS.health).toBe(0)
      expect(POWER_UP_DURATIONS.clearAll).toBe(0)
    })

    it('duration effects have positive duration', () => {
      expect(POWER_UP_DURATIONS.shield).toBeGreaterThan(0)
      expect(POWER_UP_DURATIONS.doubleDamage).toBeGreaterThan(0)
      expect(POWER_UP_DURATIONS.speed).toBeGreaterThan(0)
    })

    it('shield and speed have same duration', () => {
      expect(POWER_UP_DURATIONS.shield).toBe(POWER_UP_DURATIONS.speed)
    })

    it('doubleDamage has longest duration', () => {
      expect(POWER_UP_DURATIONS.doubleDamage).toBeGreaterThan(POWER_UP_DURATIONS.shield)
    })
  })
})
