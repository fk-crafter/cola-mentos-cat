import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { catSound } from '../utils/catGameSound'
import { buildSofaCat, buildThrowerCat } from '../three/furCats'
import { buildStoryProps } from '../three/storyScene'

type GamePhase =
  | 'story_intro'
  | 'intro'
  | 'transition_in'
  | 'aiming'
  | 'pouring'
  | 'rumbling'
  | 'erupting'
  | 'finished'
  | 'story_outro'
  | 'game_complete'
  | 'failed'

// =============================================================================
// TEXTURES PROCÉDURALES PBR RÉALISTES (PARQUET, TISSU, PELAGE, TUILES)
// =============================================================================
function createParquetTextures() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#7c5638'
  ctx.fillRect(0, 0, 1024, 1024)

  const cols = 8
  const rows = 24
  const w = 1024 / cols
  const h = 1024 / rows

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5)
    for (let c = -1; c <= cols; c++) {
      const x = c * w + offset
      const y = r * h
      const shade = (Math.sin(r * 7.3 + c * 3.1) * 0.5 + 0.5) * 22 - 11
      const red = Math.min(255, Math.max(0, 146 + shade))
      const green = Math.min(255, Math.max(0, 101 + shade * 0.78))
      const blue = Math.min(255, Math.max(0, 65 + shade * 0.55))
      ctx.fillStyle = `rgb(${red | 0}, ${green | 0}, ${blue | 0})`
      ctx.fillRect(x + 1.5, y + 1.5, w - 3, h - 3)

      ctx.strokeStyle = 'rgba(62, 36, 18, 0.16)'
      ctx.lineWidth = 1
      for (let g = 0; g < 5; g++) {
        const gy = y + 4 + ((g + 0.5) * (h - 8)) / 5
        ctx.beginPath()
        ctx.moveTo(x + 2, gy)
        ctx.bezierCurveTo(
          x + w * 0.33,
          gy + Math.sin(g + c) * 2.5,
          x + w * 0.66,
          gy - Math.cos(g + r) * 2.5,
          x + w - 2,
          gy,
        )
        ctx.stroke()
      }
    }
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(3, 3)
  map.anisotropy = 8
  return map
}

function createWalnutWoodTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#422919'
  ctx.fillRect(0, 0, 512, 512)

  for (let i = 0; i < 200; i++) {
    const y = Math.random() * 512
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(24, 12, 5, 0.28)' : 'rgba(98, 62, 38, 0.2)'
    ctx.lineWidth = 1 + Math.random() * 2.2
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(
      170,
      y + (Math.random() - 0.5) * 14,
      340,
      y + (Math.random() - 0.5) * 14,
      512,
      y + (Math.random() - 0.5) * 8,
    )
    ctx.stroke()
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(2, 1)
  return map
}

function createSofaFabricTextures() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  // Tissu bleu-ardoise foncé chic pour faire ressortir à 100% le chat roux et blanc !
  ctx.fillStyle = '#363d47'
  ctx.fillRect(0, 0, 512, 512)

  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle =
      y % 8 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(12,16,22,0.09)'
    ctx.fillRect(0, y, 512, 2)
  }
  for (let x = 0; x < 512; x += 4) {
    ctx.fillStyle =
      x % 8 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(12,16,22,0.08)'
    ctx.fillRect(x, 0, 2, 512)
  }
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const b = 52 + Math.random() * 26
    ctx.fillStyle = `rgba(${(b * 0.9) | 0}, ${b | 0}, ${(b * 1.12) | 0}, 0.22)`
    ctx.fillRect(x, y, 2, 2)
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(5, 5)
  return map
}

function createRoofTilesTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#9e472a'
  ctx.fillRect(0, 0, 512, 512)

  const rows = 12
  const cols = 10
  const rw = 512 / cols
  const rh = 512 / rows
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = (Math.random() - 0.5) * 26
      ctx.fillStyle = `rgb(${(168 + shade) | 0}, ${(76 + shade * 0.5) | 0}, ${(44 + shade * 0.35) | 0})`
      ctx.fillRect(c * rw + 2, r * rh + 2, rw - 4, rh - 3)
      ctx.fillStyle = 'rgba(40, 14, 6, 0.28)'
      ctx.fillRect(c * rw, (r + 1) * rh - 3, rw, 3)
    }
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(4, 3)
  return map
}

function createRugTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#dfd8cc'
  ctx.fillRect(0, 0, 512, 512)

  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const v = 206 + Math.random() * 30
    ctx.fillStyle = `rgb(${v | 0}, ${(v - 6) | 0}, ${(v - 16) | 0})`
    ctx.fillRect(x, y, 2.2, 2.2)
  }

  ctx.strokeStyle = 'rgba(72, 66, 60, 0.32)'
  ctx.lineWidth = 5
  const step = 128
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.beginPath()
      ctx.moveTo(x + step * 0.5, y + 8)
      ctx.lineTo(x + step - 8, y + step * 0.5)
      ctx.lineTo(x + step * 0.5, y + step - 8)
      ctx.lineTo(x + 8, y + step * 0.5)
      ctx.closePath()
      ctx.stroke()
    }
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(2, 2)
  return map
}

function createFurTexture(
  baseHex: string,
  stripeHex: string,
  highlightHex: string,
  striped: boolean,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 512, 512)

  if (striped) {
    ctx.fillStyle = stripeHex
    for (let y = 24; y < 512; y += 48) {
      ctx.beginPath()
      ctx.ellipse(256, y, 260, 11, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  for (let i = 0; i < 11000; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const r = Math.random()
    ctx.strokeStyle =
      r < 0.38 ? stripeHex : r < 0.72 ? baseHex : highlightHex
    ctx.globalAlpha = 0.28 + Math.random() * 0.3
    ctx.lineWidth = 1 + Math.random() * 1.1
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y + 6 + Math.random() * 7)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  return map
}

function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  smoothness = 4,
) {
  const shape = new THREE.Shape()
  const eps = 0.00001
  const r = radius - eps
  shape.absarc(eps, eps, eps, -Math.PI / 2, -Math.PI, true)
  shape.absarc(eps, height - r * 2, eps, Math.PI, Math.PI / 2, true)
  shape.absarc(width - r * 2, height - r * 2, eps, Math.PI / 2, 0, true)
  shape.absarc(width - r * 2, eps, eps, 0, -Math.PI / 2, true)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - radius * 2,
    bevelEnabled: true,
    bevelSegments: smoothness * 2,
    steps: 1,
    bevelSize: r,
    bevelThickness: radius,
    curveSegments: smoothness,
  })
  geo.center()
  return geo
}

type CatMotion = 'static' | 'sway' | 'hop' | 'chaos'

interface LevelConfig {
  name: string
  desc: string
  distance: number
  motion: CatMotion
  amp: number
  speed: number
  hopEvery: number
  closeEvery: number
  closeDur: number
  mentos: number
  required: number
  guide: number
  sway: number
}

const LEVELS: LevelConfig[] = [
  { name: 'Échauffement', desc: 'Il dort la bouche ouverte. Facile.', distance: 0, motion: 'static', amp: 0, speed: 0, hopEvery: 0, closeEvery: 0, closeDur: 0, mentos: 6, required: 1, guide: 1, sway: 1 },
  { name: 'Un peu plus loin', desc: 'Le buffet a reculé. 2 Mentos minimum.', distance: 0.8, motion: 'static', amp: 0, speed: 0, hopEvery: 0, closeEvery: 0, closeDur: 0, mentos: 6, required: 2, guide: 1, sway: 1.2 },
  { name: 'Il gigote', desc: 'Il glisse sur le canapé. Anticipe !', distance: 0.4, motion: 'sway', amp: 0.55, speed: 0.9, hopEvery: 0, closeEvery: 0, closeDur: 0, mentos: 7, required: 2, guide: 1, sway: 1.2 },
  { name: 'Il mâchouille', desc: 'Il ferme la bouche de temps en temps.', distance: 0.8, motion: 'sway', amp: 0.25, speed: 0.7, hopEvery: 0, closeEvery: 3.2, closeDur: 1.2, mentos: 7, required: 3, guide: 0.75, sway: 1.3 },
  { name: 'Il change de place', desc: "Il saute d'un coussin à l'autre.", distance: 1.2, motion: 'hop', amp: 0.92, speed: 0, hopEvery: 2.6, closeEvery: 0, closeDur: 0, mentos: 8, required: 3, guide: 0.6, sway: 1.4 },
  { name: 'Chat sous caféine', desc: 'Il bouge, il ferme la bouche, il est loin. Bonne chance.', distance: 1.6, motion: 'chaos', amp: 0.8, speed: 1.6, hopEvery: 0, closeEvery: 2.8, closeDur: 0.9, mentos: 8, required: 4, guide: 0.45, sway: 1.8 },
]

