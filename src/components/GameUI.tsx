import { GameState, Player, ActivePowerUp } from '../types/game'
import { getPowerUpName } from '../utils/gameLogic'

interface GameUIProps {
  gameState: GameState
  player: Player
  activePowerUps?: ActivePowerUp[]
}

const POWER_UP_ICONS: Record<string, string> = {
  shield: '🛡️',
  power: '⚡',
  health: '❤️',
  speed: '⚡',
  clear: '💥'
}

const POWER_UP_COLORS: Record<string, string> = {
  shield: 'from-cyan-400 to-cyan-500',
  power: 'from-orange-400 to-orange-500',
  health: 'from-green-400 to-green-500',
  speed: 'from-yellow-400 to-yellow-500',
  clear: 'from-purple-400 to-purple-500'
}

export default function GameUI({ gameState, player, activePowerUps = [] }: GameUIProps) {
  const healthPercentage = (player.health / player.maxHealth) * 100

  return (
    <div className="absolute top-4 left-4 right-4 flex flex-col gap-3 z-10">
      {/* 分数和等级 */}
      <div className="glass rounded-lg px-6 py-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-sm text-gray-600 flex items-center gap-1">
                <span>🎯</span>分数
              </span>
              <div className="text-2xl font-bold text-gray-800">{gameState.score.toLocaleString()}</div>
            </div>
            <div>
              <span className="text-sm text-gray-600 flex items-center gap-1">
                <span>⭐</span>等级
              </span>
              <div className="text-2xl font-bold text-indigo-600">{gameState.level}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 生命值条 */}
      <div className="glass rounded-lg px-4 py-2 shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700">生命值</span>
          <div className="flex-1 h-4 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                healthPercentage > 60
                  ? 'bg-gradient-to-r from-green-400 to-green-500'
                  : healthPercentage > 30
                  ? 'bg-gradient-to-r from-yellow-400 to-yellow-500'
                  : 'bg-gradient-to-r from-red-400 to-red-500'
              }`}
              style={{ width: `${healthPercentage}%` }}
            />
          </div>
          <span className="text-sm font-bold text-gray-800 min-w-[3rem] text-right">
            {player.health}/{player.maxHealth}
          </span>
        </div>
      </div>

      {/* 激活的道具状态 */}
      {activePowerUps.length > 0 && (
        <div className="glass rounded-lg px-4 py-2 shadow-lg">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-700">道具效果:</span>
            {activePowerUps.map((powerUp, index) => {
              const progress = (powerUp.remainingTime / powerUp.duration) * 100
              return (
                <div key={`${powerUp.type}-${index}`} className="flex items-center gap-1">
                  <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/50">
                    <span className="text-sm">{POWER_UP_ICONS[powerUp.type]}</span>
                    <span className="text-xs font-medium text-gray-700">{getPowerUpName(powerUp.type)}</span>
                    <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r ${POWER_UP_COLORS[powerUp.type]} transition-all duration-100`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 min-w-[2rem]">
                      {Math.ceil(powerUp.remainingTime / 1000)}s
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
