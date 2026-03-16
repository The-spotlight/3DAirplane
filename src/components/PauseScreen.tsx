interface PauseScreenProps {
  onResume: () => void
}

export default function PauseScreen({ onResume }: PauseScreenProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/40 backdrop-blur-sm rounded-lg">
      <div className="glass rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl text-center">
        <div className="text-5xl mb-4">⏸️</div>
        <h2 className="text-3xl font-bold mb-6 text-gray-800">游戏暂停</h2>
        <button
          onClick={onResume}
          className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold text-lg rounded-lg shadow-lg hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 active:scale-95"
        >
          继续游戏
        </button>
        <p className="text-sm text-gray-500 mt-4">按 P 键继续</p>
      </div>
    </div>
  )
}
