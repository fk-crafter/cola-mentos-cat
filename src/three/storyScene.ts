import * as THREE from 'three'

/**
 * Décor narratif 3D pour l'histoire d'intro et de fin :
 * - Vraie ouverture de porte donnant sur un DÉCOR EXTÉRIEUR 3D (perron, jardin, arbres, rue, lampadaire et maisons d'en face)
 * - Zéro plan blanc / zéro z-fighting !
 * - Le Maître stylisé 3D + sac de courses en papier kraft avec baguette
 */
export function buildStoryProps() {
  // Groupe centré sur l'encadrement de la porte (x = 4.45, z = -0.35), tourné vers l'intérieur (-X)
  // Repère local de `root` :
  //   local +X = world +Z (vers l'avant du salon)
  //   local +Y = world +Y (haut)
  //   local +Z = world -X (vers l'intérieur du salon)
  //   local -Z = world +X (vers DEHORS !)
  const root = new THREE.Group()
  root.position.set(4.45, 0, -0.35)
  root.rotation.y = -Math.PI / 2

  // ===========================================================================
  // 1. DÉCOR EXTÉRIEUR 3D ("DEHORS" : PERRON, JARDIN, ARBRES, RUE & MAISONS)
  // ===========================================================================
  const outdoorGroup = new THREE.Group()
  root.add(outdoorGroup)

  // Pelouse verte extérieure (local z de -0.9 à -12 -> world x de 5.35 à 16.45, hors du parquet !)
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x5d8c49,
    roughness: 0.92,
  })
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(16, 0.06, 11.5), grassMat)
  lawn.position.set(0, -0.02, -6.65)
  lawn.receiveShadow = true
  outdoorGroup.add(lawn)

  // Dalle du perron en pierre chaude (surélevée à y = 0.028 pour ne jamais z-fighter avec le sol)
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xbcae9b,
    roughness: 0.85,
  })
  const porchSlab = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.056, 1.35),
    stoneMat,
  )
  porchSlab.position.set(0, 0.028, -0.68)
  porchSlab.receiveShadow = true
  outdoorGroup.add(porchSlab)

  // Allée en dalles de pierre à travers le jardin jusqu'au trottoir
  for (let s = 0; s < 4; s++) {
    const stepStone = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.04, 0.44),
      stoneMat,
    )
    stepStone.position.set(0, 0.025, -1.65 - s * 0.62)
    stepStone.receiveShadow = true
    outdoorGroup.add(stepStone)
  }

  // Petite balustrade en bois blanc sur les côtés du perron
  const whiteWoodMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.65,
  })
  ;[-1, 1].forEach((side) => {
    const railTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.06, 1.25),
      whiteWoodMat,
    )
    railTop.position.set(side * 1.15, 0.82, -0.68)
    railTop.castShadow = true
    outdoorGroup.add(railTop)

    for (let p = 0; p < 4; p++) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.82, 0.05),
        whiteWoodMat,
      )
      post.position.set(side * 1.15, 0.41, -0.18 - p * 0.34)
      post.castShadow = true
      outdoorGroup.add(post)
    }
  })

  // Deux jolis pots en terre cuite avec buissons fleuris de chaque côté de la porte dehors
  const terracottaPotMat = new THREE.MeshStandardMaterial({
    color: 0xb86240,
    roughness: 0.82,
  })
  const bushMat = new THREE.MeshStandardMaterial({
    color: 0x3f6e36,
    roughness: 0.78,
  })
  const lavenderMat = new THREE.MeshStandardMaterial({
    color: 0x8b6bb5,
    roughness: 0.75,
  })
  ;[-0.82, 0.82].forEach((px) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.13, 0.32, 16),
      terracottaPotMat,
    )
    pot.position.set(px, 0.21, -0.45)
    pot.castShadow = true
    outdoorGroup.add(pot)

    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 14),
      bushMat,
    )
    bush.position.set(px, 0.46, -0.45)
    bush.castShadow = true
    outdoorGroup.add(bush)

    for (let f = 0; f < 4; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        lavenderMat,
      )
      const a = (f / 4) * Math.PI * 2 + 0.4
      fl.position.set(
        px + Math.cos(a) * 0.13,
        0.62 + (f % 2) * 0.04,
        -0.45 + Math.sin(a) * 0.13,
      )
      outdoorGroup.add(fl)
    }
  })

  // Trottoir + rue résidentielle calme
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xa69f95,
    roughness: 0.88,
  })
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.08, 1.15),
    sidewalkMat,
  )
  sidewalk.position.set(0, 0.02, -4.45)
  sidewalk.receiveShadow = true
  outdoorGroup.add(sidewalk)

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x454952,
    roughness: 0.86,
  })
  const road = new THREE.Mesh(new THREE.BoxGeometry(16, 0.05, 2.8), roadMat)
  road.position.set(0, -0.01, -6.4)
  road.receiveShadow = true
  outdoorGroup.add(road)

  // Marquage routier pointillé doux (pas blanc aveuglant)
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xd6d2c8,
    roughness: 0.8,
  })
  for (let d = -3; d <= 3; d++) {
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.055, 0.1),
      stripeMat,
    )
    dash.position.set(d * 2.1, -0.005, -6.4)
    outdoorGroup.add(dash)
  }

  // Trottoir d'en face
  const farSidewalk = sidewalk.clone()
  farSidewalk.position.set(0, 0.02, -8.35)
  outdoorGroup.add(farSidewalk)

  // Arbres feuillus dans le jardin et la rue
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e28,
    roughness: 0.9,
  })
  const foliageMat1 = new THREE.MeshStandardMaterial({
    color: 0x47783c,
    roughness: 0.82,
  })
  const foliageMat2 = new THREE.MeshStandardMaterial({
    color: 0x5a8f49,
    roughness: 0.8,
  })
  ;[
    [-1.85, -2.85, 1.05],
    [1.95, -3.35, 0.92],
    [-0.95, -8.1, 1.15],
  ].forEach(([tx, tz, sc], idx) => {
    const tree = new THREE.Group()
    tree.position.set(tx, 0, tz)
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11 * sc, 0.16 * sc, 1.65 * sc, 12),
      trunkMat,
    )
    trunk.position.y = 0.82 * sc
    trunk.castShadow = true
    tree.add(trunk)

    const crownMain = new THREE.Mesh(
      new THREE.SphereGeometry(0.82 * sc, 18, 14),
      idx % 2 === 0 ? foliageMat1 : foliageMat2,
    )
    crownMain.position.y = 2.05 * sc
    crownMain.castShadow = true
    tree.add(crownMain)

    const crownSide = new THREE.Mesh(
      new THREE.SphereGeometry(0.58 * sc, 16, 12),
      foliageMat2,
    )
    crownSide.position.set(0.42 * sc, 1.82 * sc, 0.22 * sc)
    crownSide.castShadow = true
    tree.add(crownSide)

    outdoorGroup.add(tree)
  })

  // Lampadaire de quartier au bord du trottoir
  const lampPostMat = new THREE.MeshStandardMaterial({
    color: 0x262a30,
    roughness: 0.45,
    metalness: 0.5,
  })
  const streetLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.06, 3.1, 10),
    lampPostMat,
  )
  streetLamp.position.set(1.15, 1.55, -4.15)
  streetLamp.castShadow = true
  outdoorGroup.add(streetLamp)

  const streetGlobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf5e6c8,
      emissive: 0xd9a85b,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    }),
  )
  streetGlobe.position.set(1.15, 3.16, -4.15)
  outdoorGroup.add(streetGlobe)

  // Maisons chaleureuses de l'autre côté de la rue (ferment joliment l'horizon !)
  const houseConfigs = [
    { x: -3.1, w: 2.9, h: 4.2, color: 0xd4b28c, roof: 0x8f432b },
    { x: 0.0, w: 3.2, h: 4.6, color: 0xc98a70, roof: 0x454c56 },
    { x: 3.2, w: 2.9, h: 4.0, color: 0xc8cfc0, roof: 0x8f432b },
  ]
  const winGlassMat = new THREE.MeshStandardMaterial({
    color: 0x4c667d,
    roughness: 0.25,
    metalness: 0.2,
  })
  houseConfigs.forEach((hc) => {
    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(hc.w, hc.h, 2.2),
      new THREE.MeshStandardMaterial({ color: hc.color, roughness: 0.88 }),
    )
    facade.position.set(hc.x, hc.h / 2, -10.1)
    facade.receiveShadow = true
    outdoorGroup.add(facade)

    const hRoof = new THREE.Mesh(
      new THREE.ConeGeometry(hc.w * 0.78, 1.35, 4),
      new THREE.MeshStandardMaterial({ color: hc.roof, roughness: 0.8 }),
    )
    hRoof.rotation.y = Math.PI / 4
    hRoof.position.set(hc.x, hc.h + 0.66, -10.1)
    outdoorGroup.add(hRoof)

    // Fenêtres de façade avec encadrement crème
    for (let row = 0; row < 2; row++) {
      for (let col = -1; col <= 1; col += 2) {
        const wFrame = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.78, 0.06),
          whiteWoodMat,
        )
        wFrame.position.set(hc.x + col * 0.68, 1.35 + row * 1.55, -8.98)
        outdoorGroup.add(wFrame)

        const wPane = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.66, 0.08),
          winGlassMat,
        )
        wPane.position.set(hc.x + col * 0.68, 1.35 + row * 1.55, -8.97)
        outdoorGroup.add(wPane)
      }
    }
  })

  // ===========================================================================
  // 2. ENCADREMENT DE PORTE & BATTANT ARTICULÉ (ZÉRO SUPERPOSITION AVEC LE MUR)
  // ===========================================================================
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xeae4d8,
    roughness: 0.6,
  })
  const leftJamb = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 2.4, 0.28),
    frameMat,
  )
  leftJamb.position.set(-0.56, 1.2, 0)
  leftJamb.castShadow = true
  const rightJamb = leftJamb.clone()
  rightJamb.position.x = 0.56
  const topLintel = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.09, 0.28),
    frameMat,
  )
  topLintel.position.set(0, 2.38, 0)
  topLintel.castShadow = true
  root.add(leftJamb, rightJamb, topLintel)

  // Seuil en chêne sous la porte
  const threshold = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.032, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x6e4b30, roughness: 0.6 }),
  )
  threshold.position.set(0, 0.016, 0)
  root.add(threshold)

  // Paillasson côté intérieur du salon (local +Z)
  const doormat = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.018, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x8a6443, roughness: 0.95 }),
  )
  doormat.position.set(0, 0.012, 0.44)
  doormat.receiveShadow = true
  root.add(doormat)

  // Battant de porte articulé sur charnière gauche
  const doorHinge = new THREE.Group()
  doorHinge.position.set(-0.52, 0, 0.04)
  root.add(doorHinge)

  const doorWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d28,
    roughness: 0.48,
  })
  const doorPanelMat = new THREE.MeshStandardMaterial({
    color: 0x4d311f,
    roughness: 0.52,
  })
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9b15f,
    roughness: 0.25,
    metalness: 0.8,
  })

  const doorSlab = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 2.32, 0.055),
    doorWoodMat,
  )
  doorSlab.position.set(0.52, 1.17, 0)
  doorSlab.castShadow = true
  doorSlab.receiveShadow = true
  doorHinge.add(doorSlab)

  ;[0.62, 1.62].forEach((py, idx) => {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, idx === 0 ? 0.72 : 0.86, 0.072),
      doorPanelMat,
    )
    panel.position.set(0.52, py, 0)
    doorHinge.add(panel)
  })

  const handleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.16, 0.08),
    brassMat,
  )
  handleBase.position.set(0.93, 1.05, 0)
  doorHinge.add(handleBase)

  const handleLever = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.12, 12),
    brassMat,
  )
  handleLever.rotation.z = Math.PI / 2
  handleLever.position.set(0.88, 1.08, 0.055)
  doorHinge.add(handleLever)

  // ===========================================================================
  // 3. LE MAÎTRE STYLISÉ 3D + SAC DE COURSES AVEC BAGUETTE
  // ===========================================================================
  const ownerGroup = new THREE.Group()
  ownerGroup.visible = false

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf0c1a0,
    roughness: 0.65,
  })
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x3b5949,
    roughness: 0.78,
  })
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xece6da,
    roughness: 0.85,
  })
  const jeansMat = new THREE.MeshStandardMaterial({
    color: 0x2c3e54,
    roughness: 0.85,
  })
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xd4cdc0,
    roughness: 0.75,
  })
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x362316,
    roughness: 0.82,
  })

  ;[-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.075, 0.68, 10, 16),
      jeansMat,
    )
    leg.position.set(side * 0.11, 0.44, 0)
    leg.castShadow = true
    ownerGroup.add(leg)

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.09, 0.25),
      shoeMat,
    )
    shoe.position.set(side * 0.11, 0.045, 0.05)
    shoe.castShadow = true
    ownerGroup.add(shoe)
  })

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.19, 0.44, 14, 22),
    jacketMat,
  )
  torso.scale.set(1.08, 1, 0.76)
  torso.position.set(0, 1.08, 0)
  torso.castShadow = true
  ownerGroup.add(torso)

  const shirtFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.44, 0.3),
    shirtMat,
  )
  shirtFront.position.set(0, 1.08, 0.02)
  ownerGroup.add(shirtFront)

  const ownerHeadPivot = new THREE.Group()
  ownerHeadPivot.position.set(0, 1.47, 0)
  ownerGroup.add(ownerHeadPivot)

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.062, 0.12, 14),
    skinMat,
  )
  neck.position.y = -0.04
  ownerHeadPivot.add(neck)

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 24, 20),
    skinMat,
  )
  headMesh.scale.set(0.94, 1.08, 0.96)
  headMesh.position.y = 0.1
  headMesh.castShadow = true
  ownerHeadPivot.add(headMesh)

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.152, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  )
  hairCap.position.set(0, 0.12, -0.01)
  hairCap.rotation.x = -0.22
  ownerHeadPivot.add(hairCap)

  const hairFringe = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.045, 0.16, 8, 12),
    hairMat,
  )
  hairFringe.rotation.z = Math.PI / 2 - 0.12
  hairFringe.position.set(0.01, 0.21, 0.1)
  ownerHeadPivot.add(hairFringe)

  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfaf8f5,
    roughness: 0.3,
  })
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1a,
    roughness: 0.4,
  })
  const ownerEyes: THREE.Group[] = []
  ;[-1, 1].forEach((side) => {
    const eg = new THREE.Group()
    eg.position.set(side * 0.05, 0.11, 0.132)
    const ew = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 10),
      eyeWhiteMat,
    )
    ew.scale.set(1, 1.15, 0.45)
    eg.add(ew)
    const ep = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 10, 10),
      pupilMat,
    )
    ep.position.z = 0.012
    eg.add(ep)
    ownerHeadPivot.add(eg)
    ownerEyes.push(eg)
  })

  const ownerShockMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b1216, roughness: 0.7 }),
  )
  ownerShockMouth.scale.set(0.85, 1.25, 0.4)
  ownerShockMouth.position.set(0, 0.035, 0.136)
  ownerShockMouth.visible = false
  ownerHeadPivot.add(ownerShockMouth)

  const makeArm = (side: number) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.23, 1.28, 0)
    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.056, 0.36, 10, 14),
      jacketMat,
    )
    sleeve.position.y = -0.18
    sleeve.castShadow = true
    pivot.add(sleeve)
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 12, 10),
      skinMat,
    )
    hand.position.y = -0.4
    pivot.add(hand)
    ownerGroup.add(pivot)
    return pivot
  }
  const ownerLeftArm = makeArm(-1)
  const ownerRightArm = makeArm(1)

  const groceryBagGroup = new THREE.Group()
  groceryBagGroup.visible = false

  const kraftBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xc59b6d, roughness: 0.9 }),
  )
  kraftBag.position.y = 0.17
  kraftBag.castShadow = true
  groceryBagGroup.add(kraftBag)

  const baguette = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.034, 0.36, 10, 14),
    new THREE.MeshStandardMaterial({ color: 0xd99646, roughness: 0.72 }),
  )
  baguette.position.set(0.04, 0.36, 0)
  baguette.rotation.z = -0.22
  baguette.castShadow = true
  groceryBagGroup.add(baguette)

  const greens = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0x4b7f3a, roughness: 0.7 }),
  )
  greens.position.set(-0.05, 0.38, 0.02)
  greens.rotation.z = Math.PI + 0.18
  groceryBagGroup.add(greens)

  return {
    doorRoot: root,
    doorHinge,
    ownerGroup,
    ownerHeadPivot,
    ownerLeftArm,
    ownerRightArm,
    ownerEyes,
    ownerShockMouth,
    groceryBagGroup,
  }
}
