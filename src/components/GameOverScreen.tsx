interface GameOverScreenProps {
  score: number
  level: number
  onRestart: () => void
}

export default function GameOverScreen({
  score,
  level,
  onRestart
}: GameOverScreenProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/60 backdrop-blur-sm rounded-lg">
      <div className="glass rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">💥</div>
          <h2 className="text-4xl font-bold mb-2 text-gray-800">游戏结束</h2>
          <div className="w-24 h-1 bg-gradient-to-r from-red-500 to-orange-500 mx-auto rounded-full"></div>
        </div>

        <div className="space-y-4 mb-8">
          <div className="glass-dark rounded-lg p-4">
            <div className="text-center">
              <div className="text-sm text-gray-400 mb-1">最终分数</div>
              <div className="text-3xl font-bold text-white">{score}</div>
            </div>
          </div>
          <div className="glass-dark rounded-lg p-4">
            <div className="text-center">
              <div className="text-sm text-gray-400 mb-1">达到等级</div>
              <div className="text-3xl font-bold text-white">{level}</div>
            </div>
          </div>
        </div>

        <button
          onClick={onRestart}
          className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold text-lg rounded-lg shadow-lg hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 active:scale-95"
        >
          再来一局
        </button>
      </div>
    </div>
  )
}
