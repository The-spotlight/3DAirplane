import { GameState, Player, PowerUpType } from '../types/game'

interface GameUIProps {
  gameState: GameState
  player: Player
}

const POWER_UP_INFO: Record<PowerUpType, { icon: string; name: string; color: string }> = {
  shield: { icon: '🛡️', name: '护盾', color: 'bg-blue-500' },
  doubleDamage: { icon: '💥', name: '双倍伤害', color: 'bg-amber-500' },
  health: { icon: '❤️', name: '生命恢复', color: 'bg-green-500' },
  speed: { icon: '⚡', name: '速度提升', color: 'bg-purple-500' },
  clearAll: { icon: '💣', name: '全屏清除', color: 'bg-red-500' }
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

      {/* 激活道具 */}
      {gameState.activePowerUps.filter(p => p.active).length > 0 && (
        <div className="glass rounded-lg px-4 py-2 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-700">激活道具</span>
            <div className="flex gap-2">
              {gameState.activePowerUps
                .filter(p => p.active)
                .map((powerUp, index) => {
                  const info = POWER_UP_INFO[powerUp.type]
                  const remaining = Math.max(0, Math.ceil((powerUp.endTime - Date.now()) / 1000))
                  return (
                    <div
                      key={`${powerUp.type}-${index}`}
                      className={`flex items-center gap-1 px-2 py-1 rounded-md text-white ${info.color}`}
                    >
                      <span className="text-lg">{info.icon}</span>
                      <span className="text-xs font-medium">{info.name}</span>
                      {remaining > 0 && (
                        <span className="text-xs bg-black/20 px-1 rounded">{remaining}s</span>
                      )}
                    </div>
                  )
                })}
            </div>
          </div>
        </div>
      )}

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
    </div>
  )
}
