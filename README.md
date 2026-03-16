# 飞机大战 - Airplane Battle

一个现代化的网页版飞机大战游戏，使用 React + TypeScript + Tailwind CSS 构建。

## 🛠 技术栈

- **Frontend**: React 18 + TypeScript + Vite
- **UI Framework**: Tailwind CSS
- **3D Rendering**: Three.js (WebGL)
- **Containerization**: Docker + Docker Compose
- **Web Server**: Nginx

## ✨ 特性

- 🎮 流畅的 3D 游戏体验，60fps 动画
- 🎨 现代化的 UI 设计，渐变背景和玻璃态效果
- 🚀 响应式布局，支持 PC 和移动端
- 💥 丰富的 3D 视觉效果，包括爆炸动画和粒子效果
- 🎯 多种敌人类型（普通、快速、Boss）
- 📊 实时分数和等级系统
- ❤️ 生命值系统
- 🌟 真正的 3D 渲染，使用 Three.js WebGL 引擎

## 🚀 启动指南 (How to Run)

### 🐳 Docker 方式（推荐）

**一键启动，无需本地环境配置**

1. 确保 Docker Desktop 已启动
2. 在项目根目录执行：
   ```bash
   docker compose up --build
   ```
3. 等待容器构建和启动完成
4. 访问游戏：http://localhost:3789

**停止服务：**
```bash
docker compose down
```

**查看日志：**
```bash
docker compose logs -f
```

### 💻 本地开发方式

#### 前置要求

- Node.js 18+ 
- npm 或 yarn

#### 安装依赖

```bash
npm install
```

#### 开发模式

```bash
npm run dev
```

游戏将在 `http://localhost:3000` 启动

#### 构建生产版本

```bash
npm run build
```

构建产物将输出到 `dist` 目录

#### 预览生产版本

```bash
npm run preview
```

## 🎮 游戏操作

- **移动飞机**: 使用方向键 `↑↓←→` 或 `WASD` 键（3D 空间移动）
- **前后移动**: 使用 `Q`/`E` 键在 Z 轴前后移动（3D空间深度）
- **射击**: 按 `空格键` 发射子弹
- **暂停**: 按 `P` 键暂停/继续游戏
- **开始游戏**: 点击"开始游戏"按钮或按空格键

## 🎯 游戏规则

1. 使用方向键控制飞机移动
2. 按空格键发射子弹攻击敌人
3. 避免与敌人碰撞，碰撞会减少生命值
4. 击败敌人获得分数
5. 分数越高，等级越高，敌人出现频率越快
6. 生命值归零游戏结束

## 🎨 敌人类型

- **普通敌人** (紫色): 基础敌人，击败获得 10 分
- **快速敌人** (橙色): 移动速度快，击败获得 20 分
- **Boss 敌人** (红色): 体积大，移动慢，击败获得 50 分

## 📱 响应式设计

游戏采用响应式设计，在不同屏幕尺寸下都能良好显示：

- PC 端：完整游戏体验
- 移动端：自适应布局，支持触摸操作（未来版本）

## 🏗️ 项目结构

```
├── src/
│   ├── components/          # React 组件
│   │   ├── GameCanvas.tsx   # 游戏画布渲染
│   │   ├── GameUI.tsx       # 游戏 UI 界面
│   │   ├── StartScreen.tsx  # 开始界面
│   │   ├── GameOverScreen.tsx # 游戏结束界面
│   │   └── PauseScreen.tsx  # 暂停界面
│   ├── hooks/
│   │   └── useGame.ts       # 游戏逻辑 Hook
│   ├── types/
│   │   └── game.ts          # TypeScript 类型定义
│   ├── utils/
│   │   └── gameLogic.ts     # 游戏工具函数
│   ├── App.tsx              # 主应用组件
│   ├── main.tsx             # 应用入口
│   └── index.css            # 全局样式
├── index.html               # HTML 入口
├── package.json             # 项目配置
├── tsconfig.json            # TypeScript 配置
├── tailwind.config.js       # Tailwind CSS 配置
├── vite.config.ts           # Vite 配置
├── Dockerfile               # Docker 构建文件
├── docker-compose.yml       # Docker Compose 配置
├── nginx.conf               # Nginx 配置文件
└── .dockerignore            # Docker 忽略文件
```

## 🎨 设计特点

- **现代渐变背景**: 使用蓝色到紫色的渐变背景
- **玻璃态效果**: UI 元素采用毛玻璃效果（glassmorphism）
- **流畅动画**: 使用 CSS 动画和 Canvas 动画实现流畅效果
- **视觉反馈**: 所有交互元素都有 hover 和 active 状态反馈
- **层次感**: 使用阴影和圆角区分内容层级

## 🔧 开发说明

### 3D 渲染

游戏使用 Three.js WebGL 引擎实现真正的 3D 渲染：
- 3D 场景、相机和光照系统（环境光 + 方向光 + 动态点光源）
- 3D 飞机、敌人和子弹模型（带光晕和轨迹效果）
- 粒子效果和爆炸动画
- 第三人称视角相机（平滑跟随玩家）
- 响应式渲染，自动适配窗口大小
- WebGL 硬件加速，60fps 流畅体验

### 游戏循环

游戏使用 `requestAnimationFrame` 实现 60fps 的游戏循环，所有游戏逻辑在 `useGame` Hook 中管理。

### 碰撞检测

使用 3D AABB (Axis-Aligned Bounding Box) 算法进行碰撞检测，支持 X、Y、Z 三个维度的碰撞判断。

### 性能优化

- 使用 WebGL 硬件加速渲染（Three.js）
- 智能对象管理，及时清理不活跃的游戏对象
- 限制像素比以优化性能
- 响应式渲染，自动适配窗口大小
- 相机平滑跟随，减少不必要的计算

## 📝 未来计划

- [ ] 添加音效和背景音乐
- [ ] 实现移动端触摸控制
- [ ] 添加道具系统（护盾、双倍子弹、加速等）
- [ ] 实现排行榜功能（需要后端支持）
- [ ] 添加更多敌人类型和 Boss 战
- [ ] 添加粒子系统和更丰富的视觉效果
- [ ] 实现游戏回放功能

## 🎯 游戏技巧

- 使用 Q/E 键在 Z 轴移动可以躲避敌人的攻击
- Boss 敌人出现频率随等级增加而提高
- 保持移动可以降低被击中的概率
- 快速敌人移动速度快但分数高，优先击毁

## 🔗 服务地址 (Services)

- **Frontend (Docker)**: http://localhost:3789
- **Frontend (Dev)**: http://localhost:3000

## 🐳 Docker 镜像源配置

项目已配置国内镜像源以加速构建：

- **npm 镜像**: 使用淘宝镜像源 (`https://registry.npmmirror.com`)
- **Docker 镜像**: 使用官方 Docker Hub 镜像

## 📄 许可证

MIT License
