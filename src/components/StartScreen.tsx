interface StartScreenProps {
  onStart: () => void
}

export default function StartScreen({ onStart }: StartScreenProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/50 backdrop-blur-sm rounded-lg">
      <div className="glass rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
            飞机大战
          </h1>
          <p className="text-xl text-gray-600 mb-2">Airplane Battle</p>
          <div className="w-24 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto rounded-full"></div>
        </div>

        <div className="space-y-4 mb-8">
          <div className="flex items-start gap-3 text-gray-700">
            <div className="text-2xl">🎮</div>
            <div>
              <div className="font-semibold">操作说明</div>
              <div className="text-sm text-gray-600 mt-1">
                <span className="font-medium">移动：</span>方向键 ↑↓←→ 或 WASD（3D空间移动）
              </div>
              <div className="text-sm text-gray-600 mt-1">
                <span className="font-medium">前后：</span>Q/E 键在Z轴前后移动
              </div>
              <div className="text-sm text-gray-600 mt-1">
                <span className="font-medium">射击：</span>空格键发射子弹
              </div>
              <div className="text-sm text-gray-600 mt-1">
                <span className="font-medium">暂停：</span>P 键暂停/继续
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3 text-gray-700">
            <div className="text-2xl">🔫</div>
            <div>
              <div className="font-semibold">射击</div>
              <div className="text-sm text-gray-600 mt-1">
                按空格键发射子弹
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3 text-gray-700">
            <div className="text-2xl">⏸️</div>
            <div>
              <div className="font-semibold">暂停</div>
              <div className="text-sm text-gray-600 mt-1">
                按 P 键暂停游戏
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={onStart}
          className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold text-lg rounded-lg shadow-lg hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 active:scale-95"
        >
          开始游戏
        </button>

        <p className="text-center text-sm text-gray-500 mt-4">
          按空格键也可以开始
        </p>
      </div>
    </div>
  )
}
