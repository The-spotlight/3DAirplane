import { useState, useEffect, useRef, useCallback } from 'react'
import { Player, Enemy, Bullet, Explosion, GameState, PowerUp, PowerUpType, ActivePowerUp } from '../types/game'
import {
  PLAYER_SIZE,
  PLAYER_SPEED,
  PLAYER_START_POSITION,
  GAME_DEPTH,
  createEnemy,
  createBullet,
  createExplosion,
  createPowerUp,
  getRandomPowerUpType,
  updatePowerUp,
  checkCollision,
  updatePlayerPosition,
  POWER_UP_CONFIG
} from '../utils/gameLogic'
import { gameLogger } from '../utils/logger'

const DAMAGE_PER_HIT = 10
const BASE_DROP_CHANCE = 0.15
const MILESTONE_INTERVAL = 500

const INITIAL_STATE: GameState = {
  score: 0,
  level: 1,
  lives: 3,
  gameOver: false,
  paused: false,
  started: false
}

export function useGame() {
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE)
  const [player, setPlayer] = useState<Player>({
    position: { ...PLAYER_START_POSITION },
    size: PLAYER_SIZE,
    speed: PLAYER_SPEED,
    active: true,
    health: 100,
    maxHealth: 100
  })
  const [enemies, setEnemies] = useState<Enemy[]>([])
  const [bullets, setBullets] = useState<Bullet[]>([])
  const [explosions, setExplosions] = useState<Explosion[]>([])
  const [keys, setKeys] = useState<Set<string>>(new Set())
  const [powerUps, setPowerUps] = useState<PowerUp[]>([])
  const [activePowerUps, setActivePowerUps] = useState<ActivePowerUp[]>([])
  
  const lastShotTime = useRef<number>(0)
  const enemySpawnTimer = useRef<number>(0)
  const animationFrameId = useRef<number>()
  const lastMilestone = useRef<number>(0)
  const speedMultiplier = useRef<number>(1)
  const damageMultiplier = useRef<number>(1)
  const isInvincible = useRef<boolean>(false)

  const shoot = useCallback(() => {
    const now = Date.now()
    const fireRate = damageMultiplier.current > 1 ? 100 : 150
    if (now - lastShotTime.current < fireRate) return
    
    lastShotTime.current = now
    const bulletPosition = {
      x: player.position.x,
      y: player.position.y,
      z: player.position.z
    }
    
    if (damageMultiplier.current > 1) {
      setBullets(prev => [
        ...prev,
        createBullet({ ...bulletPosition, x: bulletPosition.x - 0.5 }, 'player'),
        createBullet({ ...bulletPosition, x: bulletPosition.x + 0.5 }, 'player')
      ])
    } else {
      setBullets(prev => [...prev, createBullet(bulletPosition, 'player')])
    }
  }, [player.position])

  const startGame = useCallback(() => {
    gameLogger.info('useGame', 'game started')
    setGameState(prev => ({ ...prev, started: true, gameOver: false }))
    setPlayer({
      position: { ...PLAYER_START_POSITION },
      size: PLAYER_SIZE,
      speed: PLAYER_SPEED,
      active: true,
      health: 100,
      maxHealth: 100
    })
    setEnemies([])
    setBullets([])
    setExplosions([])
    setPowerUps([])
    setActivePowerUps([])
    setKeys(new Set())
    enemySpawnTimer.current = 0
    lastMilestone.current = 0
    speedMultiplier.current = 1
    damageMultiplier.current = 1
    isInvincible.current = false
  }, [])

  const resetGame = useCallback(() => {
    setGameState(INITIAL_STATE)
    startGame()
  }, [startGame])

  const togglePause = useCallback(() => {
    setGameState(prev => ({ ...prev, paused: !prev.paused }))
  }, [])

  // 应用道具效果
  const applyPowerUp = useCallback((type: PowerUpType) => {
    gameLogger.info('useGame', 'power up collected', { type })
    
    switch (type) {
      case 'shield':
        isInvincible.current = true
        setActivePowerUps(prev => [...prev, {
          type,
          remainingTime: POWER_UP_CONFIG.shield.duration,
          duration: POWER_UP_CONFIG.shield.duration
        }])
        break
      case 'power':
        damageMultiplier.current = 2
        setActivePowerUps(prev => [...prev, {
          type,
          remainingTime: POWER_UP_CONFIG.power.duration,
          duration: POWER_UP_CONFIG.power.duration
        }])
        break
      case 'health':
        setPlayer(prev => ({
          ...prev,
          health: Math.min(prev.maxHealth, prev.health + POWER_UP_CONFIG.health.healAmount)
        }))
        break
      case 'speed':
        speedMultiplier.current = POWER_UP_CONFIG.speed.multiplier
        setActivePowerUps(prev => [...prev, {
          type,
          remainingTime: POWER_UP_CONFIG.speed.duration,
          duration: POWER_UP_CONFIG.speed.duration
        }])
        break
      case 'clear':
        setEnemies(prev => {
          prev.forEach(enemy => {
            if (enemy.active) {
              setExplosions(exp => [...exp, createExplosion(enemy.position)])
            }
          })
          return []
        })
        setGameState(prev => ({
          ...prev,
          score: prev.score + 100
        }))
        break
    }
  }, [])

  // 生成道具
  const spawnPowerUp = useCallback((position: { x: number; y: number; z: number }) => {
    const type = getRandomPowerUpType()
    if (type) {
      setPowerUps(prev => [...prev, createPowerUp(type, position)])
    }
  }, [])

  // 检查分数里程碑
  const checkMilestone = useCallback((score: number) => {
    const milestone = Math.floor(score / MILESTONE_INTERVAL) * MILESTONE_INTERVAL
    if (milestone > lastMilestone.current && milestone > 0) {
      lastMilestone.current = milestone
      const type = getRandomPowerUpType()
      if (type) {
        setPowerUps(prev => [...prev, createPowerUp(type, {
          x: (Math.random() - 0.5) * 40,
          y: (Math.random() - 0.5) * 30,
          z: -GAME_DEPTH / 2
        })])
        gameLogger.info('useGame', 'milestone power up spawned', { milestone, type })
      }
    }
  }, [])

  // 键盘事件处理（忽略重复触发的按键）
  const VALID_MOVE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'A', 'w', 'W', 's', 'S', 'd', 'D', 'q', 'Q', 'e', 'E'])
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === ' ') {
        e.preventDefault()
        if (!gameState.started) {
          startGame()
        } else if (!gameState.gameOver && !gameState.paused) {
          shoot()
        }
      } else if (e.key === 'p' || e.key === 'P') {
        if (gameState.started && !gameState.gameOver) {
          togglePause()
        }
      } else if (VALID_MOVE_KEYS.has(e.key)) {
        setKeys(prev => new Set(prev).add(e.key))
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      setKeys(prev => {
        const newKeys = new Set(prev)
        newKeys.delete(e.key)
        return newKeys
      })
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [gameState.started, gameState.gameOver, gameState.paused, shoot, startGame, togglePause])

  // 游戏循环
  useEffect(() => {
    if (!gameState.started || gameState.paused || gameState.gameOver) {
      return
    }

    const gameLoop = () => {
      // 更新玩家位置（应用速度加成）
      setPlayer(prev => {
        const newPlayer = { ...prev }
        updatePlayerPosition(newPlayer, keys, speedMultiplier.current)
        return newPlayer
      })

      // 更新道具
      setPowerUps(prev =>
        prev
          .map(powerUp => {
            updatePowerUp(powerUp)
            return powerUp
          })
          .filter(powerUp => powerUp.position.z < GAME_DEPTH / 2 && powerUp.active)
      )

      // 碰撞检测：玩家 vs 道具
      setPowerUps(prevPowerUps => {
        const newPowerUps = [...prevPowerUps]
        for (let i = 0; i < newPowerUps.length; i++) {
          const powerUp = newPowerUps[i]
          if (powerUp.active && checkCollision(powerUp, player)) {
            powerUp.active = false
            applyPowerUp(powerUp.type)
          }
        }
        return newPowerUps.filter(p => p.active)
      })

      // 生成敌人（根据等级调整生成频率和类型）
      enemySpawnTimer.current += 1
      const baseSpawnRate = 100
      const spawnRate = Math.max(baseSpawnRate - gameState.level * 3, 45)
      if (enemySpawnTimer.current >= spawnRate) {
        enemySpawnTimer.current = 0
        const rand = Math.random()
        let enemyType: 'normal' | 'fast' | 'boss' = 'normal'
        if (gameState.level >= 5 && rand < 0.15) {
          enemyType = 'boss'
        } else if (rand < 0.6) {
          enemyType = 'normal'
        } else {
          enemyType = 'fast'
        }
        setEnemies(prev => [...prev, createEnemy(enemyType)])
      }

      // 更新子弹
      setBullets(prev =>
        prev
          .map(bullet => ({
            ...bullet,
            position: {
              ...bullet.position,
              z:
                bullet.owner === 'player'
                  ? bullet.position.z - bullet.speed
                  : bullet.position.z + bullet.speed
            }
          }))
          .filter(
            bullet =>
              bullet.position.z > -GAME_DEPTH / 2 &&
              bullet.position.z < GAME_DEPTH / 2 &&
              bullet.active
          )
      )

      // 更新敌人：不完全追踪玩家，可被躲避（追击系数 + 随机偏移）
      const PURSUIT_FACTOR = 0.55  // 约 55% 朝玩家，45% 朝正前方，避免锁死
      const WOBBLE = 0.12         // 横向随机偏移，增加可躲性
      setEnemies(prev =>
        prev
          .map(enemy => {
            const dx = player.position.x - enemy.position.x
            const dy = player.position.y - enemy.position.y
            const dz = player.position.z - enemy.position.z
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
            if (distance < 0.001) return enemy

            const toPlayerX = dx / distance
            const toPlayerY = dy / distance
            const toPlayerZ = dz / distance
            // 正前方（敌人在负 z，朝玩家是 +z）
            const forwardZ = 1
            const blendX = PURSUIT_FACTOR * toPlayerX + (Math.random() - 0.5) * WOBBLE
            const blendY = PURSUIT_FACTOR * toPlayerY + (Math.random() - 0.5) * WOBBLE
            const blendZ = PURSUIT_FACTOR * toPlayerZ + (1 - PURSUIT_FACTOR) * forwardZ
            const blendLen = Math.sqrt(blendX * blendX + blendY * blendY + blendZ * blendZ)
            if (blendLen < 0.001) return enemy
            const moveX = (blendX / blendLen) * enemy.speed
            const moveY = (blendY / blendLen) * enemy.speed
            const moveZ = (blendZ / blendLen) * enemy.speed
            return {
              ...enemy,
              position: {
                x: enemy.position.x + moveX,
                y: enemy.position.y + moveY,
                z: enemy.position.z + moveZ
              }
            }
          })
          .filter(enemy => {
            const distance = Math.sqrt(
              Math.pow(enemy.position.x - player.position.x, 2) +
              Math.pow(enemy.position.y - player.position.y, 2) +
              Math.pow(enemy.position.z - player.position.z, 2)
            )
            return distance < GAME_DEPTH && enemy.active
          })
      )

      // 碰撞检测：玩家子弹 vs 敌人
      setBullets(prevBullets => {
        setEnemies(prevEnemies => {
          const newEnemies = [...prevEnemies]
          const newBullets = prevBullets.filter(bullet => {
            if (bullet.owner !== 'player' || !bullet.active) return true

            for (let i = 0; i < newEnemies.length; i++) {
              const enemy = newEnemies[i]
              if (enemy.active && checkCollision(bullet, enemy)) {
                enemy.active = false
                bullet.active = false
                setExplosions(prev => [...prev, createExplosion(enemy.position)])
                setGameState(prev => {
                  const newScore = prev.score + enemy.score
                  return { ...prev, score: newScore }
                })
                
                // 击败敌人时概率掉落道具
                if (Math.random() < BASE_DROP_CHANCE) {
                  spawnPowerUp(enemy.position)
                }
                
                return false
              }
            }
            return true
          })
          setBullets(newBullets)
          return newEnemies.filter(e => e.active)
        })
        return prevBullets
      })

      // 碰撞检测：敌人 vs 玩家（护盾状态下无敌）
      setEnemies(prevEnemies => {
        for (const enemy of prevEnemies) {
          if (enemy.active && checkCollision(enemy, player)) {
            enemy.active = false
            setExplosions(prev => [...prev, createExplosion(enemy.position)])
            
            // 如果没有护盾，扣血
            if (!isInvincible.current) {
              setPlayer(prev => {
                const newHealth = prev.health - DAMAGE_PER_HIT
                const playerPos = prev.position
                if (newHealth <= 0) {
                  gameLogger.info('useGame', 'game over', { score: gameState.score, level: gameState.level })
                  setGameState(prev => ({ ...prev, gameOver: true }))
                  setExplosions(prev => [...prev, createExplosion(playerPos)])
                }
                return { ...prev, health: Math.max(0, newHealth) }
              })
            }
          }
        }
        return prevEnemies.filter(e => e.active)
      })

      // 更新爆炸动画
      setExplosions(prev =>
        prev
          .map(exp => ({ ...exp, frame: exp.frame + 1 }))
          .filter(exp => exp.frame < exp.maxFrames)
      )

      // 更新等级
      setGameState(prev => {
        const newLevel = Math.floor(prev.score / 500) + 1
        if (newLevel > prev.level) {
          gameLogger.info('useGame', 'level up', { level: newLevel, score: prev.score })
        }
        return { ...prev, level: newLevel }
      })

      // 检查分数里程碑
      checkMilestone(gameState.score)

      // 更新激活的道具效果
      setActivePowerUps(prev => {
        const updated = prev
          .map(powerUp => ({
            ...powerUp,
            remainingTime: powerUp.remainingTime - 16
          }))
          .filter(powerUp => powerUp.remainingTime > 0)
        
        // 检查是否有护盾或火力增强或速度提升过期
        const hasShield = updated.some(p => p.type === 'shield')
        const hasPower = updated.some(p => p.type === 'power')
        const hasSpeed = updated.some(p => p.type === 'speed')
        
        isInvincible.current = hasShield
        damageMultiplier.current = hasPower ? 2 : 1
        speedMultiplier.current = hasSpeed ? POWER_UP_CONFIG.speed.multiplier : 1
        
        return updated
      })

      animationFrameId.current = requestAnimationFrame(gameLoop)
    }

    animationFrameId.current = requestAnimationFrame(gameLoop)

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current)
      }
    }
  }, [gameState.started, gameState.paused, gameState.gameOver, keys, player])

  return {
    gameState,
    player,
    enemies,
    bullets,
    explosions,
    powerUps,
    activePowerUps,
    startGame,
    resetGame,
    togglePause
  }
}
