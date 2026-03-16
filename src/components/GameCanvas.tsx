import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Player, Enemy, Bullet, Explosion, PowerUp } from '../types/game'
import { gameLogger } from '../utils/logger'
import { getPowerUpColor } from '../utils/gameLogic'

const MIN_CANVAS_WIDTH = 320
const MIN_CANVAS_HEIGHT = 240
const MAX_CANVAS_DIMENSION = 4096
const DEFAULT_WIDTH = 800
const DEFAULT_HEIGHT = 600

interface GameCanvasProps {
  player: Player
  enemies: Enemy[]
  bullets: Bullet[]
  explosions: Explosion[]
  powerUps?: PowerUp[]
  onInitError?: (message: string) => void
}

function getWebGLSupport(): { supported: boolean; message?: string } {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (!gl) return { supported: false, message: '您的浏览器不支持 WebGL，请更换浏览器或更新显卡驱动' }
    return { supported: true }
  } catch (e) {
    return { supported: false, message: '无法检测 WebGL 支持' }
  }
}

function clampDimension(value: number, min: number, max: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return min
  return Math.max(min, Math.min(max, value))
}

export default function GameCanvas({
  player,
  enemies,
  bullets,
  explosions,
  powerUps = [],
  onInitError
}: GameCanvasProps) {
  const [initError, setInitError] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const meshesRef = useRef<{
    player: THREE.Group | null
    enemies: Map<number, THREE.Group>
    bullets: Map<number, THREE.Group>
    explosions: Map<number, THREE.Group>
    powerUps: Map<number, THREE.Group>
    clouds: THREE.Group[]
  }>({
    player: null,
    enemies: new Map(),
    bullets: new Map(),
    explosions: new Map(),
    powerUps: new Map(),
    clouds: []
  })
  const propsRef = useRef({ player, enemies, bullets, explosions, powerUps })
  const playerRotationRef = useRef({ pitch: 0, yaw: 0, roll: 0 })

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      gameLogger.warn('GameCanvas', 'container ref not available')
      return
    }

    const webgl = getWebGLSupport()
    if (!webgl.supported) {
      const msg = webgl.message ?? '无法初始化 3D 渲染'
      gameLogger.error('GameCanvas', 'WebGL not supported', { message: msg })
      setInitError(msg)
      onInitError?.(msg)
      return
    }

    let width = clampDimension(container.clientWidth || DEFAULT_WIDTH, MIN_CANVAS_WIDTH, MAX_CANVAS_DIMENSION)
    let height = clampDimension(container.clientHeight || DEFAULT_HEIGHT, MIN_CANVAS_HEIGHT, MAX_CANVAS_DIMENSION)
    if (container.clientWidth === 0 || container.clientHeight === 0) {
      gameLogger.warn('GameCanvas', 'container size zero, using defaults', { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT })
      width = clampDimension(DEFAULT_WIDTH, MIN_CANVAS_WIDTH, MAX_CANVAS_DIMENSION)
      height = clampDimension(DEFAULT_HEIGHT, MIN_CANVAS_HEIGHT, MAX_CANVAS_DIMENSION)
    }

    let scene: THREE.Scene
    let renderer: THREE.WebGLRenderer
    let camera: THREE.PerspectiveCamera

    try {
    scene = new THREE.Scene()
    sceneRef.current = scene
    
    // 创建天空盒 - 真正的3D天空
    const skyGeometry = new THREE.SphereGeometry(500, 32, 32)
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x0077ff) },
        bottomColor: { value: new THREE.Color(0xffffff) },
        offset: { value: 33 },
        exponent: { value: 0.6 }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    })
    const sky = new THREE.Mesh(skyGeometry, skyMaterial)
    scene.add(sky)
    
    // 添加雾效增强3D深度感
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.0005)

    // 创建相机 - 第三人称视角
    camera = new THREE.PerspectiveCamera(
      75,
      width / height,
      0.1,
      2000
    )
    cameraRef.current = camera

    // 创建渲染器
    renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer
    gameLogger.info('GameCanvas', 'Three.js initialized', { width, height })

    // 响应式处理与边界校验
    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current || !containerRef.current) return
      const c = containerRef.current
      const w = clampDimension(c.clientWidth || width, MIN_CANVAS_WIDTH, MAX_CANVAS_DIMENSION)
      const h = clampDimension(c.clientHeight || height, MIN_CANVAS_HEIGHT, MAX_CANVAS_DIMENSION)
      if (w < MIN_CANVAS_WIDTH || h < MIN_CANVAS_HEIGHT) {
        gameLogger.warn('GameCanvas', 'resize below minimum', { w, h, minW: MIN_CANVAS_WIDTH, minH: MIN_CANVAS_HEIGHT })
      }
      cameraRef.current.aspect = w / h
      cameraRef.current.updateProjectionMatrix()
      rendererRef.current.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    // 添加太阳光照
    const sunLight = new THREE.DirectionalLight(0xffffff, 1.2)
    sunLight.position.set(100, 200, 100)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.width = 2048
    sunLight.shadow.mapSize.height = 2048
    sunLight.shadow.camera.near = 0.5
    sunLight.shadow.camera.far = 500
    sunLight.shadow.camera.left = -200
    sunLight.shadow.camera.right = 200
    sunLight.shadow.camera.top = 200
    sunLight.shadow.camera.bottom = -200
    scene.add(sunLight)

    const ambientLight = new THREE.AmbientLight(0x87ceeb, 0.4)
    scene.add(ambientLight)

    // 创建云层 - 增强3D空间感
    const createCloud = (x: number, y: number, z: number) => {
      const cloud = new THREE.Group()
      const cloudGeometry = new THREE.SphereGeometry(8, 16, 16)
      const cloudMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xffffff, 
        transparent: true, 
        opacity: 0.8 
      })
      
      for (let i = 0; i < 5; i++) {
        const cloudPart = new THREE.Mesh(cloudGeometry, cloudMaterial)
        cloudPart.position.set(
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 20
        )
        cloudPart.scale.setScalar(0.5 + Math.random() * 0.5)
        cloud.add(cloudPart)
      }
      
      cloud.position.set(x, y, z)
      return cloud
    }

    // 生成云层
    const clouds: THREE.Group[] = []
    for (let i = 0; i < 30; i++) {
      const cloud = createCloud(
        (Math.random() - 0.5) * 400,
        50 + Math.random() * 100,
        (Math.random() - 0.5) * 400 - 200
      )
      scene.add(cloud)
      clouds.push(cloud)
    }
    meshesRef.current.clouds = clouds

    // 创建玩家飞机模型 - 真实战斗机模型
    const createPlayerMesh = () => {
      const group = new THREE.Group()
      const mainColor = 0x3b82f6
      const accentColor = 0x60a5fa
      const darkColor = 0x1e3a8a

      // 主机身（流线型，前细后粗）
      const fuselageShape = new THREE.Shape()
      fuselageShape.moveTo(0, -1.5)
      fuselageShape.lineTo(0.3, -1.2)
      fuselageShape.lineTo(0.4, -0.5)
      fuselageShape.lineTo(0.45, 0)
      fuselageShape.lineTo(0.4, 0.5)
      fuselageShape.lineTo(0.3, 1.2)
      fuselageShape.lineTo(0, 1.5)
      fuselageShape.lineTo(-0.3, 1.2)
      fuselageShape.lineTo(-0.4, 0.5)
      fuselageShape.lineTo(-0.45, 0)
      fuselageShape.lineTo(-0.4, -0.5)
      fuselageShape.lineTo(-0.3, -1.2)
      fuselageShape.lineTo(0, -1.5)
      
      const fuselageGeometry = new THREE.ExtrudeGeometry(fuselageShape, {
        depth: 3.5,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.1,
        bevelSegments: 3
      })
      const fuselageMaterial = new THREE.MeshPhongMaterial({ 
        color: mainColor,
        shininess: 100,
        specular: 0x333333,
        flatShading: false
      })
      const fuselage = new THREE.Mesh(fuselageGeometry, fuselageMaterial)
      fuselage.rotation.z = Math.PI / 2
      fuselage.rotation.y = Math.PI / 2
      fuselage.castShadow = true
      group.add(fuselage)

      // 机头（尖锐的圆锥）
      const noseGeometry = new THREE.ConeGeometry(0.45, 1.2, 16)
      const noseMaterial = new THREE.MeshPhongMaterial({ 
        color: darkColor,
        shininess: 150
      })
      const nose = new THREE.Mesh(noseGeometry, noseMaterial)
      nose.position.set(1.75, 0, 0)
      nose.rotation.z = -Math.PI / 2
      nose.castShadow = true
      group.add(nose)

      // 驾驶舱（透明玻璃效果）
      const cockpitGeometry = new THREE.SphereGeometry(0.35, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2)
      const cockpitMaterial = new THREE.MeshPhongMaterial({ 
        color: 0x87ceeb,
        transparent: true,
        opacity: 0.3,
        shininess: 200,
        emissive: 0x4444ff,
        emissiveIntensity: 0.2
      })
      const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial)
      cockpit.position.set(0.5, 0.3, 0)
      cockpit.rotation.x = Math.PI / 4
      group.add(cockpit)

      // 主翼（后掠翼设计）
      const mainWingGeometry = new THREE.BoxGeometry(5, 0.15, 2)
      const wingMaterial = new THREE.MeshPhongMaterial({ 
        color: accentColor,
        shininess: 80
      })
      
      // 左主翼
      const leftWing = new THREE.Mesh(mainWingGeometry, wingMaterial)
      leftWing.position.set(0.2, 0, 1.2)
      leftWing.rotation.z = -0.1
      leftWing.castShadow = true
      group.add(leftWing)
      
      // 右主翼
      const rightWing = new THREE.Mesh(mainWingGeometry, wingMaterial)
      rightWing.position.set(0.2, 0, -1.2)
      rightWing.rotation.z = 0.1
      rightWing.castShadow = true
      group.add(rightWing)

      // 翼尖（导弹挂架）
      const wingtipGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8)
      const wingtipMaterial = new THREE.MeshPhongMaterial({ color: 0x888888 })
      
      const leftWingtip = new THREE.Mesh(wingtipGeometry, wingtipMaterial)
      leftWingtip.position.set(0.2, 0, 2.8)
      leftWingtip.rotation.x = Math.PI / 2
      group.add(leftWingtip)
      
      const rightWingtip = new THREE.Mesh(wingtipGeometry, wingtipMaterial)
      rightWingtip.position.set(0.2, 0, -2.8)
      rightWingtip.rotation.x = Math.PI / 2
      group.add(rightWingtip)

      // 水平尾翼（后部）
      const horizontalTailGeometry = new THREE.BoxGeometry(2, 0.12, 1.2)
      const horizontalTail = new THREE.Mesh(horizontalTailGeometry, wingMaterial)
      horizontalTail.position.set(-1.3, 0, 0)
      horizontalTail.castShadow = true
      group.add(horizontalTail)

      // 垂直尾翼（上翘设计）
      const verticalTailGeometry = new THREE.BoxGeometry(0.15, 2, 1)
      const verticalTail = new THREE.Mesh(verticalTailGeometry, wingMaterial)
      verticalTail.position.set(-1.3, 1, 0)
      verticalTail.rotation.z = -0.05
      verticalTail.castShadow = true
      group.add(verticalTail)

      // 双引擎（后置）
      const engineGeometry = new THREE.CylinderGeometry(0.25, 0.3, 0.8, 16)
      const engineMaterial = new THREE.MeshPhongMaterial({ 
        color: 0x222222,
        shininess: 50
      })
      
      const leftEngine = new THREE.Mesh(engineGeometry, engineMaterial)
      leftEngine.position.set(-1.6, 0, 0.6)
      leftEngine.rotation.z = Math.PI / 2
      leftEngine.castShadow = true
      group.add(leftEngine)
      
      const rightEngine = new THREE.Mesh(engineGeometry, engineMaterial)
      rightEngine.position.set(-1.6, 0, -0.6)
      rightEngine.rotation.z = Math.PI / 2
      rightEngine.castShadow = true
      group.add(rightEngine)

      // 引擎喷口（发光效果）
      const nozzleGeometry = new THREE.CylinderGeometry(0.2, 0.25, 0.3, 16)
      const nozzleMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xff6600,
        emissive: 0xff4400,
        emissiveIntensity: 1.5
      })
      
      const leftNozzle = new THREE.Mesh(nozzleGeometry, nozzleMaterial)
      leftNozzle.position.set(-1.9, 0, 0.6)
      leftNozzle.rotation.z = Math.PI / 2
      group.add(leftNozzle)
      
      const rightNozzle = new THREE.Mesh(nozzleGeometry, nozzleMaterial)
      rightNozzle.position.set(-1.9, 0, -0.6)
      rightNozzle.rotation.z = Math.PI / 2
      group.add(rightNozzle)

      // 引擎火焰（动态粒子效果）
      const createFlame = (x: number, z: number) => {
        const flameGroup = new THREE.Group()
        for (let i = 0; i < 8; i++) {
          const flameGeometry = new THREE.ConeGeometry(0.15 - i * 0.015, 0.4, 8)
          const flameMaterial = new THREE.MeshStandardMaterial({ 
            color: [0xffff00, 0xff6600, 0xff3300][i % 3],
            transparent: true,
            opacity: 0.8 - i * 0.1,
            emissive: [0xffff00, 0xff6600, 0xff3300][i % 3],
            emissiveIntensity: 2
          })
          const flame = new THREE.Mesh(flameGeometry, flameMaterial)
          flame.position.set(0, 0, -i * 0.1)
          flame.scale.setScalar(1 + i * 0.2)
          flameGroup.add(flame)
        }
        flameGroup.position.set(x, 0, z)
        flameGroup.rotation.z = Math.PI / 2
        return flameGroup
      }

      const leftFlame = createFlame(-2.1, 0.6)
      group.add(leftFlame)
      
      const rightFlame = createFlame(-2.1, -0.6)
      group.add(rightFlame)

      // 进气口（机身前部）
      const intakeGeometry = new THREE.CylinderGeometry(0.2, 0.25, 0.4, 12)
      const intakeMaterial = new THREE.MeshPhongMaterial({ 
        color: 0x111111,
        shininess: 30
      })
      
      const leftIntake = new THREE.Mesh(intakeGeometry, intakeMaterial)
      leftIntake.position.set(0.8, 0, 0.5)
      leftIntake.rotation.z = Math.PI / 2
      group.add(leftIntake)
      
      const rightIntake = new THREE.Mesh(intakeGeometry, intakeMaterial)
      rightIntake.position.set(0.8, 0, -0.5)
      rightIntake.rotation.z = Math.PI / 2
      group.add(rightIntake)

      // 细节装饰线条
      const stripeGeometry = new THREE.BoxGeometry(3, 0.02, 0.1)
      const stripeMaterial = new THREE.MeshPhongMaterial({ 
        color: darkColor,
        shininess: 150
      })
      
      const stripe1 = new THREE.Mesh(stripeGeometry, stripeMaterial)
      stripe1.position.set(0, 0.3, 0)
      group.add(stripe1)
      
      const stripe2 = new THREE.Mesh(stripeGeometry, stripeMaterial)
      stripe2.position.set(0, -0.3, 0)
      group.add(stripe2)

      return group
    }

    // 创建敌人模型
    const createEnemyMesh = (type: 'normal' | 'fast' | 'boss') => {
      const group = new THREE.Group()
      let scale = 1
      let color = 0x8b5cf6

      if (type === 'boss') {
        scale = 2.5
        color = 0xdc2626
      } else if (type === 'fast') {
        scale = 0.8
        color = 0xf59e0b
      }

      // 敌人机身
      const bodyGeometry = new THREE.OctahedronGeometry(scale * 0.8, 0)
      const bodyMaterial = new THREE.MeshPhongMaterial({ 
        color, 
        emissive: color,
        emissiveIntensity: 0.5,
        shininess: 50
      })
      const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
      body.castShadow = true
      group.add(body)

      // 添加翼
      const wingGeometry = new THREE.BoxGeometry(scale * 2, 0.1, scale * 0.8)
      const wingMaterial = new THREE.MeshPhongMaterial({ color: color * 0.8 })
      const wing = new THREE.Mesh(wingGeometry, wingMaterial)
      wing.castShadow = true
      group.add(wing)

      return group
    }

    // 创建子弹模型（带轨迹）
    const createBulletMesh = (owner: 'player' | 'enemy') => {
      const group = new THREE.Group()
      
      const color = owner === 'player' ? 0xfbbf24 : 0xef4444
      
      // 子弹主体
      const bulletGeometry = new THREE.SphereGeometry(0.2, 8, 8)
      const bulletMaterial = new THREE.MeshStandardMaterial({ 
        color, 
        emissive: color,
        emissiveIntensity: 2
      })
      const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial)
      group.add(bullet)

      // 光晕
      const glowGeometry = new THREE.SphereGeometry(0.4, 8, 8)
      const glowMaterial = new THREE.MeshBasicMaterial({ 
        color, 
        transparent: true,
        opacity: 0.4
      })
      const glow = new THREE.Mesh(glowGeometry, glowMaterial)
      group.add(glow)

      return group
    }

    // 创建爆炸效果
    const createExplosionMesh = () => {
      const group = new THREE.Group()
      const particleCount = 20
      
      for (let i = 0; i < particleCount; i++) {
        const geometry = new THREE.SphereGeometry(0.3, 4, 4)
        const material = new THREE.MeshBasicMaterial({ 
          color: [0xfbbf24, 0xf59e0b, 0xdc2626, 0xff6600][i % 4],
          transparent: true
        })
        const particle = new THREE.Mesh(geometry, material)
        const angle = (i / particleCount) * Math.PI * 2
        const radius = Math.random() * 2
        particle.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          (Math.random() - 0.5) * 2
        )
        group.add(particle)
      }
      
      return group
    }

    // 创建道具3D模型
    const createPowerUpMesh = (type: PowerUp['type']) => {
      const group = new THREE.Group()
      const color = getPowerUpColor(type)
      
      // 核心几何体
      let coreGeometry: THREE.BufferGeometry
      switch (type) {
        case 'shield':
          coreGeometry = new THREE.IcosahedronGeometry(0.8, 0)
          break
        case 'power':
          coreGeometry = new THREE.OctahedronGeometry(0.8, 0)
          break
        case 'health':
          coreGeometry = new THREE.SphereGeometry(0.7, 16, 16)
          break
        case 'speed':
          coreGeometry = new THREE.ConeGeometry(0.6, 1.2, 8)
          break
        case 'clear':
          coreGeometry = new THREE.BoxGeometry(1, 1, 1)
          break
        default:
          coreGeometry = new THREE.SphereGeometry(0.7, 16, 16)
      }
      
      const coreMaterial = new THREE.MeshPhongMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.5,
        shininess: 100,
        transparent: true,
        opacity: 0.9
      })
      const core = new THREE.Mesh(coreGeometry, coreMaterial)
      group.add(core)
      
      // 外环效果
      const ringGeometry = new THREE.TorusGeometry(1.2, 0.1, 8, 32)
      const ringMaterial = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.6
      })
      const ring = new THREE.Mesh(ringGeometry, ringMaterial)
      ring.rotation.x = Math.PI / 2
      group.add(ring)
      
      // 光晕效果
      const glowGeometry = new THREE.SphereGeometry(1.5, 16, 16)
      const glowMaterial = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.2
      })
      const glow = new THREE.Mesh(glowGeometry, glowMaterial)
      group.add(glow)
      
      // 粒子效果
      for (let i = 0; i < 8; i++) {
        const particleGeometry = new THREE.SphereGeometry(0.15, 8, 8)
        const particleMaterial = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.7
        })
        const particle = new THREE.Mesh(particleGeometry, particleMaterial)
        const angle = (i / 8) * Math.PI * 2
        particle.position.set(
          Math.cos(angle) * 1.5,
          Math.sin(angle) * 1.5,
          0
        )
        group.add(particle)
      }
      
      return group
    }

    // 更新props ref
    propsRef.current = { player, enemies, bullets, explosions, powerUps }

    // 动画循环
    let animationId: number
    
    const animate = () => {
      animationId = requestAnimationFrame(animate)
      
      const currentPlayer = propsRef.current.player
      const currentEnemies = propsRef.current.enemies
      const currentBullets = propsRef.current.bullets
      const currentExplosions = propsRef.current.explosions
      const currentPowerUps = propsRef.current.powerUps

      // 初始化玩家模型
      if (currentPlayer.active && !meshesRef.current.player) {
        const playerMesh = createPlayerMesh()
        meshesRef.current.player = playerMesh
        playerMesh.position.set(
          currentPlayer.position.x,
          currentPlayer.position.y,
          currentPlayer.position.z
        )
        scene.add(playerMesh)
      }

      // 更新玩家 - 真正的3D飞行
      if (currentPlayer.active && meshesRef.current.player) {
        const playerMesh = meshesRef.current.player
        
        // 更新位置
        playerMesh.position.set(
          currentPlayer.position.x,
          currentPlayer.position.y,
          currentPlayer.position.z
        )
        
        // 根据移动方向计算3D旋转（俯仰、偏航、翻滚）
        // 平滑旋转
        const targetPitch = Math.atan2(
          currentPlayer.position.y - playerMesh.position.y,
          Math.sqrt(
            Math.pow(currentPlayer.position.x - playerMesh.position.x, 2) +
            Math.pow(currentPlayer.position.z - playerMesh.position.z, 2)
          )
        )
        const targetYaw = Math.atan2(
          currentPlayer.position.x - playerMesh.position.x,
          currentPlayer.position.z - playerMesh.position.z
        )
        
        playerRotationRef.current.pitch += (targetPitch - playerRotationRef.current.pitch) * 0.1
        playerRotationRef.current.yaw += (targetYaw - playerRotationRef.current.yaw) * 0.1
        
        // 应用3D旋转（更真实的飞行姿态）
        playerMesh.rotation.x = playerRotationRef.current.pitch
        playerMesh.rotation.y = playerRotationRef.current.yaw
        
        // 根据转向计算翻滚角度（更真实）
        const rollAmount = Math.sin(playerRotationRef.current.yaw) * 0.3
        playerMesh.rotation.z = rollAmount + Math.sin(Date.now() * 0.003) * 0.05
        
        // 更新引擎火焰动画
        const flames = playerMesh.children.filter(child => 
          child instanceof THREE.Group && child.children.length > 0 && 
          child.children[0] instanceof THREE.Mesh
        )
        flames.forEach((flame) => {
          if (flame instanceof THREE.Group) {
            flame.children.forEach((part, j) => {
              if (part instanceof THREE.Mesh) {
                const time = Date.now() * 0.01
                part.scale.setScalar(1 + Math.sin(time + j) * 0.1)
                part.position.z = -j * 0.1 + Math.sin(time + j) * 0.05
              }
            })
          }
        })
        
        // 第三人称相机跟随（可以看到自己的飞机）
        if (cameraRef.current) {
          // 计算相机位置：在飞机后方、上方、稍微偏移
          const cameraOffset = new THREE.Vector3(0, 3, 8)
          
          // 根据飞机旋转计算相机位置
          cameraOffset.applyQuaternion(playerMesh.quaternion)
          
          cameraRef.current.position.set(
            playerMesh.position.x + cameraOffset.x,
            playerMesh.position.y + cameraOffset.y,
            playerMesh.position.z + cameraOffset.z
          )
          
          // 相机看向飞机前方（稍微向前看）
          const lookAtOffset = new THREE.Vector3(0, 0, -15)
          lookAtOffset.applyQuaternion(playerMesh.quaternion)
          
          cameraRef.current.lookAt(
            playerMesh.position.x + lookAtOffset.x,
            playerMesh.position.y + lookAtOffset.y,
            playerMesh.position.z + lookAtOffset.z
          )
        }
      }

      // 更新敌人
      currentEnemies.forEach((enemy, index) => {
        if (enemy.active) {
          let enemyMesh = meshesRef.current.enemies.get(index)
          if (!enemyMesh) {
            enemyMesh = createEnemyMesh(enemy.type)
            scene.add(enemyMesh)
            meshesRef.current.enemies.set(index, enemyMesh)
          }
          enemyMesh.position.set(enemy.position.x, enemy.position.y, enemy.position.z)
          enemyMesh.rotation.y += 0.02
          enemyMesh.rotation.x += 0.01
          
          // 敌人朝向玩家
          if (meshesRef.current.player) {
            const direction = new THREE.Vector3()
            direction.subVectors(
              new THREE.Vector3(enemy.position.x, enemy.position.y, enemy.position.z),
              meshesRef.current.player.position
            ).normalize()
            enemyMesh.lookAt(
              enemy.position.x - direction.x * 10,
              enemy.position.y - direction.y * 10,
              enemy.position.z - direction.z * 10
            )
          }
        } else {
          const enemyMesh = meshesRef.current.enemies.get(index)
          if (enemyMesh) {
            scene.remove(enemyMesh)
            enemyMesh.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.geometry.dispose()
                if (Array.isArray(child.material)) {
                  child.material.forEach(m => m.dispose())
                } else {
                  child.material.dispose()
                }
              }
            })
            meshesRef.current.enemies.delete(index)
          }
        }
      })

      // 更新子弹
      currentBullets.forEach((bullet, index) => {
        if (bullet.active) {
          let bulletMesh = meshesRef.current.bullets.get(index)
          if (!bulletMesh) {
            bulletMesh = createBulletMesh(bullet.owner)
            scene.add(bulletMesh)
            meshesRef.current.bullets.set(index, bulletMesh)
          }
          bulletMesh.position.set(bullet.position.x, bullet.position.y, bullet.position.z)
          bulletMesh.rotation.y += 0.3
          
          // 子弹朝向移动方向
          const direction = new THREE.Vector3(0, 0, bullet.owner === 'player' ? -1 : 1)
          bulletMesh.lookAt(
            bullet.position.x + direction.x,
            bullet.position.y + direction.y,
            bullet.position.z + direction.z
          )
        } else {
          const bulletMesh = meshesRef.current.bullets.get(index)
          if (bulletMesh) {
            scene.remove(bulletMesh)
            bulletMesh.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.geometry.dispose()
                if (Array.isArray(child.material)) {
                  child.material.forEach(m => m.dispose())
                } else {
                  child.material.dispose()
                }
              }
            })
            meshesRef.current.bullets.delete(index)
          }
        }
      })

      // 更新爆炸
      currentExplosions.forEach((explosion, index) => {
        let explosionMesh = meshesRef.current.explosions.get(index)
        if (!explosionMesh) {
          explosionMesh = createExplosionMesh()
          scene.add(explosionMesh)
          meshesRef.current.explosions.set(index, explosionMesh)
        }
        const progress = explosion.frame / explosion.maxFrames
        explosionMesh.position.set(explosion.position.x, explosion.position.y, explosion.position.z)
        explosionMesh.scale.setScalar(progress * 5)

        explosionMesh.children.forEach((child) => {
          if (child instanceof THREE.Mesh) {
            child.material.opacity = 1 - progress
            const angle = progress * Math.PI * 2
            child.position.x += Math.cos(angle) * 0.1
            child.position.y += Math.sin(angle) * 0.1
            child.position.z += (Math.random() - 0.5) * 0.1
          }
        })

        if (progress >= 1) {
          scene.remove(explosionMesh)
          explosionMesh.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.geometry.dispose()
              if (Array.isArray(child.material)) {
                child.material.forEach(m => m.dispose())
              } else {
                child.material.dispose()
              }
            }
          })
          meshesRef.current.explosions.delete(index)
        }
      })

      // 更新道具
      currentPowerUps.forEach((powerUp, index) => {
        if (powerUp.active) {
          let powerUpMesh = meshesRef.current.powerUps.get(index)
          if (!powerUpMesh) {
            powerUpMesh = createPowerUpMesh(powerUp.type)
            scene.add(powerUpMesh)
            meshesRef.current.powerUps.set(index, powerUpMesh)
          }
          powerUpMesh.position.set(powerUp.position.x, powerUp.position.y, powerUp.position.z)

          // 旋转动画
          const time = Date.now() * 0.001
          powerUpMesh.rotation.x = time
          powerUpMesh.rotation.y = powerUp.rotation
          powerUpMesh.rotation.z = time * 0.5

          // 上下浮动
          powerUpMesh.position.y += Math.sin(time * 2) * 0.02

          // 更新粒子位置
          powerUpMesh.children.forEach((child, i) => {
            if (child instanceof THREE.Mesh && i > 2) {
              const angle = (i - 3) / 8 * Math.PI * 2 + time
              child.position.x = Math.cos(angle) * 1.5
              child.position.y = Math.sin(angle) * 1.5
            }
          })
        } else {
          const powerUpMesh = meshesRef.current.powerUps.get(index)
          if (powerUpMesh) {
            scene.remove(powerUpMesh)
            powerUpMesh.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.geometry.dispose()
                if (Array.isArray(child.material)) {
                  child.material.forEach(m => m.dispose())
                } else {
                  child.material.dispose()
                }
              }
            })
            meshesRef.current.powerUps.delete(index)
          }
        }
      })

      // 云层移动（增强3D空间感）
      meshesRef.current.clouds.forEach((cloud) => {
        cloud.position.z += 0.5
        if (cloud.position.z > 200) {
          cloud.position.z = -400
        }
        cloud.rotation.y += 0.0005
      })

      renderer.render(scene, cameraRef.current!)
    }

    animate()

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', handleResize)
      if (rendererRef.current && container.contains(rendererRef.current.domElement)) {
        container.removeChild(rendererRef.current.domElement)
      }
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          if (Array.isArray(object.material)) {
            object.material.forEach(m => m.dispose())
          } else {
            object.material.dispose()
          }
        }
      })
      rendererRef.current?.dispose()
      sceneRef.current = null
      rendererRef.current = null
      cameraRef.current = null
      gameLogger.info('GameCanvas', 'Three.js disposed')
    }
    } catch (err) {
      const message = err instanceof Error ? err.message : '无法初始化 3D 场景，请刷新页面或尝试其他浏览器'
      gameLogger.error('GameCanvas', 'init failed', { error: String(err) })
      setInitError(message)
      onInitError?.(message)
      return
    }
  }, [onInitError])

  // 同步游戏对象状态
  useEffect(() => {
    propsRef.current = { player, enemies, bullets, explosions, powerUps }
  }, [player, enemies, bullets, explosions, powerUps])

  if (initError) {
    return (
      <div
        className="w-full h-full min-h-[240px] flex items-center justify-center rounded-lg border-2 border-red-200 bg-red-50/90 p-6 text-center"
        role="alert"
      >
        <div>
          <p className="text-red-800 font-semibold mb-2">无法启动 3D 游戏</p>
          <p className="text-red-700 text-sm mb-4">{initError}</p>
          <p className="text-gray-600 text-xs">请尝试：使用 Chrome / Edge / Firefox 最新版，或检查是否禁用 WebGL</p>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full rounded-lg overflow-hidden"
      style={{ minWidth: MIN_CANVAS_WIDTH, minHeight: MIN_CANVAS_HEIGHT }}
    />
  )
}
