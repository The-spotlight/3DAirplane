import { useState, useEffect, useRef, useCallback } from 'react'
import { Player, Enemy, Bullet, Explosion, GameState } from '../types/game'
import {
  PLAYER_SIZE,
  PLAYER_SPEED,
  PLAYER_START_POSITION,
  GAME_DEPTH,
  createEnemy,
  createBullet,
  createExplosion,
  checkCollision,
  updatePlayerPosition
} from '../utils/gameLogic'
import { gameLogger } from '../utils/logger'

const DAMAGE_PER_HIT = 10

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
  
  const lastShotTime = useRef<number>(0)
  const enemySpawnTimer = useRef<number>(0)
  const animationFrameId = useRef<number>()

  const shoot = useCallback(() => {
    const now = Date.now()
    if (now - lastShotTime.current < 150) return // 限制射击频率
    
    lastShotTime.current = now
    const bulletPosition = {
      x: player.position.x,
      y: player.position.y,
      z: player.position.z
    }
    setBullets(prev => [...prev, createBullet(bulletPosition, 'player')])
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
    setKeys(new Set())
    enemySpawnTimer.current = 0
  }, [])

  const resetGame = useCallback(() => {
    setGameState(INITIAL_STATE)
    startGame()
  }, [startGame])

  const togglePause = useCallback(() => {
    setGameState(prev => ({ ...prev, paused: !prev.paused }))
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
      // 更新玩家位置
      setPlayer(prev => {
        const newPlayer = { ...prev }
        updatePlayerPosition(newPlayer, keys)
        return newPlayer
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
                setGameState(prev => ({
                  ...prev,
                  score: prev.score + enemy.score
                }))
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

      // 碰撞检测：敌人 vs 玩家（无无敌时间，每次碰撞都扣血）
      setEnemies(prevEnemies => {
        for (const enemy of prevEnemies) {
          if (enemy.active && checkCollision(enemy, player)) {
            enemy.active = false
            setExplosions(prev => [...prev, createExplosion(enemy.position)])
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
    startGame,
    resetGame,
    togglePause
  }
}
