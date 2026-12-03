import * as THREE from 'three'

/**
 * Décor narratif 3D pour l'histoire d'intro et de fin :
 * - Porte d'entrée de l'appartement (avec couloir lumineux derrière, poignée laiton et charnière animée)
 * - Le Maître stylisé 3D (bras articulés, yeux expressifs, tête animée)
 * - Sac de courses en papier kraft avec baguette de pain et poireau (qui tombe au sol à la fin !)
 */
export function buildStoryProps() {
  const root = new THREE.Group()
  // Placé contre le mur de droite du salon (x = 4.34, face à -X)
  root.position.set(4.32, 0, -0.35)
  root.rotation.y = -Math.PI / 2

  // 1. Fond de couloir chaleureux visible uniquement quand la porte d'entrée s'ouvre
  const hallwayBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 2.32),
    new THREE.MeshBasicMaterial({ color: 0xf6ebd6 }),
  )
  hallwayBack.position.set(0, 1.16, -0.02)
  root.add(hallwayBack)

  const hallwayFloor = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.02, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x6b5a4c, roughness: 0.8 }),
  )
  hallwayFloor.position.set(0, 0.01, -0.2)
  root.add(hallwayFloor)

  // Encadrement de porte en bois blanc cassé
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece2,
    roughness: 0.55,
  })
  const leftJamb = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 2.38, 0.12),
    frameMat,
  )
  leftJamb.position.set(-0.58, 1.19, 0.02)
  leftJamb.castShadow = true
  const rightJamb = leftJamb.clone()
  rightJamb.position.x = 0.58
  const topLintel = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.1, 0.13),
    frameMat,
  )
  topLintel.position.set(0, 2.38, 0.02)
  topLintel.castShadow = true
  root.add(leftJamb, rightJamb, topLintel)

  // Paillasson d'entrée
  const doormat = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.018, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x8a6443, roughness: 0.95 }),
  )
  doormat.position.set(0, 0.009, 0.34)
  doormat.receiveShadow = true
  root.add(doormat)

  // 2. Battant de porte articulé sur charnière gauche (-0.53)
  const doorHinge = new THREE.Group()
  doorHinge.position.set(-0.53, 0, 0.03)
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
    new THREE.BoxGeometry(1.06, 2.32, 0.055),
    doorWoodMat,
  )
  doorSlab.position.set(0.53, 1.16, 0)
  doorSlab.castShadow = true
  doorSlab.receiveShadow = true
  doorHinge.add(doorSlab)

  // Moulures classiques de porte parisienne
  ;[0.62, 1.62].forEach((py, idx) => {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, idx === 0 ? 0.72 : 0.86, 0.07),
      doorPanelMat,
    )
    panel.position.set(0.53, py, 0)
    doorHinge.add(panel)
  })

  // Poignée en laiton + serrure
  const handleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.16, 0.08),
    brassMat,
  )
  handleBase.position.set(0.95, 1.05, 0)
  doorHinge.add(handleBase)

  const handleLever = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.12, 12),
    brassMat,
  )
  handleLever.rotation.z = Math.PI / 2
  handleLever.position.set(0.9, 1.08, 0.055)
  doorHinge.add(handleLever)

  // 3. LE MAÎTRE STYLISÉ 3D (dans le repère monde pour se déplacer facilement)
  const ownerGroup = new THREE.Group()
  ownerGroup.visible = false

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf0c1a0,
    roughness: 0.65,
  })
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x3b5949, // Veste vert sauge chic
    roughness: 0.78,
  })
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.8,
  })
  const jeansMat = new THREE.MeshStandardMaterial({
    color: 0x2c3e54,
    roughness: 0.85,
  })
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    roughness: 0.7,
  })
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x362316,
    roughness: 0.82,
  })

  // Jambes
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

  // Buste veste + t-shirt
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.19, 0.44, 14, 22),
    jacketMat,
  )
  torso.scale.set(1.08, 1, 0.76)
  torso.position.set(0, 1.08, 0)
  torso.castShadow = true
  ownerGroup.add(torso)

  const shirtFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.46, 0.29),
    shirtMat,
  )
  shirtFront.position.set(0, 1.08, 0.015)
  ownerGroup.add(shirtFront)

  // Tête expressive du maître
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

  // Cheveux stylisés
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

  // Yeux & bouche surprise du maître
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a })
  const ownerEyes: THREE.Group[] = []
  ;[-1, 1].forEach((side) => {
    const eg = new THREE.Group()
    eg.position.set(side * 0.05, 0.11, 0.128)
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), eyeWhiteMat)
    ew.scale.set(1, 1.15, 0.5)
    eg.add(ew)
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), pupilMat)
    ep.position.z = 0.01
    eg.add(ep)
    ownerHeadPivot.add(eg)
    ownerEyes.push(eg)
  })

  const ownerShockMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x3b1216 }),
  )
  ownerShockMouth.scale.set(0.85, 1.25, 0.4)
  ownerShockMouth.position.set(0, 0.035, 0.132)
  ownerShockMouth.visible = false
  ownerHeadPivot.add(ownerShockMouth)

  // Bras articulés gauche et droit (salut à l'intro, mains sur la tête à la fin !)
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

  // 4. SAC DE COURSES KRAFT + BAGUETTE FRANÇAISE (tenu puis lâché par terre !)
  const groceryBagGroup = new THREE.Group()
  groceryBagGroup.visible = false

  const kraftBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xc59b6d, roughness: 0.9 }),
  )
  kraftBag.position.y = 0.17
  kraftBag.castShadow = true
  groceryBagGroup.add(kraftBag)

  // Baguette dorée qui dépasse du sac !
  const baguette = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.034, 0.36, 10, 14),
    new THREE.MeshStandardMaterial({ color: 0xd99646, roughness: 0.72 }),
  )
  baguette.position.set(0.04, 0.36, 0)
  baguette.rotation.z = -0.22
  baguette.castShadow = true
  groceryBagGroup.add(baguette)

  // Feuilles de poireau / céleri vertes qui dépassent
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
