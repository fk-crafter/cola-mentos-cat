import * as THREE from 'three'

/**
 * Chats 3D stylisés "Little Kitty, Big City" :
 * - Vraie fourrure en "shell texturing" (16 couches instanciées, mèches effilées, AO à la racine)
 * - Grands yeux brillants (iris en dégradé, grosse pupille, cornée vernie, reflets spéculaires)
 * - Proportions chaton (grosse tête, bajoues duveteuses, grandes oreilles avec touffes)
 * - Coussinets roses bien dodus
 */

const FUR_SHELLS = 16

interface FurOpts {
  color: THREE.ColorRepresentation
  map?: THREE.Texture | null
  length: number
  density: number
  tipLighten?: number
  rootDarken?: number
}

export function createFurMaterial(opts: FurOpts) {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color,
    map: opts.map ?? null,
    roughness: 0.92,
    metalness: 0,
  })
  const tip = opts.tipLighten ?? 1.25
  const root = opts.rootDarken ?? 0.42

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFurLen = { value: opts.length }
    shader.uniforms.uDensity = { value: opts.density }
    shader.uniforms.uShells = { value: FUR_SHELLS }
    shader.uniforms.uTip = { value: tip }
    shader.uniforms.uRoot = { value: root }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uFurLen;
uniform float uShells;
varying float vFurLayer;
varying vec3 vFurPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
#ifdef USE_INSTANCING
vFurLayer = float(gl_InstanceID) / uShells;
#else
vFurLayer = 0.0;
#endif
vFurPos = position;
transformed += normalize(objectNormal) * uFurLen * vFurLayer;
transformed.y -= uFurLen * 0.3 * vFurLayer * vFurLayer;`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uDensity;
uniform float uTip;
uniform float uRoot;
varying float vFurLayer;
varying vec3 vFurPos;
float furHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  vec3 fp = vFurPos * uDensity;
  vec3 cell = floor(fp);
  float rnd = furHash(cell);
  float d = length(fract(fp) - 0.5);
  float radius = (1.0 - vFurLayer) * 0.78;
  if (vFurLayer > 0.0 && (d > radius || rnd < vFurLayer * 0.95)) discard;
  float shade = mix(uRoot, uTip, vFurLayer);
  diffuseColor.rgb *= shade * mix(0.9, 1.08, rnd);
}`,
      )
  }
  mat.customProgramCacheKey = () => 'cute-fur-shell-v1'
  return mat
}

/** Mesh à fourrure : InstancedMesh (couche 0 = peau opaque, couches 1..N = mèches) */
export function furMesh(geo: THREE.BufferGeometry, mat: THREE.Material) {
  const mesh = new THREE.InstancedMesh(geo, mat, FUR_SHELLS + 1)
  const id = new THREE.Matrix4()
  for (let i = 0; i <= FUR_SHELLS; i++) mesh.setMatrixAt(i, id)
  mesh.instanceMatrix.needsUpdate = true
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

function createTabbyTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#e98a3c')
  g.addColorStop(1, '#d6702a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)
  ctx.fillStyle = 'rgba(150, 62, 18, 0.75)'
  for (let y = 18; y < 512; y += 46) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.03 + y) * 7)
    }
    for (let x = 512; x >= 0; x -= 32) {
      ctx.lineTo(x, y + 13 + Math.sin(x * 0.025 + y * 2) * 6)
    }
    ctx.closePath()
    ctx.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  return t
}

function createIrisTexture(inner: string, outer: string) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128)
  g.addColorStop(0, inner)
  g.addColorStop(0.62, outer)
  g.addColorStop(0.9, '#1d2a0c')
  g.addColorStop(1, '#0b0f05')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  // Stries de l'iris
  ctx.strokeStyle = 'rgba(255,255,220,0.12)'
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(128 + Math.cos(a) * 46, 128 + Math.sin(a) * 46)
    ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110)
    ctx.stroke()
  }
  // Grosse pupille ronde de chaton
  ctx.fillStyle = '#050505'
  ctx.beginPath()
  ctx.ellipse(128, 128, 50, 60, 0, 0, Math.PI * 2)
  ctx.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Grand œil brillant façon chaton (regarde vers +Z local) */