export function MentosColaCatsGame() {
  const mountRef = useRef<HTMLDivElement | null>(null)

  const [phase, setPhase] = useState<GamePhase>('intro')
  const [mentosInMouth, setMentosInMouth] = useState(0)
  const [mentosLeft, setMentosLeft] = useState(6)
  const [maxAltitudeM, setMaxAltitudeM] = useState(0)
  const [bestAltitudeM, setBestAltitudeM] = useState(0)
  const [pressureBar, setPressureBar] = useState(0)
  const [muted, setMuted] = useState(false)
  const [mouthAligned, setMouthAligned] = useState(false)
  const [statusHint, setStatusHint] = useState<string | null>(null)
  const [levelIdx, setLevelIdx] = useState(0)
  const [unlocked, setUnlocked] = useState(1)
  const [levelBanner, setLevelBanner] = useState(false)
  const [storyBeat, setStoryBeat] = useState(0)
  const levelRef = useRef<LevelConfig>(LEVELS[0])
  const level = LEVELS[levelIdx]

  const phaseRef = useRef<GamePhase>('intro')
  const mentosInMouthRef = useRef(0)
  const mentosLeftRef = useRef(6)

  const ctrlRef = useRef({
    resetSignal: false,
    startGameSignal: false,
    startPourSignal: false,
    startStoryIntroSignal: false,
    startStoryOutroSignal: false,
  })

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    const saved = Number(localStorage.getItem('mentos-cats-unlocked') || '1')
    if (saved > 1) setUnlocked(Math.min(LEVELS.length, saved))
  }, [])

  useEffect(() => {
    if (phase !== 'finished' && phase !== 'story_outro' && phase !== 'game_complete') return
    setUnlocked((prev) => {
      const next = Math.min(LEVELS.length, Math.max(prev, levelIdx + 2))
      localStorage.setItem('mentos-cats-unlocked', String(next))
      return next
    })
  }, [phase, levelIdx])

  useEffect(() => {
    if (!levelBanner) return
    const t = setTimeout(() => setLevelBanner(false), 2400)
    return () => clearTimeout(t)
  }, [levelBanner])

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev
      catSound.muted = next
      return next
    })
  }, [])

  const showHint = useCallback((msg: string) => {
    setStatusHint(msg)
  }, [])

  useEffect(() => {
    if (!statusHint) return
    const timer = setTimeout(() => setStatusHint(null), 1600)
    return () => clearTimeout(timer)
  }, [statusHint])

  const prepareLevel = useCallback((idx: number) => {
    const lv = LEVELS[idx]
    levelRef.current = lv
    setLevelIdx(idx)
    mentosInMouthRef.current = 0
    mentosLeftRef.current = lv.mentos
    setMentosInMouth(0)
    setMentosLeft(lv.mentos)
    setPressureBar(0)
    setMaxAltitudeM(0)
    setStatusHint(null)
    setLevelBanner(true)
    ctrlRef.current.resetSignal = true
  }, [])

  const replayStoryIntro = useCallback(() => {
    setStoryBeat(0)
    ctrlRef.current.startStoryIntroSignal = true
    setPhase('story_intro')
  }, [])

  const finishStoryIntro = useCallback(() => {
    localStorage.setItem('mentos-cats-story-seen', '1')
    catSound.playMeow(1.12)
    prepareLevel(0)
    ctrlRef.current.startGameSignal = true
    setPhase('transition_in')
  }, [prepareLevel])

  const triggerStoryOutro = useCallback(() => {
    setStoryBeat(0)
    ctrlRef.current.startStoryOutroSignal = true
    setPhase('story_outro')
  }, [])

  const skipStoryOutro = useCallback(() => {
    setPhase('game_complete')
  }, [])

  const goToMenu = useCallback(() => {
    ctrlRef.current.resetSignal = true
    setPhase('intro')
  }, [])

  const startFromIntro = useCallback(
    (idx?: number) => {
      if (phaseRef.current !== 'intro') return
      const targetIdx = idx ?? LEVELS.indexOf(levelRef.current)
      // La toute première fois qu'on clique sur "Commencer", on joue d'abord l'histoire d'intro !
      if (!localStorage.getItem('mentos-cats-story-seen') && targetIdx === 0) {
        localStorage.setItem('mentos-cats-story-seen', '1')
        setStoryBeat(0)
        ctrlRef.current.startStoryIntroSignal = true
        setPhase('story_intro')
        return
      }
      localStorage.setItem('mentos-cats-story-seen', '1')
      catSound.playMeow(1.12)
      prepareLevel(targetIdx)
      ctrlRef.current.startGameSignal = true
      setPhase('transition_in')
    },
    [prepareLevel],
  )

  const playLevel = useCallback(
    (idx: number) => {
      prepareLevel(idx)
      setPhase('aiming')
    },
    [prepareLevel],
  )

  const replayGame = useCallback(() => {
    playLevel(LEVELS.indexOf(levelRef.current))
  }, [playLevel])

  const triggerPourCola = useCallback(() => {
    if (
      mentosInMouthRef.current < levelRef.current.required ||
      phaseRef.current !== 'aiming'
    )
      return
    ctrlRef.current.startPourSignal = true
    setPhase('pouring')
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        if (phaseRef.current === 'intro') {
          e.preventDefault()
          startFromIntro()
        } else if (
          e.code === 'Enter' &&
          phaseRef.current === 'aiming' &&
          mentosInMouthRef.current >= levelRef.current.required
        ) {
          e.preventDefault()
          triggerPourCola()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [startFromIntro, triggerPourCola])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    // =========================================================================
    // 1. SCÈNE 3D : APPARTEMENT RÉALISTE + TOIT EN TUILES + CIEL EXTÉRIEUR
    // =========================================================================
    const scene = new THREE.Scene()
    const skyBlue = new THREE.Color('#7eb8e8')
    scene.background = skyBlue

    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / container.clientHeight,
      0.08,
      140,
    )

    // Position caméra "Vue par-derrière l'épaule" (Over-the-shoulder)
    const aimCamPos = new THREE.Vector3(0.24, 1.86, 2.78)
    const aimCamLook = new THREE.Vector3(0.02, 0.92, -1.68)
    camera.position.set(-0.95, 1.38, 0.65)
    camera.lookAt(0.0, 0.88, -1.55)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouchDevice ? 1.5 : 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    container.appendChild(renderer.domElement)

    // Éclairage naturel intérieur + soleil extérieur au-dessus du toit
    const hemiLight = new THREE.HemisphereLight(0xf8f6f0, 0x735b46, 0.95)
    scene.add(hemiLight)

    const sunLight = new THREE.DirectionalLight(0xfff2dd, 2.35)
    sunLight.position.set(-6.5, 9.5, 2.5)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.set(isTouchDevice ? 1024 : 2048, isTouchDevice ? 1024 : 2048)
    sunLight.shadow.camera.near = 1
    sunLight.shadow.camera.far = 28
    sunLight.shadow.camera.left = -6.5
    sunLight.shadow.camera.right = 6.5
    sunLight.shadow.camera.top = 12
    sunLight.shadow.camera.bottom = -3
    sunLight.shadow.bias = -0.0004
    scene.add(sunLight)

    const roomBounceLight = new THREE.PointLight(0xffeed6, 1.05, 9, 1.6)
    roomBounceLight.position.set(0.6, 2.6, 0.8)
    scene.add(roomBounceLight)

    // Textures PBR
    const parquetMap = createParquetTextures()
    const walnutMap = createWalnutWoodTexture()
    const sofaMap = createSofaFabricTextures()
    const rugMap = createRugTexture()
    const roofTileMap = createRoofTilesTexture()
    const darkCatFur = createFurTexture('#25272c', '#16181c', '#454954', false)
    const gingerCatFur = createFurTexture('#d97228', '#963f0e', '#f4a259', true)
    const creamBellyFur = createFurTexture('#f5ede0', '#e4d5c0', '#ffffff', false)

    // =========================================================================
    // 2. MATÉRIAUX MARRON COCA-COLA RÉALISTE (CARAMEL CHAUD TRANSLUCIDE)
    // =========================================================================
    const colaLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0x7c330e, // Vrai marron Coca-Cola caramel profond (pas noir !)
      emissive: 0x3b1504,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    })

    const colaStreamMat = new THREE.MeshPhysicalMaterial({
      color: 0x8c3b12,
      emissive: 0x421805,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.9,
      roughness: 0.1,
      clearcoat: 1,
    })

    const colaFoamMat = new THREE.MeshStandardMaterial({
      color: 0xf1dfc6, // Mousse beige-caramel de vrai Coca !
      emissive: 0x362210,
      emissiveIntensity: 0.18,
      roughness: 0.68,
    })

    // =========================================================================
    // 3. SALON D'APPARTEMENT + PLAFOND DESTRUCTIBLE + TOIT EN TUILES & NUAGES
    // =========================================================================
    const CEILING_Y = 3.75
    const HOLE_X = 0.04
    const HOLE_Z = -1.78

    // Parquet chêne
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 10.5),
      new THREE.MeshStandardMaterial({
        map: parquetMap,
        roughness: 0.44,
        metalness: 0.04,
      }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xdcd5cb,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xede9e1,
      roughness: 0.94,
      side: THREE.DoubleSide,
    })

    // Murs du salon
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, CEILING_Y, 0.22),
      wallMat,
    )
    backWall.position.set(0, CEILING_Y / 2, -3.55)
    backWall.receiveShadow = true
    scene.add(backWall)

    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, CEILING_Y, 10.5),
      wallMat,
    )
    leftWall.position.set(-4.45, CEILING_Y / 2, 0)
    leftWall.receiveShadow = true
    scene.add(leftWall)

    // Mur de droite découpé autour de la vraie porte d'entrée (z ∈ [-0.88, +0.18], h = 2.38m)
    const rightWallBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, CEILING_Y, 4.37),
      wallMat,
    )
    rightWallBack.position.set(4.45, CEILING_Y / 2, -3.065)
    rightWallBack.receiveShadow = true
    scene.add(rightWallBack)

    const rightWallFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, CEILING_Y, 5.07),
      wallMat,
    )
    rightWallFront.position.set(4.45, CEILING_Y / 2, 2.715)
    rightWallFront.receiveShadow = true
    scene.add(rightWallFront)

    const rightWallTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, CEILING_Y - 2.38, 1.06),
      wallMat,
    )
    rightWallTop.position.set(4.45, 2.38 + (CEILING_Y - 2.38) / 2, -0.35)
    rightWallTop.receiveShadow = true
    scene.add(rightWallTop)

    // Plinthe mur du fond
    const baseboard = new THREE.Mesh(
      new THREE.BoxGeometry(10.4, 0.13, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf2ede4, roughness: 0.65 }),
    )
    baseboard.position.set(0, 0.065, -3.42)
    scene.add(baseboard)

    // Plafond construit autour d'une trappe centrale (HOLE_X, HOLE_Z) de 1.5m x 1.5m
    // Comme ça, quand le jet explose la dalle centrale, un VRAI trou s'ouvre vers le toit et le ciel !
    const holeHalf = 0.78
    // Dalle avant (z de -1.0 à +5.2)
    const ceilFront = new THREE.Mesh(
      new THREE.BoxGeometry(9.1, 0.14, 6.2),
      ceilingMat,
    )
    ceilFront.position.set(0, CEILING_Y, HOLE_Z + holeHalf + 3.1)
    ceilFront.receiveShadow = true
    scene.add(ceilFront)

    // Dalle arrière (z de -3.6 à -2.56)
    const ceilBack = new THREE.Mesh(
      new THREE.BoxGeometry(9.1, 0.14, 1.2),
      ceilingMat,
    )
    ceilBack.position.set(0, CEILING_Y, HOLE_Z - holeHalf - 0.6)
    ceilBack.receiveShadow = true
    scene.add(ceilBack)

    // Dalle gauche
    const ceilLeft = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.14, holeHalf * 2),
      ceilingMat,
    )
    ceilLeft.position.set(HOLE_X - holeHalf - 1.9, CEILING_Y, HOLE_Z)
    ceilLeft.receiveShadow = true
    scene.add(ceilLeft)

    // Dalle droite
    const ceilRight = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.14, holeHalf * 2),
      ceilingMat,
    )
    ceilRight.position.set(HOLE_X + holeHalf + 1.9, CEILING_Y, HOLE_Z)
    ceilRight.receiveShadow = true
    scene.add(ceilRight)

    // Partie centrale intacte du plafond (disparaît en éclats quand le Coca transperce le toit !)
    const intactCeilingPatch = new THREE.Mesh(
      new THREE.BoxGeometry(holeHalf * 2 + 0.04, 0.14, holeHalf * 2 + 0.04),
      ceilingMat,
    )
    intactCeilingPatch.position.set(HOLE_X, CEILING_Y, HOLE_Z)
    intactCeilingPatch.receiveShadow = true
    scene.add(intactCeilingPatch)

    // Toiture extérieure en tuiles terre cuite + charpente bois juste au-dessus du plafond !
    const roofTileMat = new THREE.MeshStandardMaterial({
      map: roofTileMap,
      bumpMap: roofTileMap,
      bumpScale: 0.015,
      roughness: 0.78,
    })
    const oakFrameMat = new THREE.MeshStandardMaterial({
      map: walnutMap,
      roughness: 0.5,
    })

    const buildingRoofGroup = new THREE.Group()
    scene.add(buildingRoofGroup)

    // Pentes gauche et droite du toit autour de la zone centrale
    const roofSlopeLeft = new THREE.Mesh(
      new THREE.BoxGeometry(3.9, 0.18, 8.8),
      roofTileMat,
    )
    roofSlopeLeft.position.set(HOLE_X - holeHalf - 1.92, CEILING_Y + 0.72, -0.4)
    roofSlopeLeft.rotation.z = 0.24
    roofSlopeLeft.castShadow = true
    roofSlopeLeft.receiveShadow = true
    buildingRoofGroup.add(roofSlopeLeft)

    const roofSlopeRight = new THREE.Mesh(
      new THREE.BoxGeometry(3.9, 0.18, 8.8),
      roofTileMat,
    )
    roofSlopeRight.position.set(HOLE_X + holeHalf + 1.92, CEILING_Y + 0.72, -0.4)
    roofSlopeRight.rotation.z = -0.24
    roofSlopeRight.castShadow = true
    roofSlopeRight.receiveShadow = true
    buildingRoofGroup.add(roofSlopeRight)

    const roofFrontPatch = new THREE.Mesh(
      new THREE.BoxGeometry(holeHalf * 2 + 0.1, 0.18, 5.2),
      roofTileMat,
    )
    roofFrontPatch.position.set(HOLE_X, CEILING_Y + 1.12, HOLE_Z + holeHalf + 2.6)
    buildingRoofGroup.add(roofFrontPatch)

    const roofBackPatch = new THREE.Mesh(
      new THREE.BoxGeometry(holeHalf * 2 + 0.1, 0.18, 1.5),
      roofTileMat,
    )
    roofBackPatch.position.set(HOLE_X, CEILING_Y + 1.12, HOLE_Z - holeHalf - 0.75)
    buildingRoofGroup.add(roofBackPatch)

    // Partie centrale intacte des tuiles du toit (qui vole en éclats au passage du geyser !)
    const intactRoofPatch = new THREE.Mesh(
      new THREE.BoxGeometry(holeHalf * 2 + 0.08, 0.2, holeHalf * 2 + 0.08),
      roofTileMat,
    )
    intactRoofPatch.position.set(HOLE_X, CEILING_Y + 1.12, HOLE_Z)
    intactRoofPatch.castShadow = true
    buildingRoofGroup.add(intactRoofPatch)

    // Cheminée en briques sur le toit pour bien voir l'échelle extérieure !
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.55, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x8c3b2b, roughness: 0.85 }),
    )
    chimney.position.set(2.25, CEILING_Y + 1.45, -2.1)
    chimney.castShadow = true
    buildingRoofGroup.add(chimney)

    const chimneyCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.12, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x524c48, roughness: 0.8 }),
    )
    chimneyCap.position.set(2.25, CEILING_Y + 2.25, -2.1)
    buildingRoofGroup.add(chimneyCap)

    // Poutres brisées & rebords déchiquetés visibles autour du trou une fois le toit percé !
    const brokenRimGroup = new THREE.Group()
    brokenRimGroup.visible = false
    scene.add(brokenRimGroup)

    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2
      const r = holeHalf + 0.05
      const splinter = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.07, 0.42),
        i % 2 === 0 ? oakFrameMat : ceilingMat,
      )
      splinter.position.set(
        HOLE_X + Math.cos(ang) * r,
        CEILING_Y + (i % 3) * 0.36,
        HOLE_Z + Math.sin(ang) * r,
      )
      splinter.rotation.y = -ang + Math.PI / 2
      splinter.rotation.x = 0.35 + (i % 2) * 0.22
      brokenRimGroup.add(splinter)
    }

    // Nuages 3D volumétriques dans le ciel extérieur au-dessus de l'immeuble
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
    })
    for (let c = 0; c < 14; c++) {
      const cg = new THREE.Group()
      const cx = (c % 2 === 0 ? -1 : 1) * (2.5 + (c * 1.7) % 11)
      const cy = 9.5 + (c * 2.1) % 16
      const cz = -4.5 - (c * 2.3) % 14
      cg.position.set(cx, cy, cz)
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.85 + (p % 2) * 0.45, 14, 12),
          cloudMat,
        )
        puff.position.set((p - 1.5) * 0.75, (p % 2) * 0.25, 0)
        puff.scale.y = 0.62
        cg.add(puff)
      }
      scene.add(cg)
    }

    // Grande fenêtre sur le mur gauche du salon
    const windowGroup = new THREE.Group()
    windowGroup.position.set(-4.32, 2.05, -1.15)
    windowGroup.rotation.y = Math.PI / 2
    scene.add(windowGroup)

    const skyPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xfff8eb }),
    )
    windowGroup.add(skyPane)

    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x262628,
      roughness: 0.45,
      metalness: 0.35,
    })
    const wTop = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.08, 0.1), darkMetalMat)
    wTop.position.y = 1.12
    const wBot = wTop.clone()
    wBot.position.y = -1.12
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.32, 0.1), darkMetalMat)
    wL.position.x = -1.12
    const wR = wL.clone()
    wR.position.x = 1.12
    const wMidV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, 0.08), darkMetalMat)
    const wMidH = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.08), darkMetalMat)
    wMidH.position.y = 0.2
    windowGroup.add(wTop, wBot, wL, wR, wMidV, wMidH)

    // Cadre mural minimaliste derrière le canapé
    const artGroup = new THREE.Group()
    artGroup.position.set(0, 2.32, -3.42)
    scene.add(artGroup)
    const artFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.92, 0.04),
      oakFrameMat,
    )
    artFrame.castShadow = true
    artGroup.add(artFrame)
    const artCanvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.26, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.9 }),
    )
    artCanvas.position.z = 0.022
    artGroup.add(artCanvas)
    const artSun = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 32),
      new THREE.MeshStandardMaterial({ color: 0xc2643a, roughness: 0.85 }),
    )
    artSun.position.set(-0.14, 0.05, 0.025)
    artGroup.add(artSun)

    // Plante verte en pot à gauche du canapé
    const plantGroup = new THREE.Group()
    plantGroup.position.set(-2.15, 0, -2.05)
    scene.add(plantGroup)
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.44, 22),
      new THREE.MeshStandardMaterial({ color: 0xcbbba6, roughness: 0.82 }),
    )
    pot.position.y = 0.22
    pot.castShadow = true
    plantGroup.add(pot)
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x365c34,
      roughness: 0.52,
      side: THREE.DoubleSide,
    })
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2
      const h = 0.42 + (i % 3) * 0.18
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.015, h, 8),
        leafMat,
      )
      stem.position.set(Math.cos(a) * 0.07, 0.42 + h * 0.5, Math.sin(a) * 0.07)
      stem.rotation.z = -Math.cos(a) * 0.34
      stem.rotation.x = Math.sin(a) * 0.34
      plantGroup.add(stem)
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), leafMat)
      leaf.scale.set(0.82, 1.35, 1)
      leaf.position.set(Math.cos(a) * 0.22, 0.42 + h, Math.sin(a) * 0.22)
      leaf.rotation.x = -Math.PI / 2 + Math.sin(a) * 0.45
      leaf.rotation.y = a
      leaf.castShadow = true
      plantGroup.add(leaf)
    }

    // Tapis berbère sous le canapé et la table basse
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.7, 0.016, 2.55),
      new THREE.MeshStandardMaterial({ map: rugMap, roughness: 0.95 }),
    )
    rug.position.set(0, 0.008, -1.05)
    rug.receiveShadow = true
    scene.add(rug)

    // Lampe suspendue au plafond (décalée légèrement à gauche du trou pour osciller au souffle !)
    const pendantPivot = new THREE.Group()
    pendantPivot.position.set(-0.92, CEILING_Y, -1.35)
    scene.add(pendantPivot)
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.72, 8),
      darkMetalMat,
    )
    cord.position.y = -0.36
    pendantPivot.add(cord)
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.2, 28, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x232325,
        roughness: 0.4,
        metalness: 0.5,
        side: THREE.DoubleSide,
      }),
    )
    shade.position.y = -0.75
    pendantPivot.add(shade)

    // =========================================================================
    // 4. MEUBLE #1 : GRAND CANAPÉ 3 PLACES EN TISSU ARDOISE (Z = -1.72)
    // =========================================================================
    const SOFA_Z = -1.72
    const sofaGroup = new THREE.Group()
    sofaGroup.position.set(0, 0, SOFA_Z)
    scene.add(sofaGroup)

    const sofaFabricMat = new THREE.MeshStandardMaterial({
      map: sofaMap,
      bumpMap: sofaMap,
      bumpScale: 0.008,
      roughness: 0.86,
    })

    // Pieds bois
    const legGeo = new THREE.CylinderGeometry(0.036, 0.024, 0.16, 12)
    ;[
      [-1.45, 0.08, -0.44],
      [1.45, 0.08, -0.44],
      [-1.45, 0.08, 0.44],
      [1.45, 0.08, 0.44],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, oakFrameMat)
      leg.position.set(lx, ly, lz)
      leg.castShadow = true
      sofaGroup.add(leg)
    })

    const sofaBase = new THREE.Mesh(
      createRoundedBoxGeometry(3.2, 0.24, 1.08, 0.05, 3),
      sofaFabricMat,
    )
    sofaBase.position.set(0, 0.26, 0)
    sofaBase.castShadow = true
    sofaBase.receiveShadow = true
    sofaGroup.add(sofaBase)

    const sofaBackStructure = new THREE.Mesh(
      createRoundedBoxGeometry(3.2, 0.72, 0.22, 0.06, 3),
      sofaFabricMat,
    )
    sofaBackStructure.position.set(0, 0.68, -0.44)
    sofaBackStructure.castShadow = true
    sofaBackStructure.receiveShadow = true
    sofaGroup.add(sofaBackStructure)

    const armGeo = createRoundedBoxGeometry(0.24, 0.52, 1.08, 0.065, 3)
    const leftArm = new THREE.Mesh(armGeo, sofaFabricMat)
    leftArm.position.set(-1.49, 0.56, 0)
    leftArm.castShadow = true
    leftArm.receiveShadow = true
    const rightArm = leftArm.clone()
    rightArm.position.x = 1.49
    sofaGroup.add(leftArm, rightArm)

    // 3 coussins d'assise (surface supérieure y = 0.57)
    const seatCushionGeo = createRoundedBoxGeometry(0.91, 0.2, 0.88, 0.065, 4)
    ;[-0.92, 0, 0.92].forEach((cx) => {
      const cushion = new THREE.Mesh(seatCushionGeo, sofaFabricMat)
      cushion.position.set(cx, 0.47, 0.06)
      cushion.castShadow = true
      cushion.receiveShadow = true
      sofaGroup.add(cushion)
    })

    // 3 coussins de dossier inclinés vers l'arrière (-0.20 rad autour de X)
    const backCushionGeo = createRoundedBoxGeometry(0.9, 0.48, 0.22, 0.075, 4)
    ;[-0.92, 0, 0.92].forEach((cx) => {
      const bc = new THREE.Mesh(backCushionGeo, sofaFabricMat)
      bc.position.set(cx, 0.79, -0.28)
      bc.rotation.x = -0.2
      bc.castShadow = true
      bc.receiveShadow = true
      sofaGroup.add(bc)
    })

    // Coussin déco terracotta à gauche
    const sidePillow = new THREE.Mesh(
      createRoundedBoxGeometry(0.42, 0.42, 0.15, 0.06, 3),
      new THREE.MeshStandardMaterial({ color: 0xb8643f, roughness: 0.88 }),
    )
    sidePillow.position.set(-1.18, 0.75, -0.08)
    sidePillow.rotation.set(-0.15, 0.42, 0.12)
    sidePillow.castShadow = true
    sofaGroup.add(sidePillow)

    // Table basse en chêne & verre entre le buffet et le canapé (z = -0.12)
    const coffeeTableGroup = new THREE.Group()
    coffeeTableGroup.position.set(0, 0, -0.15)
    scene.add(coffeeTableGroup)

    const ctFrame = new THREE.Mesh(
      createRoundedBoxGeometry(1.24, 0.04, 0.58, 0.015, 2),
      oakFrameMat,
    )
    ctFrame.position.y = 0.37
    ctFrame.castShadow = true
    coffeeTableGroup.add(ctFrame)

    const glassTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.016, 0.5),
      new THREE.MeshPhysicalMaterial({
        color: 0xdbe6e4,
        transparent: true,
        opacity: 0.32,
        roughness: 0.08,
        clearcoat: 1,
      }),
    )
    glassTop.position.y = 0.395
    coffeeTableGroup.add(glassTop)

    ;[
      [-0.55, 0.18, -0.23],
      [0.55, 0.18, -0.23],
      [-0.55, 0.18, 0.23],
      [0.55, 0.18, 0.23],
    ].forEach(([lx, ly, lz]) => {
      const l = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.016, 0.36, 10),
        oakFrameMat,
      )
      l.position.set(lx, ly, lz)
      l.castShadow = true
      coffeeTableGroup.add(l)
    })

    // =========================================================================
    // 5. MEUBLE #2 (1ER PLAN) : BUFFET HAUT EN NOYER MASSIF (Z = +1.72)
    // =========================================================================
    const SIDEBOARD_TOP_Y = 1.22
    const SIDEBOARD_Z = 1.72
    const sideboardGroup = new THREE.Group()
    sideboardGroup.position.set(0, 0, SIDEBOARD_Z)
    scene.add(sideboardGroup)

    const walnutMat = new THREE.MeshStandardMaterial({
      map: walnutMap,
      roughness: 0.38,
      metalness: 0.05,
    })

    const counterTop = new THREE.Mesh(
      createRoundedBoxGeometry(2.05, 0.065, 0.72, 0.018, 3),
      walnutMat,
    )
    counterTop.position.set(0, SIDEBOARD_TOP_Y - 0.032, 0)
    counterTop.castShadow = true
    counterTop.receiveShadow = true
    sideboardGroup.add(counterTop)

    const counterBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.96, 0.94, 0.66),
      walnutMat,
    )
    counterBody.position.set(0, 0.72, 0.02)
    counterBody.castShadow = true
    counterBody.receiveShadow = true
    sideboardGroup.add(counterBody)

    // Paquet de Mentos bleu posé sur le buffet à gauche du chat noir
    const mentosPackGroup = new THREE.Group()
    mentosPackGroup.position.set(-0.62, SIDEBOARD_TOP_Y + 0.032, -0.04)
    mentosPackGroup.rotation.y = 0.42
    sideboardGroup.add(mentosPackGroup)

    const packTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.21, 20),
      new THREE.MeshStandardMaterial({
        color: 0x1d70a8,
        roughness: 0.3,
        metalness: 0.15,
      }),
    )
    packTube.rotation.z = Math.PI / 2
    packTube.castShadow = true
    mentosPackGroup.add(packTube)

    // =========================================================================
    // 6 & 7. CHATS EN VRAIE FOURRURE 3D (STYLE "LITTLE KITTY, BIG CITY")
    // =========================================================================
    const sofaCat = buildSofaCat()
    sofaCat.group.position.set(HOLE_X, 0.57, SOFA_Z + 0.02)
    scene.add(sofaCat.group)
    const {
      bellyPatchMesh,
      sofaFrontArms,
      sofaTailGroup,
      sofaHeadGroup,
      sofaCheeks,
      sofaEyes,
      mouthAnchor,
      mouthLipRing,
    } = sofaCat

    const throwerCat = buildThrowerCat()
    const throwerCatGroup = throwerCat.group
    const THROWER_HOME_POS = new THREE.Vector3(-0.32, SIDEBOARD_TOP_Y, 1.62)
    throwerCatGroup.position.copy(THROWER_HOME_POS)
    scene.add(throwerCatGroup)
    const {
      upperSpinePivot,
      throwerHeadPivot,
      throwArmPivot,
      heldMentos,
      mentosGeo,
      mentosMat,
      throwerTailSegments,
    } = throwerCat

    // Porte d'entrée + Le Maître 3D + Sac de courses (pour l'histoire d'intro et de fin !)
    const storyProps = buildStoryProps()
    scene.add(storyProps.doorRoot)
    scene.add(storyProps.ownerGroup)
    scene.add(storyProps.groceryBagGroup)
    const {
      doorHinge,
      ownerGroup,
      ownerHeadPivot,
      ownerLeftArm,
      ownerRightArm,
      ownerEyes,
      ownerShockMouth,
      groceryBagGroup,
    } = storyProps

    // Contre-jour chaud qui fait briller le duvet des chats (rim light)
    const rimLight = new THREE.DirectionalLight(0xffd9b0, 1.6)
    rimLight.position.set(0.8, 3.2, -6)
    scene.add(rimLight)
    const kittyKeyLight = new THREE.SpotLight(0xfff4e6, 2.2, 6, 0.6, 0.6, 1.2)
    kittyKeyLight.position.set(0.6, 2.6, 0.4)
    kittyKeyLight.target.position.set(HOLE_X, 0.9, SOFA_Z)
    scene.add(kittyKeyLight, kittyKeyLight.target)
    // =========================================================================
    // 8. BOUTEILLE DE COCA 1.5L MARRON CARAMEL POSÉE SUR LE BUFFET
    // =========================================================================
    const bottleGroup = new THREE.Group()
    const BOTTLE_COUNTER_POS = new THREE.Vector3(0.44, SIDEBOARD_TOP_Y, 1.56)
    bottleGroup.position.copy(BOTTLE_COUNTER_POS)
    scene.add(bottleGroup)

    const bottleProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.086, 0.0),
      new THREE.Vector2(0.094, 0.04),
      new THREE.Vector2(0.09, 0.16),
      new THREE.Vector2(0.076, 0.22),
      new THREE.Vector2(0.092, 0.29),
      new THREE.Vector2(0.09, 0.39),
      new THREE.Vector2(0.05, 0.48),
      new THREE.Vector2(0.024, 0.53),
      new THREE.Vector2(0.026, 0.56),
    ]
    const petShell = new THREE.Mesh(
      new THREE.LatheGeometry(bottleProfile, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.3,
        roughness: 0.06,
        clearcoat: 1,
      }),
    )
    petShell.castShadow = true
    bottleGroup.add(petShell)

    // Liquide marron Coca-Cola bien lisible à l'intérieur !
    const colaLiquidInside = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.082, 0.38, 24),
      colaLiquidMat,
    )
    colaLiquidInside.position.y = 0.21
    bottleGroup.add(colaLiquidInside)

    const labelMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0935, 0.0935, 0.12, 28, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xd11f26,
        roughness: 0.3,
        side: THREE.DoubleSide,
      }),
    )
    labelMesh.position.y = 0.33
    bottleGroup.add(labelMesh)

    const labelStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.094, 0.094, 0.015, 28, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    )
    labelStripe.position.y = 0.315
    bottleGroup.add(labelStripe)

    const looseCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.02, 18),
      new THREE.MeshStandardMaterial({ color: 0xd11f26, roughness: 0.4 }),
    )
    looseCap.position.set(0.58, SIDEBOARD_TOP_Y + 0.01, 1.64)
    scene.add(looseCap)

    const nozzleMarker = new THREE.Object3D()
    nozzleMarker.position.set(0, 0.57, 0)
    bottleGroup.add(nozzleMarker)

    const pourStreamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.03, 1, 14),
      colaStreamMat,
    )
    pourStreamMesh.visible = false
    scene.add(pourStreamMesh)

    // =========================================================================
    // 9. COURBE DE VISÉE BALISTIQUE + SYSTÈME DE DÉBRIS DE TOIT & GEYSER MARRON
    // =========================================================================
    const ARC_STEPS = 22
    const arcDots: THREE.Mesh[] = []
    const arcDotGeo = new THREE.SphereGeometry(0.014, 10, 10)
    for (let i = 0; i < ARC_STEPS; i++) {
      const t = i / (ARC_STEPS - 1)
      const dot = new THREE.Mesh(
        arcDotGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: (1 - t * 0.5) * 0.6,
        }),
      )
      dot.visible = false
      scene.add(dot)
      arcDots.push(dot)
    }

    const targetRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.105, 32),
      targetRingMat,
    )
    targetRing.rotation.x = -Math.PI / 2 + 0.55
    targetRing.visible = false
    scene.add(targetRing)

    // Colonne géante du geyser MARRON COCA-COLA qui transperce le toit jusqu'au ciel !
    const geyserGroup = new THREE.Group()
    geyserGroup.visible = false
    scene.add(geyserGroup)

    const geyserColaCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.072, 1, 24),
      colaLiquidMat,
    )
    geyserColaCore.position.y = 0.5
    geyserGroup.add(geyserColaCore)

    const geyserFoamOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.095, 1, 24),
      new THREE.MeshStandardMaterial({
        color: 0xc99663, // Mousse caramel-cola marron clair !
        emissive: 0x3b1a06,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.68,
        roughness: 0.55,
      }),
    )
    geyserFoamOuter.position.y = 0.5
    geyserGroup.add(geyserFoamOuter)

    const geyserCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 20, 16),
      colaFoamMat,
    )
    geyserCrown.position.y = 1.0
    geyserGroup.add(geyserCrown)

    // Particules : Mentos, gouttes de Coca marron, mousse, et débris de plafond/tuiles !
    const GRAVITY = -9.81

    interface FlyingMentos {
      mesh: THREE.Mesh
      pos: THREE.Vector3
      vel: THREE.Vector3
      rotVel: THREE.Vector3
      bounces: number
      settled: boolean
    }
    const flyingMentosList: FlyingMentos[] = []

    interface LiquidParticle {
      mesh: THREE.Mesh
      vel: THREE.Vector3
      life: number
      maxLife: number
      isFoam: boolean
    }
    const liquidParticles: LiquidParticle[] = []
    const dropGeo = new THREE.SphereGeometry(0.042, 10, 8)

    interface RoofDebris {
      mesh: THREE.Mesh
      vel: THREE.Vector3
      rotVel: THREE.Vector3
      life: number
    }
    const debrisList: RoofDebris[] = []
    const puddles: THREE.Mesh[] = []

    const spawnLiquid = (
      origin: THREE.Vector3,
      vel: THREE.Vector3,
      isFoam: boolean,
      scale: number,
      maxLife: number,
    ) => {
      if (liquidParticles.length > 260) return
      const mesh = new THREE.Mesh(
        dropGeo,
        isFoam ? colaFoamMat : colaLiquidMat,
      )
      mesh.position.copy(origin)
      mesh.scale.setScalar(scale)
      scene.add(mesh)
      liquidParticles.push({ mesh, vel: vel.clone(), life: 0, maxLife, isFoam })
    }

    const spawnRoofExplosionDebris = () => {
      for (let i = 0; i < 42; i++) {
        const type = i % 3
        const geo =
          type === 0
            ? new THREE.BoxGeometry(0.24, 0.06, 0.18) // Tuile terre cuite
            : type === 1
              ? new THREE.BoxGeometry(0.22, 0.08, 0.22) // Morceau de plâtre
              : new THREE.BoxGeometry(0.08, 0.08, 0.48) // Latte de bois charpente
        const mat =
          type === 0 ? roofTileMat : type === 1 ? ceilingMat : oakFrameMat
        const mesh = new THREE.Mesh(geo, mat)
        const ang = Math.random() * Math.PI * 2
        const r = Math.random() * 0.65
        mesh.position.set(
          HOLE_X + Math.cos(ang) * r,
          CEILING_Y + (type === 0 ? 1.15 : 0.1),
          HOLE_Z + Math.sin(ang) * r,
        )
        mesh.castShadow = true
        scene.add(mesh)

        const speed = 2.5 + Math.random() * 5.2
        debrisList.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(ang) * speed,
            4.5 + Math.random() * 7.5,
            Math.sin(ang) * speed,
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 12,
            (Math.random() - 0.5) * 12,
            (Math.random() - 0.5) * 12,
          ),
          life: 0,
        })
      }
    }

    const spawnPuddle = (x: number, y: number, z: number, isFoam: boolean) => {
      if (puddles.length > 50) return
      const p = new THREE.Mesh(
        new THREE.CircleGeometry(0.07 + Math.random() * 0.14, 18),
        isFoam ? colaFoamMat : colaLiquidMat,
      )
      p.rotation.x = -Math.PI / 2
      p.position.set(x, y + 0.005, z)
      scene.add(p)
      puddles.push(p)
    }

    // =========================================================================
    // 10. ENTRÉES SOURIS / VISÉE 3D
    // =========================================================================
    const pointerNorm = { x: 0, y: 0.08 }
    let throwCooldown = 0
    let pawFlickTimer = 0
    let mouthJoltTimer = 0
    let bodyAnnoyedTimer = 0

    let phaseTimer = 0
    let glugTimer = 0
    let currentJetHeight = 0
    let roofSmashed = false
    let lampSwingAngle = 0
    let lampSwingVel = 0

    const mouthWorldPos = new THREE.Vector3()
    const pawWorldPos = new THREE.Vector3()
    const currentAimTarget = new THREE.Vector3(0.04, 1.0, -1.72)
    let currentFlightTime = 0.62
    const launchVelocity = new THREE.Vector3()
    let lastAlignedState = false
    let catMotionT = 0
    let hopTimer = 1.5
    let hopX = HOLE_X
    let mouthOpenSmooth = 1
    let storyCueFlags = 0
    let lastStoryBeat = -1

    const computeBallisticVelocity = (
      start: THREE.Vector3,
      target: THREE.Vector3,
      flightT: number,
      outVel: THREE.Vector3,
    ) => {
      outVel.x = (target.x - start.x) / flightT
      outVel.z = (target.z - start.z) / flightT
      outVel.y = (target.y - start.y - 0.5 * GRAVITY * flightT * flightT) / flightT
    }

    const updatePointerFromEvent = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect()
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1)
      pointerNorm.x = Math.max(-1, Math.min(1, nx))
      pointerNorm.y = Math.max(-1, Math.min(1, ny))
    }

    const fireMentos = () => {
      if (phaseRef.current !== 'aiming') return
      if (mentosLeftRef.current <= 0 || throwCooldown > 0) return

      throwCooldown = 0.32
      pawFlickTimer = 0.22
      mentosLeftRef.current -= 1
      setMentosLeft(mentosLeftRef.current)

      catSound.playThrow()

      heldMentos.getWorldPosition(pawWorldPos)
      computeBallisticVelocity(
        pawWorldPos,
        currentAimTarget,
        currentFlightTime,
        launchVelocity,
      )

      const mMesh = new THREE.Mesh(mentosGeo, mentosMat)
      mMesh.position.copy(pawWorldPos)
      mMesh.castShadow = true
      scene.add(mMesh)

      flyingMentosList.push({
        mesh: mMesh,
        pos: pawWorldPos.clone(),
        vel: launchVelocity.clone(),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 14,
        ),
        bounces: 0,
        settled: false,
      })
    }

    // Souris : la position vise directement, clic = lancer.
    // Tactile : glisser n'importe où pour déplacer la visée (comme un joystick,
    // le doigt ne cache jamais la bouche), relâcher pour lancer.
    const touchDrag = {
      active: false,
      id: -1,
      startX: 0,
      startY: 0,
      baseX: 0,
      baseY: 0,
    }
    const TOUCH_SENS = 2.4

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        updatePointerFromEvent(e.clientX, e.clientY)
        return
      }
      if (!touchDrag.active || e.pointerId !== touchDrag.id) return
      const rect = renderer.domElement.getBoundingClientRect()
      const dx = ((e.clientX - touchDrag.startX) / rect.width) * TOUCH_SENS
      const dy = ((e.clientY - touchDrag.startY) / rect.height) * TOUCH_SENS
      pointerNorm.x = Math.max(-1, Math.min(1, touchDrag.baseX + dx))
      pointerNorm.y = Math.max(-1, Math.min(1, touchDrag.baseY - dy))
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        if (e.button !== 0) return
        updatePointerFromEvent(e.clientX, e.clientY)
        if (phaseRef.current === 'aiming') fireMentos()
        return
      }
      if (touchDrag.active) return
      touchDrag.active = true
      touchDrag.id = e.pointerId
      touchDrag.startX = e.clientX
      touchDrag.startY = e.clientY
      touchDrag.baseX = pointerNorm.x
      touchDrag.baseY = pointerNorm.y
      try {
        renderer.domElement.setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return
      if (!touchDrag.active || e.pointerId !== touchDrag.id) return
      touchDrag.active = false
      if (e.type === 'pointerup' && phaseRef.current === 'aiming') fireMentos()
    }

    const domEl = renderer.domElement
    domEl.style.touchAction = 'none'
    domEl.addEventListener('pointermove', onPointerMove)
    domEl.addEventListener('pointerdown', onPointerDown)
    domEl.addEventListener('pointerup', onPointerUp)
    domEl.addEventListener('pointercancel', onPointerUp)

    // FOV adaptée au portrait (iPhone) pour voir le canapé ET le chat lanceur
    const applyFov = () => {
      const aspect = container.clientWidth / container.clientHeight
      camera.aspect = aspect
      camera.fov = aspect < 1 ? Math.min(78, 44 + (1 - aspect) * 52) : 44
      camera.updateProjectionMatrix()
    }
    applyFov()

    const onResize = () => {
      if (!container) return
      applyFov()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    // =========================================================================
    // 11. BOUCLE D'ANIMATION TEMPS RÉEL (INTRO -> VISÉE -> VERSAGE -> TOIT PERCÉ)
    // =========================================================================
    let animId = 0
    const startPerf = performance.now()
    let prevPerf = startPerf
    const desiredCamPos = new THREE.Vector3().copy(camera.position)
    const desiredCamLook = new THREE.Vector3(0, 0.9, -1.5)
    const smoothCamLook = new THREE.Vector3(0, 0.9, -1.5)
    const nozzleWorldPos = new THREE.Vector3()
    const tmpVec = new THREE.Vector3()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const nowPerf = performance.now()
      const dt = Math.min((nowPerf - prevPerf) / 1000, 0.05)
      prevPerf = nowPerf
      const elapsed = (nowPerf - startPerf) / 1000

      // Reset complet de la scène (plafond + toit réparés !)
      if (ctrlRef.current.resetSignal) {
        ctrlRef.current.resetSignal = false
        const lvReset = levelRef.current
        const off = lvReset.distance
        sideboardGroup.position.z = SIDEBOARD_Z + off
        THROWER_HOME_POS.z = 1.62 + off
        BOTTLE_COUNTER_POS.z = 1.56 + off
        looseCap.position.z = 1.64 + off
        aimCamPos.set(0.24, 1.86 + off * 0.18, 2.78 + off)
        catMotionT = 0
        hopTimer = 1.5
        hopX = HOLE_X
        mouthOpenSmooth = 1
        sofaCat.group.position.set(HOLE_X, 0.57, SOFA_Z + 0.02)
        phaseTimer = 0
        currentJetHeight = 0
        roofSmashed = false
        lampSwingAngle = 0
        lampSwingVel = 0

        intactCeilingPatch.visible = true
        intactRoofPatch.visible = true
        brokenRimGroup.visible = false
        geyserGroup.visible = false
        pourStreamMesh.visible = false
        looseCap.visible = true

        flyingMentosList.forEach((m) => scene.remove(m.mesh))
        flyingMentosList.length = 0
        liquidParticles.forEach((p) => scene.remove(p.mesh))
        liquidParticles.length = 0
        debrisList.forEach((d) => scene.remove(d.mesh))
        debrisList.length = 0
        puddles.forEach((p) => scene.remove(p))
        puddles.length = 0

        throwerCatGroup.position.copy(THROWER_HOME_POS)
        throwerCatGroup.rotation.set(0, 0, 0)
        bottleGroup.position.copy(BOTTLE_COUNTER_POS)
        bottleGroup.rotation.set(0, 0, 0)
        bottleGroup.visible = true
        colaLiquidInside.scale.y = 1
        sofaCheeks.forEach((c) => c.scale.setScalar(1))

        doorHinge.rotation.y = 0
        ownerGroup.visible = false
        groceryBagGroup.visible = false
      }

      if (ctrlRef.current.startStoryIntroSignal) {
        ctrlRef.current.startStoryIntroSignal = false
        phaseTimer = 0
        storyCueFlags = 0
        lastStoryBeat = -1
        intactCeilingPatch.visible = true
        intactRoofPatch.visible = true
        brokenRimGroup.visible = false
        geyserGroup.visible = false
        pourStreamMesh.visible = false
        bottleGroup.visible = true
        bottleGroup.position.copy(BOTTLE_COUNTER_POS)
        bottleGroup.rotation.set(0, 0, 0)
        sofaCat.group.position.set(HOLE_X, 0.57, SOFA_Z + 0.02)
        // Au début de l'intro, le chaton noir est sagement au sol avant de sauter sur le buffet !
        throwerCatGroup.position.set(-0.32, 0, 0.85)
        throwerCatGroup.rotation.set(0, -1.2, 0)
        camera.position.set(1.35, 1.48, 0.95)
      }

      if (ctrlRef.current.startStoryOutroSignal) {
        ctrlRef.current.startStoryOutroSignal = false
        phaseTimer = 0
        storyCueFlags = 0
        lastStoryBeat = -1
        // S'assure que le salon a bien le toit explosé et des flaques de Coca partout !
        intactCeilingPatch.visible = false
        intactRoofPatch.visible = false
        brokenRimGroup.visible = true
        geyserGroup.visible = false
        pourStreamMesh.visible = false
        if (puddles.length < 14) {
          for (let k = 0; k < 22; k++) {
            spawnPuddle(
              (Math.random() - 0.5) * 2.6,
              k % 3 === 0 ? 0.58 : 0.018,
              SOFA_Z + (Math.random() - 0.3) * 1.9,
              k % 2 === 0,
            )
          }
        }
        sofaCat.group.position.set(HOLE_X + 0.16, 0.57, SOFA_Z + 0.02)
        // Le chaton noir est assis innocemment juste à côté de son complice sur le canapé !
        throwerCatGroup.position.set(HOLE_X - 0.36, 0.58, SOFA_Z + 0.08)
        throwerCatGroup.rotation.set(0, Math.PI, 0)
        upperSpinePivot.rotation.set(0.35, 0, 0)
        throwerHeadPivot.rotation.set(0, 0, 0)
        doorHinge.rotation.y = 0
        ownerGroup.visible = true
        ownerGroup.position.set(4.52, 0, -0.35)
        ownerGroup.rotation.set(0, -Math.PI / 2, 0)
        ownerShockMouth.visible = false
        ownerEyes.forEach((e) => e.scale.setScalar(1))
        groceryBagGroup.visible = true
        camera.position.set(1.25, 1.48, 1.15)
      }

      if (ctrlRef.current.startGameSignal) {
        ctrlRef.current.startGameSignal = false
        phaseTimer = 0
      }

      if (ctrlRef.current.startPourSignal) {
        ctrlRef.current.startPourSignal = false
        phaseTimer = 0
        glugTimer = 0
        catSound.playMeow(1.08)
      }

      // ===== MOUVEMENTS DU CHAT ROUX SELON LE NIVEAU =====
      const lv = levelRef.current
      let catTargetX = HOLE_X
      let mouthTarget = 1
      if (phaseRef.current === 'story_intro') {
        mouthTarget = phaseTimer < 7.4 ? 0.06 : 1
      } else if (phaseRef.current === 'story_outro' || phaseRef.current === 'game_complete') {
        mouthTarget = 0.05
        catTargetX = HOLE_X + 0.16
      } else if (phaseRef.current === 'aiming') {
        catMotionT += dt
        if (lv.motion === 'sway') {
          catTargetX = HOLE_X + Math.sin(catMotionT * lv.speed) * lv.amp
        } else if (lv.motion === 'chaos') {
          catTargetX =
            HOLE_X +
            Math.sin(catMotionT * lv.speed) * lv.amp * 0.7 +
            Math.sin(catMotionT * lv.speed * 2.3 + 1) * lv.amp * 0.3
        } else if (lv.motion === 'hop') {
          hopTimer -= dt
          if (hopTimer <= 0) {
            hopTimer = lv.hopEvery * (0.7 + Math.random() * 0.6)
            const spots = [-lv.amp, 0, lv.amp].filter(
              (x) => Math.abs(x + HOLE_X - hopX) > 0.1,
            )
            hopX = HOLE_X + spots[Math.floor(Math.random() * spots.length)]
            catSound.playMeow(0.95)
          }
          catTargetX = hopX
        }
        if (lv.closeEvery > 0) {
          const cyc = catMotionT % lv.closeEvery
          mouthTarget = cyc > lv.closeEvery - lv.closeDur ? 0 : 1
        }
      }
      const catGrp = sofaCat.group
      const followSpeed = lv.motion === 'hop' ? 6 : 10
      const gap = catTargetX - catGrp.position.x
      catGrp.position.x += gap * Math.min(1, dt * followSpeed)
      catGrp.position.y =
        0.57 + (lv.motion === 'hop' ? Math.min(0.25, Math.abs(gap) * 0.35) : 0)
      mouthOpenSmooth = THREE.MathUtils.lerp(
        mouthOpenSmooth,
        mouthTarget,
        Math.min(1, dt * 9),
      )
      const ms = 0.12 + 0.88 * mouthOpenSmooth
      mouthAnchor.scale.set(ms, 1, ms)

      mouthAnchor.getWorldPosition(mouthWorldPos)

      // Respiration réaliste du gros chat roux assis sur le canapé + queues
      const breath = Math.sin(elapsed * 2.2) * 0.035
      bellyPatchMesh.scale.set(0.95 + breath, 1.25, 0.58 + breath * 1.4)
      sofaTailGroup.rotation.y = Math.sin(elapsed * 1.5) * 0.16

      throwerTailSegments.forEach((seg, idx) => {
        seg.rotation.z = Math.sin(elapsed * 2.2 - idx * 0.55) * 0.14
        seg.rotation.x = idx === 0 ? 0.55 : 0.12 + Math.cos(elapsed * 1.6 + idx) * 0.05
      })

      // Oscillation physique de la lampe du salon
      lampSwingVel += -12.5 * Math.sin(lampSwingAngle) * dt
      lampSwingVel *= Math.exp(-1.15 * dt)
      lampSwingAngle += lampSwingVel * dt
      pendantPivot.rotation.z = lampSwingAngle

      if (mouthJoltTimer > 0) {
        mouthJoltTimer -= dt
        const s = 1 + Math.sin(mouthJoltTimer * 28) * 0.18
        mouthLipRing.scale.set(1.06 * s, 0.94 * s, 1)
        sofaFrontArms.forEach((arm, idx) => {
          arm.rotation.x = 0.55 - Math.sin(elapsed * 24 + idx) * 0.22
        })
      } else {
        mouthLipRing.scale.set(1.06, 0.94, 1)
      }

      if (bodyAnnoyedTimer > 0) {
        bodyAnnoyedTimer -= dt
        sofaHeadGroup.rotation.z = Math.sin(elapsed * 32) * 0.09
        sofaEyes.forEach((e) => e.scale.set(1, 0.3, 1))
      } else {
        sofaHeadGroup.rotation.z = THREE.MathUtils.lerp(
          sofaHeadGroup.rotation.z,
          0,
          dt * 8,
        )
        sofaEyes.forEach((e) => e.scale.set(1, 1, 1))
      }

      // =======================================================================
      // GESTION DES PHASES (INTRO CINÉMATIQUE -> VISÉE -> VERSAGE -> TOIT PERCÉ)
      // =======================================================================
      const activePhase = phaseRef.current

      if (activePhase === 'story_intro') {
        phaseTimer += dt
        const beat = phaseTimer < 3.8 ? 0 : phaseTimer < 7.5 ? 1 : 2
        if (beat !== lastStoryBeat) {
          lastStoryBeat = beat
          setStoryBeat(beat)
        }

        if (beat === 0) {
          // Scène 1 : Le maître salue les chats sur le pas de la porte ouverte sur le jardin/rue, puis sort !
          ownerGroup.visible = true
          groceryBagGroup.visible = false
          ownerShockMouth.visible = false
          const walkOut = Math.min(1, Math.max(0, (phaseTimer - 1.35) / 1.35))
          ownerGroup.position.set(3.95 + walkOut * 1.45, 0.03, -0.35)
          ownerGroup.rotation.set(0, -Math.PI / 2, 0)
          ownerHeadPivot.rotation.set(0.08, Math.sin(phaseTimer * 2.5) * 0.15, 0)
          // Salut de la main droite
          ownerRightArm.rotation.set(0, 0, 2.35 + Math.sin(phaseTimer * 10) * 0.25)
          ownerLeftArm.rotation.set(0.2, 0, -0.15)

          if (phaseTimer < 2.55) {
            doorHinge.rotation.y = -1.18
          } else {
            doorHinge.rotation.y = THREE.MathUtils.lerp(doorHinge.rotation.y, 0, Math.min(1, dt * 14))
            if ((storyCueFlags & 1) === 0 && doorHinge.rotation.y > -0.15) {
              storyCueFlags |= 1
              catSound.playDoorShutLock()
            }
          }

          desiredCamPos.set(1.35, 1.48, 0.95)
          desiredCamLook.set(4.45, 1.25, -0.35)
          heldMentos.visible = false
        } else if (beat === 1) {
          // Scène 2 : Le chaton noir bondit sur le buffet à côté du Coca 1.5L et des Mentos !
          ownerGroup.visible = false
          doorHinge.rotation.y = 0
          const bt = phaseTimer - 3.8
          if ((storyCueFlags & 2) === 0 && bt > 0.25) {
            storyCueFlags |= 2
            catSound.playMeow(1.22)
          }
          const jumpT = Math.min(1, bt / 0.75)
          const jumpArc = Math.sin(jumpT * Math.PI) * 0.48
          throwerCatGroup.position.set(
            -0.32,
            THREE.MathUtils.lerp(0, SIDEBOARD_TOP_Y, jumpT) + jumpArc,
            THREE.MathUtils.lerp(0.85, 1.62, jumpT),
          )
          throwerCatGroup.rotation.y = THREE.MathUtils.lerp(-1.2, 0, jumpT)
          upperSpinePivot.rotation.y = Math.sin(bt * 2.6) * 0.28
          throwerHeadPivot.rotation.y = Math.sin(bt * 3.2) * 0.35
          heldMentos.visible = bt > 1.1

          desiredCamPos.set(-1.05 + bt * 0.12, 1.52, 2.55)
          desiredCamLook.set(0.05, 1.36, 1.6)
        } else {
          // Scène 3 : Le gros chat roux sur le canapé ouvre grand la bouche vers le plafond !
          const bt = phaseTimer - 7.5
          if ((storyCueFlags & 4) === 0 && bt > 0.3) {
            storyCueFlags |= 4
            catSound.playMeow(0.92)
          }
          throwerCatGroup.position.copy(THROWER_HOME_POS)
          throwerCatGroup.rotation.set(0, 0, 0)
          heldMentos.visible = true

          desiredCamPos.set(0.72 - bt * 0.12, 1.24 + bt * 0.06, -0.18 + bt * 0.15)
          desiredCamLook.set(HOLE_X, 0.96, SOFA_Z + 0.02)
        }

        if (phaseTimer >= 11.2) {
          localStorage.setItem('mentos-cats-story-seen', '1')
          levelRef.current = LEVELS[0]
          setLevelIdx(0)
          mentosInMouthRef.current = 0
          mentosLeftRef.current = LEVELS[0].mentos
          setMentosInMouth(0)
          setMentosLeft(LEVELS[0].mentos)
          setLevelBanner(true)
          ctrlRef.current.resetSignal = true
          phaseTimer = 0
          setPhase('transition_in')
        }
      } else if (activePhase === 'story_outro') {
        phaseTimer += dt
        const beat = phaseTimer < 4.0 ? 0 : phaseTimer < 8.2 ? 1 : 2
        if (beat !== lastStoryBeat) {
          lastStoryBeat = beat
          setStoryBeat(beat)
        }

        if (beat === 0) {
          // Scène finale 1 : La porte s'ouvre, le maître entre avec sa baguette… et lâche son sac !
          if ((storyCueFlags & 1) === 0 && phaseTimer > 0.15) {
            storyCueFlags |= 1
            catSound.playDoorUnlockOpen()
          }
          if (phaseTimer > 0.55) {
            doorHinge.rotation.y = THREE.MathUtils.lerp(
              doorHinge.rotation.y,
              -1.22,
              Math.min(1, dt * 6),
            )
          }
          const enterT = Math.min(1, Math.max(0, (phaseTimer - 0.65) / 1.15))
          ownerGroup.visible = true
          ownerGroup.position.set(5.15 - enterT * 1.57, 0.02, -0.35)
          ownerGroup.rotation.set(0, -Math.PI / 2, 0)

          if (phaseTimer < 2.15) {
            ownerRightArm.rotation.set(-0.35, 0, 0.12)
            ownerLeftArm.rotation.set(0.15, 0, -0.1)
            groceryBagGroup.position.set(ownerGroup.position.x - 0.1, 0.72, -0.12)
            groceryBagGroup.rotation.set(0, 0, 0)
          } else {
            // CHOC ! Les yeux s'écarquillent et le sac de courses tombe par terre !
            if ((storyCueFlags & 2) === 0) {
              storyCueFlags |= 2
              catSound.playBagDrop()
            }
            ownerShockMouth.visible = true
            ownerEyes.forEach((e) => e.scale.setScalar(1.4))
            const dropT = Math.min(1, (phaseTimer - 2.15) / 0.35)
            groceryBagGroup.position.set(
              3.5,
              THREE.MathUtils.lerp(0.72, 0.08, dropT * dropT),
              -0.12,
            )
            groceryBagGroup.rotation.z = dropT * 1.18
            ownerRightArm.rotation.set(-0.2, 0, 0.45)
            ownerLeftArm.rotation.set(-0.2, 0, -0.45)
          }

          desiredCamPos.set(1.25, 1.46, 1.15)
          desiredCamLook.set(4.25, 1.24, -0.35)
        } else if (beat === 1) {
          // Scène finale 2 : Mains sur la tête devant le salon trempé et le toit explosé !
          const bt = phaseTimer - 4.0
          ownerGroup.position.set(3.55, 0, -0.35)
          ownerShockMouth.visible = true
          // Les deux mains sur la tête !
          ownerLeftArm.rotation.set(-0.35, 0, -2.55)
          ownerRightArm.rotation.set(-0.35, 0, 2.55)
          ownerHeadPivot.rotation.set(
            -0.28,
            Math.sin(bt * 7.5) * 0.28,
            0,
          )

          const panUp = Math.min(1, bt / 2.8)
          desiredCamPos.set(2.95, 1.62, 1.48)
          desiredCamLook.set(
            HOLE_X + 0.3 * (1 - panUp),
            THREE.MathUtils.lerp(1.05, CEILING_Y + 0.45, panUp),
            SOFA_Z,
          )
        } else {
          // Scène finale 3 : Gros plan sur les 2 chats assis côte à côte l'air 100% innocent !
          const bt = phaseTimer - 8.2
          if ((storyCueFlags & 4) === 0 && bt > 0.45) {
            storyCueFlags |= 4
            catSound.playMeow(1.28)
          }
          // Goutte de Coca qui goutte encore du plafond cassé !
          if (Math.random() < 0.16) {
            spawnLiquid(
              new THREE.Vector3(HOLE_X - 0.1, CEILING_Y, SOFA_Z + 0.1),
              new THREE.Vector3(0, -0.4, 0),
              false,
              0.75,
              1.4,
            )
          }
          sofaHeadGroup.rotation.z = Math.sin(bt * 2.8) * 0.16
          throwerHeadPivot.rotation.z = -Math.sin(bt * 2.8) * 0.18

          desiredCamPos.set(-0.08, 1.16, -0.15)
          desiredCamLook.set(-0.1, 0.92, SOFA_Z + 0.04)
        }

        if (phaseTimer >= 12.2) {
          setPhase('game_complete')
        }
      } else if (activePhase === 'game_complete') {
        desiredCamPos.set(1.45, 2.25, 2.35)
        desiredCamLook.set(0.35, 1.35, SOFA_Z)
      } else if (activePhase === 'intro') {
        // Travelling cinématique doux dans le salon montrant clairement le chat roux
        // assis/affalé sur le canapé ET le chat noir posté près du Coca sur le buffet !
        const orbit = Math.sin(elapsed * 0.45)
        desiredCamPos.set(
          -0.95 + orbit * 0.45,
          1.34 + Math.cos(elapsed * 0.35) * 0.06,
          0.58 + orbit * 0.18,
        )
        desiredCamLook.set(0.05, 0.94, -1.48)
        heldMentos.visible = true
      } else if (activePhase === 'transition_in') {
        // Mouvement de caméra fluide qui vient se caler derrière l'épaule du chat noir !
        phaseTimer += dt
        const t = Math.min(1, phaseTimer / 0.95)
        const ease = 1 - Math.pow(1 - t, 3)
        desiredCamPos.lerpVectors(
          new THREE.Vector3(-0.65, 1.42, 0.8),
          aimCamPos,
          ease,
        )
        desiredCamLook.lerpVectors(
          new THREE.Vector3(0.04, 0.94, -1.55),
          aimCamLook,
          ease,
        )
        heldMentos.visible = true
        if (t >= 1) {
          setPhase('aiming')
        }
      } else if (activePhase === 'aiming') {
        if (throwCooldown > 0) throwCooldown -= dt

        // Légère oscillation naturelle de la patte
        const swayX =
          (Math.sin(elapsed * 2.3) * 0.052 + Math.cos(elapsed * 3.7) * 0.02) * lv.sway
        const swayY = Math.cos(elapsed * 2.0) * 0.042 * lv.sway

        // Visée directe vers le canapé & la bouche ouverte du chat roux assis !
        const targetX = pointerNorm.x * 1.15 + swayX
        const targetY = 0.92 + pointerNorm.y * 0.42 + swayY
        const targetZ = mouthWorldPos.z + (0.28 - pointerNorm.y * 0.38)

        currentAimTarget.set(targetX, targetY, targetZ)
        const horiz = Math.hypot(
          targetX - THROWER_HOME_POS.x,
          targetZ - THROWER_HOME_POS.z,
        )
        currentFlightTime = THREE.MathUtils.clamp(0.26 + horiz * 0.1, 0.48, 0.95)

        const yaw = Math.atan2(
          currentAimTarget.x - THROWER_HOME_POS.x,
          -(currentAimTarget.z - THROWER_HOME_POS.z),
        )
        upperSpinePivot.rotation.y = THREE.MathUtils.lerp(
          upperSpinePivot.rotation.y,
          -yaw * 0.55,
          dt * 10,
        )
        throwerHeadPivot.rotation.y = THREE.MathUtils.lerp(
          throwerHeadPivot.rotation.y,
          -yaw * 0.45,
          dt * 12,
        )
        throwerHeadPivot.rotation.x = THREE.MathUtils.lerp(
          throwerHeadPivot.rotation.x,
          0.14 - pointerNorm.y * 0.14,
          dt * 10,
        )

        if (pawFlickTimer > 0) {
          pawFlickTimer -= dt
          throwArmPivot.rotation.x =
            -0.68 * Math.sin((pawFlickTimer / 0.22) * Math.PI)
          heldMentos.visible = false
        } else {
          throwArmPivot.rotation.x = THREE.MathUtils.lerp(
            throwArmPivot.rotation.x,
            pointerNorm.y * 0.22,
            dt * 10,
          )
          throwArmPivot.rotation.y = -yaw * 0.35
          heldMentos.visible = mentosLeftRef.current > 0 && throwCooldown <= 0.08
        }

        // Alignement sur la bouche grande ouverte
        const distToMouthAim = currentAimTarget.distanceTo(mouthWorldPos)
        const aligned = distToMouthAim < 0.18 && mouthOpenSmooth > 0.6
        if (aligned !== lastAlignedState) {
          lastAlignedState = aligned
          setMouthAligned(aligned)
        }

        const showGuide = mentosLeftRef.current > 0
        heldMentos.getWorldPosition(pawWorldPos)
        computeBallisticVelocity(
          pawWorldPos,
          currentAimTarget,
          currentFlightTime,
          launchVelocity,
        )

        arcDots.forEach((dot, i) => {
          dot.visible = showGuide && i / (ARC_STEPS - 1) <= lv.guide
          if (!dot.visible) return
          const t = (i / (ARC_STEPS - 1)) * currentFlightTime
          dot.position.set(
            pawWorldPos.x + launchVelocity.x * t,
            pawWorldPos.y + launchVelocity.y * t + 0.5 * GRAVITY * t * t,
            pawWorldPos.z + launchVelocity.z * t,
          )
          ;(dot.material as THREE.MeshBasicMaterial).color.setHex(
            aligned ? 0x86efac : 0xffffff,
          )
        })

        targetRing.visible = showGuide
        targetRing.position.copy(currentAimTarget)
        targetRingMat.color.setHex(aligned ? 0x4ade80 : 0xffffff)
        targetRingMat.opacity = aligned ? 0.88 : 0.45
        targetRing.scale.setScalar(
          aligned ? 1.14 + Math.sin(elapsed * 10) * 0.06 : 1,
        )

        desiredCamPos.set(
          aimCamPos.x + pointerNorm.x * 0.12,
          aimCamPos.y + pointerNorm.y * 0.06,
          aimCamPos.z,
        )
        desiredCamLook.set(
          aimCamLook.x + pointerNorm.x * 0.28,
          aimCamLook.y + pointerNorm.y * 0.14,
          aimCamLook.z,
        )

        const anyInAir = flyingMentosList.some(
          (m) => !m.settled && m.bounces === 0,
        )
        if (mentosLeftRef.current === 0 && !anyInAir && throwCooldown <= 0) {
          if (mentosInMouthRef.current >= lv.required) {
            ctrlRef.current.startPourSignal = true
            setPhase('pouring')
          } else {
            catSound.playMeow(0.8)
            setPhase('failed')
          }
        }
      } else {
        arcDots.forEach((d) => (d.visible = false))
        targetRing.visible = false
        heldMentos.visible = false
      }

      // =======================================================================
      // VOL & COLLISIONS 3D DES MENTOS
      // =======================================================================
      for (let i = flyingMentosList.length - 1; i >= 0; i--) {
        const m = flyingMentosList[i]
        if (m.settled) continue

        m.vel.y += GRAVITY * dt
        m.pos.addScaledVector(m.vel, dt)
        m.mesh.position.copy(m.pos)
        m.mesh.rotation.x += m.rotVel.x * dt
        m.mesh.rotation.y += m.rotVel.y * dt
        m.mesh.rotation.z += m.rotVel.z * dt

        // 1. Gobé directement dans la gueule grande ouverte du chat assis sur le canapé !
        if (
          m.bounces === 0 &&
          mouthOpenSmooth <= 0.6 &&
          m.pos.distanceTo(mouthWorldPos) < 0.2
        ) {
          m.bounces += 1
          m.vel.set((Math.random() - 0.5) * 1.5, 1.6, 1.2)
          bodyAnnoyedTimer = 0.35
          catSound.playBonk()
          showHint('Il a fermé la bouche !')
          continue
        }

        if (m.bounces === 0 && m.pos.distanceTo(mouthWorldPos) < 0.185) {
          scene.remove(m.mesh)
          flyingMentosList.splice(i, 1)

          mentosInMouthRef.current += 1
          const count = mentosInMouthRef.current
          setMentosInMouth(count)
          setPressureBar(Math.min(100, count * 20))
          mouthJoltTimer = 0.35

          catSound.playMouthSwallow(count)
          showHint(
            count === 1
              ? 'Pile dans sa bouche ! (1 Mentos)'
              : `${count} Mentos dans la bouche !`,
          )
          continue
        }

        // 2. Rebond comique sur le gros bidou blanc du chat assis !
        const bellyCenter = tmpVec.set(catGrp.position.x, 0.78, SOFA_Z + 0.1)
        if (m.bounces === 0 && m.pos.distanceTo(bellyCenter) < 0.27) {
          m.bounces += 1
          m.vel.z = Math.abs(m.vel.z) * 0.45 + 1.1
          m.vel.y = 1.2
          m.vel.x += (m.pos.x - bellyCenter.x) * 4
          bodyAnnoyedTimer = 0.45
          catSound.playBonk()
          if (Math.random() < 0.5) catSound.playMeow(0.88)
          continue
        }

        // 3. Rebond sur le canapé
        if (
          m.pos.z < SOFA_Z + 0.52 &&
          m.pos.z > SOFA_Z - 0.55 &&
          Math.abs(m.pos.x) < 1.5 &&
          m.pos.y < 0.61 &&
          m.vel.y < 0
        ) {
          m.pos.y = 0.61
          m.bounces += 1
          m.vel.y = -m.vel.y * 0.28
          m.vel.x *= 0.6
          m.vel.z *= 0.6
          if (m.bounces === 1) catSound.playBonk()
          if (Math.abs(m.vel.y) < 0.3) m.settled = true
          continue
        }

        // 4. Rebond sur la table basse vitrée
        if (
          Math.abs(m.pos.z - -0.15) < 0.28 &&
          Math.abs(m.pos.x) < 0.6 &&
          m.pos.y < 0.42 &&
          m.pos.y > 0.3 &&
          m.vel.y < 0
        ) {
          m.pos.y = 0.42
          m.bounces += 1
          m.vel.y = -m.vel.y * 0.55
          catSound.playHardClack(0.15)
          continue
        }

        // 5. Parquet
        if (m.pos.y <= 0.024) {
          m.pos.y = 0.024
          m.bounces += 1
          if (m.bounces <= 2 && Math.abs(m.vel.y) > 0.6) {
            catSound.playHardClack(0.1 / m.bounces)
          }
          m.vel.y = -m.vel.y * 0.4
          m.vel.x *= 0.74
          m.vel.z *= 0.74
          if (Math.abs(m.vel.y) < 0.25) m.settled = true
        }
      }

      // =======================================================================
      // PHASE POURING : LE CHAT NOIR MONTE SUR LE DOSSIER & VERSE LE COCA MARRON
      // =======================================================================
      if (activePhase === 'pouring') {
        phaseTimer += dt
        looseCap.visible = false

        desiredCamPos.set(1.08, 1.62, -0.05)
        desiredCamLook.set(-0.05, 1.12, SOFA_Z - 0.05)

        const perchPos = tmpVec.set(-0.56, 1.06, SOFA_Z - 0.28)
        throwerCatGroup.position.lerp(perchPos, Math.min(1, dt * 7))
        throwerCatGroup.rotation.y = THREE.MathUtils.lerp(
          throwerCatGroup.rotation.y,
          -1.95,
          dt * 7,
        )
        upperSpinePivot.rotation.y = 0
        throwArmPivot.rotation.x = -0.85

        const bottleTarget = new THREE.Vector3(
          mouthWorldPos.x - 0.33,
          mouthWorldPos.y + 0.56,
          mouthWorldPos.z - 0.02,
        )
        bottleGroup.position.lerp(bottleTarget, Math.min(1, dt * 6.5))
        bottleGroup.rotation.z = THREE.MathUtils.lerp(
          bottleGroup.rotation.z,
          -2.26,
          dt * 6,
        )

        if (phaseTimer > 0.35) {
          nozzleMarker.getWorldPosition(nozzleWorldPos)
          const streamLen = Math.max(0.1, nozzleWorldPos.y - mouthWorldPos.y)
          pourStreamMesh.visible = true
          pourStreamMesh.scale.set(
            1 + Math.sin(elapsed * 35) * 0.14,
            streamLen,
            1 + Math.cos(elapsed * 35) * 0.14,
          )
          pourStreamMesh.position.set(
            (nozzleWorldPos.x + mouthWorldPos.x) * 0.5,
            mouthWorldPos.y + streamLen * 0.5,
            (nozzleWorldPos.z + mouthWorldPos.z) * 0.5,
          )
          pourStreamMesh.rotation.z =
            (nozzleWorldPos.x - mouthWorldPos.x) / streamLen

          colaLiquidInside.scale.y = Math.max(
            0.25,
            1 - ((phaseTimer - 0.35) / 1.7) * 0.7,
          )

          if (Math.random() < 0.8) {
            spawnLiquid(
              mouthWorldPos,
              new THREE.Vector3(
                (Math.random() - 0.5) * 0.85,
                0.55 + Math.random() * 0.75,
                (Math.random() - 0.5) * 0.85,
              ),
              Math.random() < 0.45,
              0.55 + Math.random() * 0.45,
              0.55,
            )
          }

          glugTimer += dt
          if (glugTimer > 0.15) {
            glugTimer = 0
            catSound.playPourGlug()
          }

          setPressureBar(
            Math.min(
              100,
              Math.round(
                mentosInMouthRef.current * 15 + ((phaseTimer - 0.35) / 1.65) * 55,
              ),
            ),
          )
        }

        if (phaseTimer >= 2.0) {
          pourStreamMesh.visible = false
          phaseTimer = 0
          catSound.playRumbleBuildUp()
          setPhase('rumbling')
        }
      }

      // =======================================================================
      // PHASE RUMBLING : GONFLEMENT DES JOUES AVANT L'EXPLOSION !
      // =======================================================================
      if (activePhase === 'rumbling') {
        phaseTimer += dt
        const p = Math.min(1, phaseTimer / 0.85)

        bottleGroup.position.lerp(
          new THREE.Vector3(-0.98, 1.25, SOFA_Z - 0.3),
          dt * 5,
        )
        bottleGroup.rotation.z = THREE.MathUtils.lerp(
          bottleGroup.rotation.z,
          -0.35,
          dt * 5,
        )

        const inflate = 1 + p * 0.8 + Math.sin(elapsed * 48) * 0.08
        sofaCheeks.forEach((c) => c.scale.setScalar(inflate))
        bellyPatchMesh.scale.set(
          0.95 + p * 0.25,
          1.25 + p * 0.1,
          0.58 + p * 0.28,
        )

        if (Math.random() < 0.8) {
          spawnLiquid(
            mouthWorldPos,
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.65,
              0.5 + Math.random() * 0.5,
              (Math.random() - 0.5) * 0.65,
            ),
            Math.random() < 0.5,
            0.65 + Math.random() * 0.5,
            0.5,
          )
        }

        desiredCamPos.set(
          1.05 + (Math.random() - 0.5) * 0.03 * p,
          1.58 + (Math.random() - 0.5) * 0.03 * p,
          0.35,
        )
        desiredCamLook.set(0.0, 1.15, SOFA_Z)

        if (phaseTimer >= 0.85) {
          phaseTimer = 0
          const power = Math.max(1, mentosInMouthRef.current)
          catSound.playGeyserEruption(3.2 + power * 0.35)
          geyserGroup.visible = true
          setPhase('erupting')
        }
      }

      // =======================================================================
      // PHASE ERUPTING : LE JET MARRON COCA EXPLOSE & TRANSPERCE LE TOIT !!
      // =======================================================================
      if (activePhase === 'erupting') {
        phaseTimer += dt
        const mentosCount = Math.max(1, mentosInMouthRef.current)
        const peakJetHeight = 11.5 + mentosCount * 3.8 // Jusqu'à ~34m au-dessus du toit !
        const duration = 3.4 + mentosCount * 0.32

        if (phaseTimer < duration * 0.78) {
          currentJetHeight = THREE.MathUtils.lerp(
            currentJetHeight,
            peakJetHeight,
            Math.min(1, dt * 4.5),
          )
        } else {
          const fade = 1 - (phaseTimer - duration * 0.78) / (duration * 0.22)
          currentJetHeight = Math.max(0, peakJetHeight * fade)
        }

        // EXPLOSION DU PLAFOND ET DES TUILES DU TOIT DÈS QUE LE JET ATTEINT CEILING_Y !
        const distToCeiling = CEILING_Y - mouthWorldPos.y
        if (!roofSmashed && currentJetHeight >= distToCeiling) {
          roofSmashed = true
          intactCeilingPatch.visible = false
          intactRoofPatch.visible = false
          brokenRimGroup.visible = true
          lampSwingVel = 5.2
          catSound.playRoofSmash()
          spawnRoofExplosionDebris()
        }

        geyserGroup.position.copy(mouthWorldPos)
        const pulseW =
          (0.9 + mentosCount * 0.14) * (1 + Math.sin(elapsed * 42) * 0.1)
        geyserGroup.scale.set(
          pulseW,
          Math.max(0.1, currentJetHeight),
          pulseW,
        )

        const jetTipWorld = new THREE.Vector3(
          mouthWorldPos.x,
          mouthWorldPos.y + currentJetHeight,
          mouthWorldPos.z,
        )

        // Gerbe massive de gouttes de Coca marron & mousse beige au sommet du geyser
        for (let s = 0; s < 5; s++) {
          const ang = Math.random() * Math.PI * 2
          const rad = 1.2 + Math.random() * (2.5 + mentosCount * 0.45)
          spawnLiquid(
            jetTipWorld,
            new THREE.Vector3(
              Math.cos(ang) * rad,
              1.5 + Math.random() * 3.8,
              Math.sin(ang) * rad,
            ),
            Math.random() < 0.42, // Majorité marron Coca bien visible !
            1.1 + Math.random() * 1.4,
            1.65,
          )
        }

        // Caméra dynamique : d'abord dans le salon pour voir le plafond exploser (0..0.42s),
        // puis la caméra s'élève dehors au-dessus du toit en tuiles pour suivre le geyser géant !
        if (phaseTimer < 0.42) {
          const sh = 0.06
          desiredCamPos.set(
            1.25 + (Math.random() - 0.5) * sh,
            1.95 + (Math.random() - 0.5) * sh,
            2.15,
          )
          desiredCamLook.set(HOLE_X, CEILING_Y - 0.2, HOLE_Z)
        } else {
          const skyCamY = Math.max(
            7.2,
            Math.min(mouthWorldPos.y + currentJetHeight * 0.72, 22),
          )
          desiredCamPos.set(2.8, skyCamY, 8.8 + mentosCount * 0.65)
          desiredCamLook.set(
            HOLE_X,
            Math.max(CEILING_Y + 1.5, mouthWorldPos.y + currentJetHeight * 0.58),
            HOLE_Z,
          )
        }

        sofaCheeks.forEach((c) =>
          c.scale.setScalar(THREE.MathUtils.lerp(c.scale.x, 1.05, dt * 4)),
        )

        const altMeters = Number((currentJetHeight * 1.15).toFixed(1))
        setMaxAltitudeM((prev) => Math.max(prev, altMeters))
        setBestAltitudeM((prev) => Math.max(prev, altMeters))

        if (phaseTimer >= duration) {
          geyserGroup.visible = false
          const isFinalLevel = LEVELS.indexOf(levelRef.current) === LEVELS.length - 1
          if (isFinalLevel) {
            ctrlRef.current.startStoryOutroSignal = true
            setStoryBeat(0)
            setPhase('story_outro')
          } else {
            setPhase('finished')
          }
        }
      }

      if (activePhase === 'finished') {
        // Vue plongeante spectaculaire : on voit à la fois le toit percé ET le salon à travers le trou !
        desiredCamPos.set(1.65, 6.8, 5.4)
        desiredCamLook.set(HOLE_X, 2.4, HOLE_Z)
      }

      // =======================================================================
      // MISE À JOUR DES DÉBRIS DE TOIT (TUILES, PLÂTRE, POUTRES) & GOUTTES COCA
      // =======================================================================
      for (let i = debrisList.length - 1; i >= 0; i--) {
        const d = debrisList[i]
        d.life += dt
        d.vel.y += GRAVITY * dt
        d.mesh.position.addScaledVector(d.vel, dt)
        d.mesh.rotation.x += d.rotVel.x * dt
        d.mesh.rotation.y += d.rotVel.y * dt
        d.mesh.rotation.z += d.rotVel.z * dt

        // Rebond sur les pentes du toit ou chute au sol
        if (
          d.mesh.position.y < CEILING_Y + 1.1 &&
          d.mesh.position.y > CEILING_Y + 0.5 &&
          Math.abs(d.mesh.position.x - HOLE_X) > holeHalf + 0.2 &&
          d.vel.y < 0
        ) {
          d.mesh.position.y = CEILING_Y + 1.1
          d.vel.y = -d.vel.y * 0.35
          d.vel.x *= 0.7
        } else if (d.mesh.position.y <= 0.05) {
          d.mesh.position.y = 0.05
          d.vel.set(0, 0, 0)
          d.rotVel.set(0, 0, 0)
        }

        if (d.life > 6) {
          scene.remove(d.mesh)
          debrisList.splice(i, 1)
        }
      }

      for (let i = liquidParticles.length - 1; i >= 0; i--) {
        const p = liquidParticles[i]
        p.life += dt
        p.vel.y += GRAVITY * dt
        p.mesh.position.addScaledVector(p.vel, dt)

        // Flaques marron Coca sur le canapé
        if (
          p.mesh.position.z < SOFA_Z + 0.5 &&
          p.mesh.position.z > SOFA_Z - 0.5 &&
          Math.abs(p.mesh.position.x) < 1.5 &&
          p.mesh.position.y <= 0.6
        ) {
          if (Math.random() < 0.2) {
            spawnPuddle(p.mesh.position.x, 0.58, p.mesh.position.z, p.isFoam)
          }
          scene.remove(p.mesh)
          liquidParticles.splice(i, 1)
          continue
        }

        // Flaques marron Coca sur le parquet
        if (p.mesh.position.y <= 0.02) {
          if (Math.random() < 0.22) {
            spawnPuddle(p.mesh.position.x, 0.018, p.mesh.position.z, p.isFoam)
          }
          scene.remove(p.mesh)
          liquidParticles.splice(i, 1)
          continue
        }

        if (p.life >= p.maxLife) {
          scene.remove(p.mesh)
          liquidParticles.splice(i, 1)
        }
      }

      const camSmooth = activePhase === 'erupting' ? 4.5 : 6
      camera.position.lerp(desiredCamPos, Math.min(1, dt * camSmooth))
      smoothCamLook.lerp(desiredCamLook, Math.min(1, dt * (camSmooth + 1)))
      camera.lookAt(smoothCamLook)

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', onResize)
      domEl.removeEventListener('pointermove', onPointerMove)
      domEl.removeEventListener('pointerdown', onPointerDown)
      domEl.removeEventListener('pointerup', onPointerUp)
      domEl.removeEventListener('pointercancel', onPointerUp)
      parquetMap.dispose()
      walnutMap.dispose()
      sofaMap.dispose()
      rugMap.dispose()
      roofTileMap.dispose()
      darkCatFur.dispose()
      gingerCatFur.dispose()
      creamBellyFur.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [showHint])

  return (
    <div className="relative h-dvh w-screen overflow-hidden overscroll-none bg-neutral-950 select-none font-sans text-neutral-100">
      {/* Scène 3D Temps Réel */}
      <div
        ref={mountRef}
        className={`h-full w-full ${phase === 'aiming' ? 'cursor-crosshair' : 'cursor-default'}`}
      />

      {/* CINÉMATIQUE D'HISTOIRE D'OUVERTURE & DE FIN (BANDES CINÉMA + SOUS-TITRES) */}
      {(phase === 'story_intro' || phase === 'story_outro') && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
          <div className="flex items-center justify-between bg-gradient-to-b from-black/85 via-black/45 to-transparent px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-8 sm:px-10">
            <span className="rounded-full border border-amber-300/25 bg-neutral-950/70 px-3.5 py-1 text-[11px] font-semibold tracking-widest text-amber-300 uppercase backdrop-blur-md">
              {phase === 'story_intro' ? 'Prologue • Le départ du maître' : 'Épilogue • Le retour du maître'}
            </span>
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="rounded-xl border border-white/15 bg-neutral-950/65 px-3 py-1.5 text-xs font-medium text-neutral-200 backdrop-blur-md transition hover:bg-neutral-900 cursor-pointer"
              >
                {muted ? 'Son coupé' : 'Audio actif'}
              </button>
              <button
                type="button"
                onClick={phase === 'story_intro' ? finishStoryIntro : skipStoryOutro}
                className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
              >
                Passer →
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-t from-black/90 via-black/60 to-transparent px-5 pt-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:pb-8">
            <div className="mx-auto max-w-2xl rounded-2xl border border-white/15 bg-neutral-950/80 px-5 py-4 text-center backdrop-blur-md shadow-2xl">
              {phase === 'story_intro' && storyBeat === 0 && (
                <>
                  <span className="block text-[11px] font-semibold tracking-widest text-emerald-300 uppercase">
                    Le Maître
                  </span>
                  <p className="mt-1 text-sm sm:text-base font-medium text-white">
                    « Soyez sages les chats, je pars chercher une baguette… pas de bêtises pendant mon absence ! »
                  </p>
                </>
              )}
              {phase === 'story_intro' && storyBeat === 1 && (
                <>
                  <span className="block text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
                    3 secondes plus tard…
                  </span>
                  <p className="mt-1 text-sm sm:text-base font-medium text-white">
                    La porte est à peine fermée à clé : un rouleau de Mentos et une bouteille de 1,5L de Coca oubliés sur le buffet…
                  </p>
                </>
              )}
              {phase === 'story_intro' && storyBeat === 2 && (
                <>
                  <span className="block text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
                    Le plan parfait
                  </span>
                  <p className="mt-1 text-sm sm:text-base font-medium text-white">
                    Son complice s&apos;affale sur le canapé, bouche grande ouverte. Vise juste avant le retour du maître !
                  </p>
                </>
              )}

              {phase === 'story_outro' && storyBeat === 0 && (
                <>
                  <span className="block text-[11px] font-semibold tracking-widest text-emerald-300 uppercase">
                    Le Maître rentre…
                  </span>
                  <p className="mt-1 text-sm sm:text-base font-medium text-white">
                    « Coucou mes petits chats, j&apos;ai pris une baguette toute chau— … »
                  </p>
                </>
              )}
              {phase === 'story_outro' && storyBeat === 1 && (
                <>
                  <span className="block text-[11px] font-semibold tracking-widest text-red-400 uppercase">
                    Panique totale
                  </span>
                  <p className="mt-1 text-sm sm:text-base font-semibold text-white">
                    « MAIS QU&apos;EST-CE QUE VOUS AVEZ FAIT ?! Y&apos;A DU COCA PARTOUT ET Y&apos;A PLUS DE TOIT !! »
                  </p>
                </>
              )}
              {phase === 'story_outro' && storyBeat === 2 && (
                <>
                  <span className="block text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
                    Les deux coupables
                  </span>
                  <p className="mt-1 text-sm sm:text-base font-medium text-white">
                    « Miaou ? » (Promis juré, le plafond a explosé tout seul…)
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ÉCRAN DE FIN DU JEU APRÈS LE RETOUR DU MAÎTRE */}
      {phase === 'game_complete' && (
        <div className="pointer-events-none absolute inset-0 flex items-end sm:items-center justify-center bg-gradient-to-t from-black/85 via-black/40 to-black/30 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto w-full max-w-md rounded-3xl border border-white/15 bg-neutral-950/90 p-6 text-center backdrop-blur-xl shadow-2xl space-y-4">
            <span className="inline-block rounded-full border border-amber-400/30 bg-amber-500/15 px-3.5 py-1 text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
              Histoire terminée • 6/6 Niveaux
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Le maître a tout découvert !
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-neutral-300">
              Bilan des bêtises : un salon repeint au Coca, une baguette par terre, zéro toit au-dessus du canapé… et deux chatons qui font les yeux doux.
            </p>
            <div className="rounded-2xl border border-white/10 bg-white/5 py-2.5 px-4 text-xs text-neutral-300">
              Record d&apos;altitude du jet :{' '}
              <strong className="text-amber-300 font-semibold">
                {bestAltitudeM.toFixed(1)} m
              </strong>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={triggerStoryOutro}
                className="rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 cursor-pointer"
              >
                Revoir la fin
              </button>
              <button
                type="button"
                onClick={goToMenu}
                className="rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200 cursor-pointer"
              >
                Menu des niveaux
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ÉCRAN D'INTRO CINÉMATIQUE EN DIRECT SUR LA SCÈNE 3D */}
      {phase === 'intro' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between overflow-y-auto bg-gradient-to-t from-black/75 via-black/20 to-black/35 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-10">
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-white/15 bg-neutral-950/55 px-3.5 py-1 text-[11px] font-medium tracking-widest text-amber-300/90 uppercase backdrop-blur-md">
              Bêtise Féline • 3D Temps Réel
            </span>
            <button
              type="button"
              onClick={toggleMute}
              className="pointer-events-auto rounded-xl border border-white/15 bg-neutral-950/55 px-3.5 py-2 text-xs font-medium text-neutral-200 backdrop-blur-md transition hover:bg-neutral-900 cursor-pointer"
            >
              {muted ? 'Son coupé' : 'Audio actif'}
            </button>
          </div>

          <div className="max-w-lg space-y-4">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-lg">
              Mentos &amp; Cola
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-neutral-200/90 drop-shadow">
              Ton complice est affalé sur le canapé du salon, la bouche grande
              ouverte. Vise sa gueule depuis le buffet avec les Mentos, verse la
              bouteille de 1.5L de Coca, et fais sauter le toit de l&apos;appartement.
            </p>
            <div className="pointer-events-auto grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {LEVELS.map((lv, idx) => {
                const locked = idx >= unlocked
                return (
                  <button
                    key={lv.name}
                    type="button"
                    disabled={locked}
                    onClick={() => startFromIntro(idx)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      locked
                        ? 'border-white/5 bg-neutral-950/40 text-neutral-500 cursor-not-allowed'
                        : 'border-white/15 bg-neutral-950/60 text-white hover:bg-neutral-800/80 cursor-pointer'
                    }`}
                  >
                    <span className="block text-[10px] uppercase tracking-widest text-amber-300/80">
                      Niveau {idx + 1} {locked ? '• verrouillé' : ''}
                    </span>
                    <span className="block text-xs font-semibold">{lv.name}</span>
                  </button>
                )
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => startFromIntro(unlocked - 1)}
                className="pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-neutral-950 shadow-2xl transition hover:bg-neutral-200 active:scale-95 cursor-pointer"
              >
                <span>{unlocked > 1 ? `Continuer (niveau ${unlocked})` : 'Commencer'}</span>
                <span className="text-neutral-500 text-xs font-normal">
                  (Entrée)
                </span>
              </button>
              <button
                type="button"
                onClick={replayStoryIntro}
                className="pointer-events-auto rounded-2xl border border-white/20 bg-neutral-950/60 px-4 py-3 text-xs font-semibold text-neutral-200 backdrop-blur-md transition hover:bg-neutral-800 cursor-pointer"
              >
                Revoir l&apos;intro
              </button>
              {unlocked >= LEVELS.length && (
                <button
                  type="button"
                  onClick={triggerStoryOutro}
                  className="pointer-events-auto rounded-2xl border border-amber-400/30 bg-amber-950/60 px-4 py-3 text-xs font-semibold text-amber-200 backdrop-blur-md transition hover:bg-amber-900/70 cursor-pointer"
                >
                  Revoir la fin
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HUD EN JEU (masqué pendant l'intro et les cinématiques d'histoire) */}
      {phase !== 'intro' &&
        phase !== 'story_intro' &&
        phase !== 'story_outro' &&
        phase !== 'game_complete' && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col-reverse items-start gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:flex-row sm:justify-between sm:p-7">
            <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-white/10 bg-neutral-950/60 px-3 py-2 sm:gap-4 sm:px-4 sm:py-2.5 backdrop-blur-md shadow-xl">
              <div className="flex flex-col">
                <span className="text-[10px] font-medium tracking-widest text-neutral-400 uppercase">
                  Niveau {levelIdx + 1}/{LEVELS.length}
                </span>
                <span className="text-xs font-semibold text-white">{level.name}</span>
              </div>

              <div className="h-7 w-px bg-white/10" />

              <div className="flex flex-col">
                <span className="text-[10px] font-medium tracking-widest text-neutral-400 uppercase">
                  Mentos
                </span>
                <div className="mt-1 flex items-center gap-1.5">
                  {Array.from({ length: level.mentos }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 w-4 rounded-full transition-all duration-200 ${
                        idx < mentosLeft
                          ? 'bg-neutral-100 shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                          : 'bg-white/15 scale-90'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="h-7 w-px bg-white/10" />

              <div className="flex flex-col">
                <span className="text-[10px] font-medium tracking-widest text-neutral-400 uppercase">
                  Dans la bouche
                </span>
                <span
                  className={`text-base font-semibold tabular-nums ${
                    mentosInMouth >= level.required ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {mentosInMouth}
                  <span className="text-xs font-normal text-neutral-400"> / {level.required}</span>
                </span>
              </div>

              {(phase === 'erupting' || phase === 'finished') && (
                <>
                  <div className="h-7 w-px bg-white/10" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-medium tracking-widest text-neutral-400 uppercase">
                      Hauteur du jet
                    </span>
                    <span className="text-base font-semibold tabular-nums text-amber-400">
                      {maxAltitudeM.toFixed(1)} m
                    </span>
                  </div>
                </>
              )}

              {phase !== 'erupting' &&
                phase !== 'finished' &&
                mentosInMouth > 0 && (
                  <>
                    <div className="h-7 w-px bg-white/10" />
                    <div className="flex flex-col min-w-[78px]">
                      <span className="text-[10px] font-medium tracking-widest text-neutral-400 uppercase">
                        Pression
                      </span>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-600 transition-all duration-200"
                          style={{ width: `${pressureBar}%` }}
                        />
                      </div>
                    </div>
                  </>
                )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={toggleMute}
                className="rounded-xl border border-white/10 bg-neutral-950/60 px-3.5 py-2 text-xs font-medium text-neutral-300 backdrop-blur-md transition hover:bg-neutral-900 hover:text-white cursor-pointer"
              >
                {muted ? 'Son coupé' : 'Audio actif'}
              </button>
              <button
                type="button"
                onClick={goToMenu}
                className="rounded-xl border border-white/10 bg-neutral-950/60 px-3 py-2 text-xs font-medium text-neutral-300 backdrop-blur-md transition hover:bg-neutral-900 hover:text-white cursor-pointer"
              >
                Niveaux
              </button>
              <button
                type="button"
                onClick={replayGame}
                className="rounded-xl border border-white/10 bg-neutral-950/60 px-3.5 py-2 text-xs font-medium text-neutral-300 backdrop-blur-md transition hover:bg-neutral-900 hover:text-white cursor-pointer"
              >
                Recommencer
              </button>
            </div>
          </div>

          {levelBanner && (phase === 'aiming' || phase === 'transition_in') && (
            <div className="pointer-events-none absolute inset-x-0 top-1/3 flex flex-col items-center gap-1 text-center drop-shadow-xl">
              <span className="text-xs font-medium uppercase tracking-[0.3em] text-amber-300">
                Niveau {levelIdx + 1}
              </span>
              <span className="text-3xl sm:text-4xl font-bold text-white">{level.name}</span>
              <span className="px-6 text-sm text-neutral-200">
                {level.desc} • {level.required} Mentos à mettre sur {level.mentos}
              </span>
            </div>
          )}

          {statusHint && (
            <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-neutral-950/75 px-4 py-1.5 text-xs font-medium tracking-wide text-neutral-100 backdrop-blur-md shadow-lg">
              {statusHint}
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
            {phase === 'aiming' && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="rounded-full border border-white/10 bg-neutral-950/60 px-4 py-2 text-xs text-neutral-300 backdrop-blur-md">
                  {mouthAligned ? (
                    <span className="font-medium text-emerald-400">
                      Pile sur la bouche — lance !
                    </span>
                  ) : (
                    <>
                      <span className="hidden sm:inline">
                        Vise la bouche du chat assis sur le canapé •{' '}
                        <strong className="text-white font-medium">
                          Clic gauche
                        </strong>{' '}
                        pour lancer
                      </span>
                      <span className="sm:hidden">
                        <strong className="text-white font-medium">Glisse</strong> pour
                        viser • <strong className="text-white font-medium">relâche</strong>{' '}
                        pour lancer
                      </span>
                    </>
                  )}
                </div>

                {mentosInMouth >= level.required && (
                  <button
                    type="button"
                    onClick={triggerPourCola}
                    className="pointer-events-auto rounded-full border border-amber-400/35 bg-amber-800/90 px-5 py-2 text-xs font-semibold tracking-wide text-white shadow-lg backdrop-blur-md transition hover:bg-amber-700 active:scale-95 cursor-pointer"
                  >
                    Verser le Coca ({mentosInMouth} Mentos)
                  </button>
                )}
              </div>
            )}

            {phase === 'pouring' && (
              <div className="rounded-full border border-white/10 bg-neutral-950/70 px-4 py-2 text-xs text-neutral-200 backdrop-blur-md">
                Versage du Coca dans sa bouche...
              </div>
            )}

            {phase === 'rumbling' && (
              <div className="rounded-full border border-amber-400/30 bg-neutral-950/80 px-4 py-2 text-xs font-medium text-amber-300 backdrop-blur-md">
                Attention au plafond...
              </div>
            )}

            {phase === 'failed' && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 sm:gap-4 rounded-2xl border border-red-400/25 bg-neutral-950/85 px-5 py-3.5 backdrop-blur-md shadow-2xl">
                <div className="flex flex-col pr-2">
                  <span className="text-xs text-neutral-400">Plus de Mentos…</span>
                  <span className="text-sm font-semibold text-white">
                    Raté : {mentosInMouth} / {level.required} dans la bouche
                  </span>
                </div>
                <button
                  type="button"
                  onClick={replayGame}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200 active:scale-95 cursor-pointer"
                >
                  Réessayer
                </button>
              </div>
            )}

            {phase === 'finished' && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 sm:gap-4 rounded-2xl border border-white/15 bg-neutral-950/85 px-5 py-3.5 backdrop-blur-md shadow-2xl">
                <div className="flex flex-col pr-2">
                  <span className="text-xs text-neutral-400">
                    Niveau {levelIdx + 1} réussi • toit explosé ({mentosInMouth} Mentos)
                  </span>
                  <span className="text-sm font-semibold text-white">
                    Jet de Coca : {maxAltitudeM.toFixed(1)} m{' '}
                    {bestAltitudeM > 0 && (
                      <span className="ml-1.5 text-xs font-normal text-neutral-400">
                        (Record {bestAltitudeM.toFixed(1)} m)
                      </span>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={replayGame}
                  className="rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10 active:scale-95 cursor-pointer"
                >
                  Rejouer
                </button>
                {levelIdx + 1 < LEVELS.length ? (
                  <button
                    type="button"
                    onClick={() => playLevel(levelIdx + 1)}
                    className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200 active:scale-95 cursor-pointer"
                  >
                    Niveau suivant
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-amber-300">Tous les niveaux finis !</span>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
