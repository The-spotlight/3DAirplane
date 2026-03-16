import { useGame } from './hooks/useGame'
import GameCanvas from './components/GameCanvas'
import GameUI from './components/GameUI'
import StartScreen from './components/StartScreen'
import GameOverScreen from './components/GameOverScreen'
import PauseScreen from './components/PauseScreen'

function App() {
  const {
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
  } = useGame()

  return (
    <div className="h-full flex flex-col p-3 md:p-4 overflow-hidden">
      {/* 标题：整行居中 */}
      <header className="w-full flex flex-col items-center justify-center mb-3 md:mb-4 shrink-0">
        <h1 className="text-4xl md:text-5xl font-bold mb-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent text-center">
          飞机大战
        </h1>
        <p className="text-gray-600 text-center">使用方向键移动，空格键射击，收集道具增强能力</p>
      </header>

      {/* 游戏区域：占满剩余视窗，不产生滚动条 */}
      <main className="flex-1 min-h-0 w-full max-w-[100vw] flex items-center justify-center overflow-hidden">
        <div className="relative w-full h-full min-h-0">
          <div className="relative w-full h-full rounded-lg overflow-hidden shadow-2xl border-2 border-white/30">
            <GameCanvas
              player={player}
              enemies={enemies}
              bullets={bullets}
              explosions={explosions}
              powerUps={powerUps}
            />

            {/* UI 覆盖层 */}
            {gameState.started && !gameState.gameOver && (
              <GameUI gameState={gameState} player={player} activePowerUps={activePowerUps} />
            )}

            {/* 开始界面 */}
            {!gameState.started && (
              <StartScreen onStart={startGame} />
            )}

            {/* 游戏结束界面 */}
            {gameState.gameOver && (
              <GameOverScreen
                score={gameState.score}
                level={gameState.level}
                onRestart={resetGame}
              />
            )}

            {/* 暂停界面 */}
            {gameState.started && !gameState.gameOver && gameState.paused && (
              <PauseScreen onResume={togglePause} />
            )}
          </div>
        </div>
      </main>

      {/* 操作提示：仅在游戏进行时显示，不占主空间 */}
      {gameState.started && !gameState.gameOver && !gameState.paused && (
        <footer className="shrink-0 mt-2 flex justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-4 glass rounded-lg px-4 py-2 shadow-lg text-sm text-gray-700">
            <span><kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-semibold">↑↓←→</kbd> / <kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-semibold">WASD</kbd> 移动</span>
            <span><kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-semibold">Q/E</kbd> 前后</span>
            <span><kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-semibold">空格</kbd> 射击</span>
            <span><kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-semibold">P</kbd> 暂停</span>
          </div>
        </footer>
      )}
    </div>
  )
}

export default App