function createCuteEye(
  radius: number,
  irisTex: THREE.Texture,
  lidMat: THREE.Material,
) {
  const eye = new THREE.Group()

  const socket = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 18),
    new THREE.MeshStandardMaterial({ color: 0x15140f, roughness: 0.6 }),
  )
  socket.scale.set(1, 1, 0.55)
  eye.add(socket)

  const iris = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.96, 40),
    new THREE.MeshStandardMaterial({
      map: irisTex,
      roughness: 0.35,
      emissive: 0xffffff,
      emissiveMap: irisTex,
      emissiveIntensity: 0.28,
    }),
  )
  iris.position.z = radius * 0.5
  eye.add(iris)

  const cornea = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.18,
      roughness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0,
    }),
  )
  cornea.rotation.x = Math.PI / 2
  cornea.scale.set(1, 0.42, 1)
  cornea.position.z = radius * 0.48
  eye.add(cornea)

  const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const hl1 = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.24, 20), hlMat)
  hl1.position.set(-radius * 0.32, radius * 0.36, radius * 0.92)
  const hl2 = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.11, 16), hlMat)
  hl2.position.set(radius * 0.3, -radius * 0.28, radius * 0.9)
  eye.add(hl1, hl2)

  // Paupière supérieure en fourrure (expression douce)
  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.12, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.34),
    lidMat,
  )
  lid.rotation.x = 0.55
  lid.position.z = radius * 0.05
  eye.add(lid)

  return eye
}

function createNose(color: number) {
  const s = new THREE.Shape()
  s.moveTo(-0.028, 0.012)
  s.quadraticCurveTo(0, 0.022, 0.028, 0.012)
  s.quadraticCurveTo(0.012, -0.012, 0, -0.018)
  s.quadraticCurveTo(-0.012, -0.012, -0.028, 0.012)
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 4,
  })
  geo.center()
  return new THREE.Mesh(
    geo,
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.35,
      clearcoat: 0.6,
    }),
  )
}

function addWhiskers(head: THREE.Object3D, y: number, z: number, spread: number) {
  const mat = new THREE.LineBasicMaterial({
    color: 0xf7f3ea,
    transparent: true,
    opacity: 0.85,
  })
  ;[-1, 1].forEach((side) => {
    for (let w = 0; w < 4; w++) {
      const pts: THREE.Vector3[] = []
      const ang = -0.18 + w * 0.12
      for (let k = 0; k <= 8; k++) {
        const t = k / 8
        pts.push(
          new THREE.Vector3(
            side * (spread + t * 0.2),
            y + Math.sin(ang) * t * 0.2 - t * t * 0.03,
            z - t * 0.05,
          ),
        )
      }
      head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat))
    }
  })
}

function createEar(furMat: THREE.Material, innerColor: number, scale = 1) {
  const ear = new THREE.Group()
  const outerGeo = new THREE.ConeGeometry(0.085 * scale, 0.17 * scale, 20, 1)
  outerGeo.scale(1, 1, 0.42)
  const outer = furMesh(outerGeo, furMat)
  ear.add(outer)

  const innerGeo = new THREE.ConeGeometry(0.06 * scale, 0.13 * scale, 16, 1)
  innerGeo.scale(1, 1, 0.25)
  const inner = new THREE.Mesh(
    innerGeo,
    new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.6 }),
  )
  inner.position.set(0, -0.012 * scale, 0.022 * scale)
  ear.add(inner)

  // Petites touffes de poils blancs dans l'oreille
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0xf2ece2, roughness: 0.8 })
  for (let i = 0; i < 5; i++) {
    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.004 * scale, 0.07 * scale, 4),
      tuftMat,
    )
    tuft.position.set((i - 2) * 0.01 * scale, -0.03 * scale, 0.03 * scale)
    tuft.rotation.z = (i - 2) * 0.2
    tuft.rotation.x = 0.3
    ear.add(tuft)
  }
  return ear
}

