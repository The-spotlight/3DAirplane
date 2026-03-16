import { GameState, Player } from '../types/game'
import { POWER_UP_CONFIGS } from '../utils/gameLogic'

interface GameUIProps {
  gameState: GameState
  player: Player
}

export default function GameUI({ gameState, player }: GameUIProps) {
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
      {gameState.activePowerUps.length > 0 && (
        <div className="glass rounded-lg px-4 py-3 shadow-lg">
          <div className="text-sm font-medium text-gray-700 mb-2">激活道具</div>
          <div className="flex flex-wrap gap-2">
            {gameState.activePowerUps.map((powerUp) => {
              const config = POWER_UP_CONFIGS[powerUp.type]
              const percentage = (powerUp.remainingTime / powerUp.maxTime) * 100
              return (
                <div
                  key={powerUp.type}
                  className="flex items-center gap-2 bg-white/50 rounded-lg px-3 py-2"
                >
                  <span className="text-xl">{config.icon}</span>
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-gray-700">{config.name}</span>
                    <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-400 to-purple-500 transition-all duration-100"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500">
                      {(powerUp.remainingTime / 1000).toFixed(1)}s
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