function createToeBeans(parent: THREE.Object3D, size: number, z: number, y = 0) {
  const beanMat = new THREE.MeshPhysicalMaterial({
    color: 0xe79aa0,
    roughness: 0.42,
    clearcoat: 0.35,
  })
  const main = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), beanMat)
  main.scale.set(1.25, 0.95, 0.5)
  main.position.set(0, y - size * 0.4, z)
  parent.add(main)
  for (let i = 0; i < 4; i++) {
    const a = -0.95 + i * 0.63
    const b = new THREE.Mesh(new THREE.SphereGeometry(size * 0.48, 12, 10), beanMat)
    b.scale.set(1, 1.15, 0.55)
    b.position.set(Math.sin(a) * size * 1.55, y + Math.cos(a) * size * 1.25, z)
    parent.add(b)
  }
}

// =============================================================================
// CHAT ROUX TIGRÉ & BLANC AVACHI SUR LE CANAPÉ
// =============================================================================
export function buildSofaCat() {
  const tabbyTex = createTabbyTexture()
  const gingerFur = createFurMaterial({ color: 0xffffff, map: tabbyTex, length: 0.026, density: 150 })
  const whiteFur = createFurMaterial({ color: 0xf6efe4, length: 0.024, density: 160, rootDarken: 0.6 })
  const faceFur = createFurMaterial({ color: 0xffffff, map: tabbyTex, length: 0.014, density: 210 })
  const faceWhite = createFurMaterial({ color: 0xf8f2e8, length: 0.013, density: 220, rootDarken: 0.65 })

  const group = new THREE.Group()

  const pelvis = furMesh(new THREE.SphereGeometry(0.21, 28, 22), gingerFur)
  pelvis.scale.set(1.12, 0.78, 1.02)
  pelvis.position.set(0, 0.11, 0.05)
  group.add(pelvis)

  const reclinedTorsoGroup = new THREE.Group()
  reclinedTorsoGroup.position.set(0, 0.12, 0.04)
  reclinedTorsoGroup.rotation.x = -0.44
  group.add(reclinedTorsoGroup)

  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.2, 0.05),
    new THREE.Vector2(0.225, 0.16),
    new THREE.Vector2(0.205, 0.28),
    new THREE.Vector2(0.165, 0.39),
    new THREE.Vector2(0.12, 0.46),
    new THREE.Vector2(0.0, 0.48),
  ]
  const torso = furMesh(new THREE.LatheGeometry(torsoProfile, 32), gingerFur)
  torso.scale.set(1.06, 1, 0.88)
  reclinedTorsoGroup.add(torso)

  // Gros bidou blanc duveteux
  const bellyPatchMesh = furMesh(new THREE.SphereGeometry(0.175, 28, 22), whiteFur)
  bellyPatchMesh.scale.set(0.95, 1.25, 0.58)
  bellyPatchMesh.position.set(0, 0.22, 0.115)
  reclinedTorsoGroup.add(bellyPatchMesh)

  // Plastron / jabot blanc sous le menton
  const ruff = furMesh(new THREE.SphereGeometry(0.12, 24, 18), whiteFur)
  ruff.scale.set(1.2, 0.8, 0.7)
  ruff.position.set(0, 0.42, 0.06)
  reclinedTorsoGroup.add(ruff)

  const sofaFrontArms: THREE.Group[] = []
  ;[-1, 1].forEach((side) => {
    const armGrp = new THREE.Group()
    armGrp.position.set(side * 0.175, 0.37, 0.03)
    armGrp.rotation.set(0.55, side * -0.18, side * 0.28)
    const upper = furMesh(new THREE.CapsuleGeometry(0.055, 0.18, 10, 18), gingerFur)
    upper.position.y = -0.1
    armGrp.add(upper)
    const mitt = furMesh(new THREE.SphereGeometry(0.058, 18, 14), whiteFur)
    mitt.scale.set(0.95, 0.82, 1.2)
    mitt.position.set(0, -0.21, 0.03)
    armGrp.add(mitt)
    reclinedTorsoGroup.add(armGrp)
    sofaFrontArms.push(armGrp)
  })

  // Pattes arrière tendues vers l'avant avec gros coussinets roses face caméra
  ;[-1, 1].forEach((side) => {
    const legGrp = new THREE.Group()
    legGrp.position.set(side * 0.145, 0.1, 0.11)
    legGrp.rotation.y = side * 0.34
    const thigh = furMesh(new THREE.CapsuleGeometry(0.075, 0.19, 10, 18), gingerFur)
    thigh.rotation.x = Math.PI / 2 - 0.08
    thigh.position.set(0, 0, 0.1)
    legGrp.add(thigh)
    const foot = furMesh(new THREE.SphereGeometry(0.066, 18, 14), whiteFur)
    foot.scale.set(0.95, 1.25, 0.78)
    foot.position.set(0, 0.035, 0.25)
    foot.rotation.x = -0.25
    legGrp.add(foot)
    const beans = new THREE.Group()
    beans.position.set(0, 0.03, 0.302)
    createToeBeans(beans, 0.022, 0, 0)
    legGrp.add(beans)
    group.add(legGrp)
  })

  // Queue touffue tigrée
  const sofaTailGroup = new THREE.Group()
  sofaTailGroup.position.set(0.14, 0.07, 0.12)
  group.add(sofaTailGroup)
  for (let s = 0; s < 6; s++) {
    const seg = furMesh(
      new THREE.CapsuleGeometry(0.042 - s * 0.003, 0.085, 8, 14),
      s === 5 ? whiteFur : gingerFur,
    )
    seg.rotation.z = Math.PI / 2 - 0.15
    seg.rotation.y = -0.35 + s * 0.18
    seg.position.set(0.08 + s * 0.085, 0, 0.04 + s * 0.035)
    sofaTailGroup.add(seg)
  }

  // ---------------- TÊTE (renversée en arrière, bouche grande ouverte) ----------------
  const sofaHeadGroup = new THREE.Group()
  sofaHeadGroup.position.set(0, 0.52, -0.02)
  sofaHeadGroup.rotation.x = -0.36
  reclinedTorsoGroup.add(sofaHeadGroup)

  const skull = furMesh(new THREE.SphereGeometry(0.2, 32, 26), faceFur)
  skull.scale.set(1.12, 0.96, 1.0)
  sofaHeadGroup.add(skull)

  // Bajoues blanches duveteuses (gonflent avant l'explosion)
  const sofaCheeks: THREE.InstancedMesh[] = []
  ;[-1, 1].forEach((side) => {
    const cheek = furMesh(new THREE.SphereGeometry(0.085, 20, 16), faceWhite)
    cheek.scale.set(1, 0.85, 0.85)
    cheek.position.set(side * 0.1, -0.06, 0.12)
    sofaHeadGroup.add(cheek)
    sofaCheeks.push(cheek)
  })

  // Museau blanc (coussinets à moustaches)
  ;[-1, 1].forEach((side) => {
    const pad = furMesh(new THREE.SphereGeometry(0.048, 18, 14), faceWhite)
    pad.position.set(side * 0.038, -0.03, 0.18)
    sofaHeadGroup.add(pad)
  })

  ;[-1, 1].forEach((side) => {
    const ear = createEar(faceFur, 0xe8a1a6, 1.05)
    ear.position.set(side * 0.135, 0.17, -0.01)
    ear.rotation.set(0.05, side * 0.2, side * -0.42)
    sofaHeadGroup.add(ear)
  })

  const greenIris = createIrisTexture('#d9f26b', '#5fae2a')
  const lidMat = new THREE.MeshStandardMaterial({ color: 0xd7752e, roughness: 0.9 })
  const sofaEyes: THREE.Group[] = []
  ;[-1, 1].forEach((side) => {
    const eye = createCuteEye(0.05, greenIris, lidMat)
    eye.position.set(side * 0.085, 0.04, 0.162)
    eye.rotation.y = side * 0.32
    eye.rotation.x = -0.08
    sofaHeadGroup.add(eye)
    sofaEyes.push(eye)
  })

  const nose = createNose(0xe08893)
  nose.position.set(0, 0.0, 0.212)
  sofaHeadGroup.add(nose)

  addWhiskers(sofaHeadGroup, -0.03, 0.19, 0.07)

  // Grande gueule ouverte vers le haut
  const mouthAnchor = new THREE.Group()
  mouthAnchor.position.set(0, -0.085, 0.168)
  mouthAnchor.rotation.x = Math.PI / 2 - 0.15
  sofaHeadGroup.add(mouthAnchor)

  const mouthInsideMat = new THREE.MeshStandardMaterial({ color: 0x5a1820, roughness: 0.55 })
  const opening = new THREE.Mesh(new THREE.CircleGeometry(0.08, 32), mouthInsideMat)
  opening.rotation.x = -Math.PI / 2
  opening.scale.set(1.05, 0.85, 1)
  opening.position.y = 0.022
  mouthAnchor.add(opening)

  const throat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.05, 0.1, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2a080c, roughness: 0.7, side: THREE.BackSide }),
  )
  throat.position.y = -0.03
  mouthAnchor.add(throat)

  const mouthLipRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.012, 12, 32),
    new THREE.MeshStandardMaterial({ color: 0x3d1a16, roughness: 0.6 }),
  )
  mouthLipRing.rotation.x = Math.PI / 2
  mouthLipRing.position.y = 0.022
  mouthLipRing.scale.set(1.06, 0.94, 1)
  mouthAnchor.add(mouthLipRing)

  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 18, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xe57f8c, roughness: 0.4, clearcoat: 0.5 }),
  )
  tongue.scale.set(0.95, 0.3, 1.15)
  tongue.position.set(0, 0.02, 0.025)
  mouthAnchor.add(tongue)

  const fangMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1 })
  const fangGeo = new THREE.ConeGeometry(0.011, 0.034, 10)
  ;[
    [-0.05, -0.05, 1],
    [0.05, -0.05, 1],
    [-0.045, 0.05, -1],
    [0.045, 0.05, -1],
  ].forEach(([fx, fz, dir]) => {
    const fang = new THREE.Mesh(fangGeo, fangMat)
    fang.position.set(fx, 0.03, fz)
    fang.rotation.x = (Math.PI / 2) * dir
    mouthAnchor.add(fang)
  })

  return {
    group,
    bellyPatchMesh,
    sofaFrontArms,
    sofaTailGroup,
    sofaHeadGroup,
    sofaCheeks,
    sofaEyes,
    mouthAnchor,
    mouthLipRing,
  }
}

// =============================================================================
// CHATON NOIR LANCEUR (STYLE LITTLE KITTY) — VU DE DOS SUR LE BUFFET
// =============================================================================
export function buildThrowerCat() {
  const blackFur = createFurMaterial({
    color: 0x26272d,
    length: 0.026,
    density: 150,
    rootDarken: 0.35,
    tipLighten: 1.6,
  })
  const blackFace = createFurMaterial({
    color: 0x2a2b31,
    length: 0.015,
    density: 210,
    rootDarken: 0.4,
    tipLighten: 1.55,
  })

  const group = new THREE.Group()

  // Arrière-train rond et duveteux
  const haunches = furMesh(new THREE.SphereGeometry(0.16, 28, 22), blackFur)
  haunches.scale.set(1.08, 0.92, 1.1)
  haunches.position.set(0, 0.14, 0.08)
  group.add(haunches)

  ;[-1, 1].forEach((side) => {
    const thigh = furMesh(new THREE.SphereGeometry(0.085, 20, 16), blackFur)
    thigh.scale.set(0.85, 1.05, 1.25)
    thigh.position.set(side * 0.12, 0.1, 0.05)
    group.add(thigh)
    const hindPaw = furMesh(new THREE.SphereGeometry(0.045, 16, 12), blackFur)
    hindPaw.scale.set(0.9, 0.6, 1.35)
    hindPaw.position.set(side * 0.11, 0.025, -0.06)
    group.add(hindPaw)
  })

  const upperSpinePivot = new THREE.Group()
  upperSpinePivot.position.set(0, 0.17, 0.05)
  group.add(upperSpinePivot)

  const chest = furMesh(new THREE.CapsuleGeometry(0.125, 0.2, 14, 26), blackFur)
  chest.position.set(0, 0.12, -0.12)
  chest.rotation.x = -0.75
  upperSpinePivot.add(chest)

  const supportLeg = furMesh(new THREE.CapsuleGeometry(0.042, 0.2, 10, 16), blackFur)
  supportLeg.position.set(-0.09, 0.0, -0.21)
  supportLeg.rotation.x = -0.15
  upperSpinePivot.add(supportLeg)

  // Grosse tête de chaton
  const throwerHeadPivot = new THREE.Group()
  throwerHeadPivot.position.set(0, 0.3, -0.24)
  upperSpinePivot.add(throwerHeadPivot)

  const skull = furMesh(new THREE.SphereGeometry(0.17, 32, 26), blackFace)
  skull.scale.set(1.1, 0.95, 1.0)
  throwerHeadPivot.add(skull)

  ;[-1, 1].forEach((side) => {
    const cheek = furMesh(new THREE.SphereGeometry(0.07, 18, 14), blackFace)
    cheek.position.set(side * 0.085, -0.055, -0.1)
    throwerHeadPivot.add(cheek)
  })

  ;[-1, 1].forEach((side) => {
    const ear = createEar(blackFace, 0xc98a92, 1.1)
    ear.position.set(side * 0.115, 0.15, 0.0)
    ear.rotation.set(-0.1, side * -0.15 + Math.PI, side * 0.38)
    throwerHeadPivot.add(ear)
  })

  // Grands yeux verts (visibles dans l'intro et quand il tourne la tête)
  const greenIris = createIrisTexture('#b8ff5a', '#2fa531')
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x232429, roughness: 0.9 })
  ;[-1, 1].forEach((side) => {
    const eye = createCuteEye(0.048, greenIris, lidMat)
    eye.position.set(side * 0.072, 0.02, -0.142)
    eye.rotation.y = Math.PI + side * -0.32
    throwerHeadPivot.add(eye)
  })

  const nose = createNose(0xd9909a)
  nose.position.set(0, -0.035, -0.178)
  nose.rotation.y = Math.PI
  throwerHeadPivot.add(nose)

  const whiskerHolder = new THREE.Group()
  whiskerHolder.rotation.y = Math.PI
  throwerHeadPivot.add(whiskerHolder)
  addWhiskers(whiskerHolder, -0.05, 0.16, 0.06)

  // Patte de lancer avec Mentos
  const throwArmPivot = new THREE.Group()
  throwArmPivot.position.set(0.12, 0.17, -0.18)
  upperSpinePivot.add(throwArmPivot)

  const upperArm = furMesh(new THREE.CapsuleGeometry(0.042, 0.15, 10, 16), blackFur)
  upperArm.position.set(0.03, 0.04, -0.09)
  upperArm.rotation.x = Math.PI / 2 - 0.35
  throwArmPivot.add(upperArm)

  const paw = furMesh(new THREE.SphereGeometry(0.048, 18, 14), blackFur)
  paw.scale.set(0.95, 0.82, 1.2)
  paw.position.set(0.045, 0.08, -0.18)
  throwArmPivot.add(paw)

  const mentosMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.2,
    clearcoat: 0.7,
  })
  const mentosGeo = new THREE.SphereGeometry(0.038, 20, 16)
  mentosGeo.scale(1, 0.56, 1)
  const heldMentos = new THREE.Mesh(mentosGeo, mentosMat)
  heldMentos.position.set(0.048, 0.115, -0.21)
  heldMentos.castShadow = true
  throwArmPivot.add(heldMentos)

  // Longue queue duveteuse
  const throwerTailSegments: THREE.Group[] = []
  let parent: THREE.Object3D = group
  for (let i = 0; i < 7; i++) {
    const pivot = new THREE.Group()
    pivot.position.set(0, i === 0 ? 0.13 : 0.075, i === 0 ? 0.2 : 0)
    const seg = furMesh(
      new THREE.CapsuleGeometry(0.034 - i * 0.0025, 0.06, 8, 14),
      blackFur,
    )
    seg.position.y = 0.038
    pivot.add(seg)
    parent.add(pivot)
    parent = pivot
    throwerTailSegments.push(pivot)
  }

  return {
    group,
    upperSpinePivot,
    throwerHeadPivot,
    throwArmPivot,
    heldMentos,
    mentosGeo,
    mentosMat,
    throwerTailSegments,
  }
}
