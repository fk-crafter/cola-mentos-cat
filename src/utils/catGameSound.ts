/**
 * Moteur audio procédural réaliste en Web Audio API :
 * - Lancer feutré de patte, claquement sec de dragée sur bois/verre, bruit sourd sur coussin/fourrure
 * - Déglutition réaliste, ouverture pétillante de bouteille, glouglou liquide résonant
 * - Pression gazeuse étouffée puis jet haute pression de soda contre le plafond + gouttes qui retombent
 */
class CatSoundEngine {
  private ctx: AudioContext | null = null
  public muted = false

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * durationSec))
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  /** Petit souffle sec de patte qui propulse le Mentos */
  playThrow() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const noise = ctx.createBufferSource()
    noise.buffer = this.createNoiseBuffer(ctx, 0.1)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(600, now)
    filter.frequency.exponentialRampToValueAtTime(1900, now + 0.08)
    filter.Q.setValueAtTime(1.8, now)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.14, now + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095)

    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(now)
    noise.stop(now + 0.1)
  }

  /** Déglutition sourde réaliste quand le Mentos tombe dans la gueule ouverte */
  playMouthSwallow(comboCount: number) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    // Petit cloc creux buccal
    const pop = ctx.createOscillator()
    const popGain = ctx.createGain()
    pop.type = 'sine'
    pop.frequency.setValueAtTime(340, now)
    pop.frequency.exponentialRampToValueAtTime(145, now + 0.055)
    popGain.gain.setValueAtTime(0.2, now)
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
    pop.connect(popGain).connect(ctx.destination)
    pop.start(now)
    pop.stop(now + 0.07)

    // Déglutition grave ("gloup")
    const gulp = ctx.createOscillator()
    const gulpGain = ctx.createGain()
    gulp.type = 'triangle'
    const pitchShift = 1 + Math.min(6, comboCount) * 0.04
    gulp.frequency.setValueAtTime(125 * pitchShift, now + 0.05)
    gulp.frequency.exponentialRampToValueAtTime(210 * pitchShift, now + 0.13)
    gulpGain.gain.setValueAtTime(0.001, now + 0.05)
    gulpGain.gain.linearRampToValueAtTime(0.16, now + 0.07)
    gulpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    gulp.connect(gulpGain).connect(ctx.destination)
    gulp.start(now + 0.05)
    gulp.stop(now + 0.17)
  }

  /** Impact sourd sur le tissu du canapé ou la fourrure du chat */
  playBonk() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(135, now)
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.09)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.11)
  }

  /** Petit "clac" réaliste d'un bonbon dur sur le parquet ou la table basse */
  playHardClack(volume = 0.14) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1850 + Math.random() * 450, now)
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.028)
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.035)
  }

  /** Petit miaulement bref / roucoulement discret de chat */
  playMeow(pitch = 1) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(820 * pitch, now)
    filter.Q.setValueAtTime(4.2, now)

    osc.frequency.setValueAtTime(380 * pitch, now)
    osc.frequency.linearRampToValueAtTime(510 * pitch, now + 0.07)
    osc.frequency.exponentialRampToValueAtTime(310 * pitch, now + 0.22)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.08, now + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)

    osc.connect(filter).connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.25)
  }

  /** Glouglou liquide + pétillement réaliste quand la bouteille de Cola verse */
  playPourGlug() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    // Résonance creuse de goulot de bouteille en plastique
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    const f = 220 + Math.random() * 95
    osc.frequency.setValueAtTime(f, now)
    osc.frequency.exponentialRampToValueAtTime(f * 1.38, now + 0.065)
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)

    // Effervescence aiguë de gaz carbonique
    const fizz = ctx.createBufferSource()
    fizz.buffer = this.createNoiseBuffer(ctx, 0.09)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.setValueAtTime(3600, now)
    const fGain = ctx.createGain()
    fGain.gain.setValueAtTime(0.035, now)
    fGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085)
    fizz.connect(hp).connect(fGain).connect(ctx.destination)
    fizz.start(now)
    fizz.stop(now + 0.09)
  }

  /** Montée de pression gazeuse étouffée juste avant que le jet parte */
  playRumbleBuildUp() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const noise = ctx.createBufferSource()
    noise.buffer = this.createNoiseBuffer(ctx, 0.9)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(320, now)
    filter.frequency.exponentialRampToValueAtTime(1850, now + 0.85)
    filter.Q.setValueAtTime(2.2, now)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.015, now)
    gain.gain.linearRampToValueAtTime(0.18, now + 0.82)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9)

    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(now)
    noise.stop(now + 0.92)
  }

  /** Jet violent de soda sous pression + impact humide contre le plafond du salon */
  playGeyserEruption(durationSec = 3.0) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    // 1. Jet liquide pressurisé continu ("PSHHHHHHHH")
    const noise = ctx.createBufferSource()
    noise.buffer = this.createNoiseBuffer(ctx, durationSec)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1650, now)
    filter.frequency.exponentialRampToValueAtTime(780, now + durationSec)
    filter.Q.setValueAtTime(0.75, now)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.01, now)
    gain.gain.linearRampToValueAtTime(0.32, now + 0.06)
    gain.gain.setValueAtTime(0.28, now + durationSec * 0.5)
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec)

    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(now)
    noise.stop(now + durationSec + 0.05)

    // 2. Impact sourd contre le plafond à t + 0.16s
    const splat = ctx.createOscillator()
    const sGain = ctx.createGain()
    splat.type = 'sine'
    splat.frequency.setValueAtTime(140, now + 0.15)
    splat.frequency.exponentialRampToValueAtTime(46, now + 0.38)
    sGain.gain.setValueAtTime(0.001, now + 0.15)
    sGain.gain.linearRampToValueAtTime(0.28, now + 0.17)
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4)
    splat.connect(sGain).connect(ctx.destination)
    splat.start(now + 0.15)
    splat.stop(now + 0.42)
  }

  /** Fracas réaliste de plâtre, poutres bois et tuiles quand le jet transperce le toit ! */
  playRoofSmash() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    // Impact grave d'explosion du plafond
    const thud = ctx.createOscillator()
    const tGain = ctx.createGain()
    thud.type = 'triangle'
    thud.frequency.setValueAtTime(115, now)
    thud.frequency.exponentialRampToValueAtTime(28, now + 0.45)
    tGain.gain.setValueAtTime(0.42, now)
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48)
    thud.connect(tGain).connect(ctx.destination)
    thud.start(now)
    thud.stop(now + 0.5)

    // Craquement de bois / plâtre + débris de tuiles
    const crunch = ctx.createBufferSource()
    crunch.buffer = this.createNoiseBuffer(ctx, 0.55)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(920, now)
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.5)
    bp.Q.setValueAtTime(1.1, now)
    const cGain = ctx.createGain()
    cGain.gain.setValueAtTime(0.36, now)
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52)
    crunch.connect(bp).connect(cGain).connect(ctx.destination)
    crunch.start(now)
    crunch.stop(now + 0.55)

    // Petits tintements de tuiles cassées
    for (let i = 0; i < 4; i++) {
      const t = now + 0.06 + i * 0.075
      const clink = ctx.createOscillator()
      const kGain = ctx.createGain()
      clink.type = 'triangle'
      clink.frequency.setValueAtTime(1100 + Math.random() * 750, t)
      clink.frequency.exponentialRampToValueAtTime(480, t + 0.05)
      kGain.gain.setValueAtTime(0.11, t)
      kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055)
      clink.connect(kGain).connect(ctx.destination)
      clink.start(t)
      clink.stop(t + 0.06)
    }
  }

  /** Claquement de porte d'entrée + double tour de clé quand le maître part */
  playDoorShutLock() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    // Porte qui claque sourdement
    const door = ctx.createOscillator()
    const dGain = ctx.createGain()
    door.type = 'sine'
    door.frequency.setValueAtTime(115, now)
    door.frequency.exponentialRampToValueAtTime(38, now + 0.16)
    dGain.gain.setValueAtTime(0.32, now)
    dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    door.connect(dGain).connect(ctx.destination)
    door.start(now)
    door.stop(now + 0.2)

    // Double clic métallique de serrure
    ;[0.28, 0.46].forEach((offset) => {
      const lock = ctx.createOscillator()
      const lGain = ctx.createGain()
      lock.type = 'triangle'
      lock.frequency.setValueAtTime(1650, now + offset)
      lock.frequency.exponentialRampToValueAtTime(920, now + offset + 0.04)
      lGain.gain.setValueAtTime(0.14, now + offset)
      lGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045)
      lock.connect(lGain).connect(ctx.destination)
      lock.start(now + offset)
      lock.stop(now + offset + 0.05)
    })
  }

  /** Clés qui tintent + poignée qui ouvre la porte au retour du maître */
  playDoorUnlockOpen() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    // Cliquetis de trousseau de clés
    ;[0, 0.07, 0.15].forEach((off, idx) => {
      const key = ctx.createOscillator()
      const kGain = ctx.createGain()
      key.type = 'sine'
      key.frequency.setValueAtTime(2400 + idx * 380, now + off)
      kGain.gain.setValueAtTime(0.08, now + off)
      kGain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.045)
      key.connect(kGain).connect(ctx.destination)
      key.start(now + off)
      key.stop(now + off + 0.05)
    })

    // Déclic de poignée + ouverture
    const latch = ctx.createOscillator()
    const lGain = ctx.createGain()
    latch.type = 'triangle'
    latch.frequency.setValueAtTime(780, now + 0.28)
    latch.frequency.exponentialRampToValueAtTime(320, now + 0.34)
    lGain.gain.setValueAtTime(0.16, now + 0.28)
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35)
    latch.connect(lGain).connect(ctx.destination)
    latch.start(now + 0.28)
    latch.stop(now + 0.36)
  }

  /** Sac de courses qui tombe par terre sous le choc ! */
  playBagDrop() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const thump = ctx.createOscillator()
    const tGain = ctx.createGain()
    thump.type = 'sine'
    thump.frequency.setValueAtTime(145, now)
    thump.frequency.exponentialRampToValueAtTime(44, now + 0.16)
    tGain.gain.setValueAtTime(0.28, now)
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    thump.connect(tGain).connect(ctx.destination)
    thump.start(now)
    thump.stop(now + 0.19)

    // Froissement du sac papier kraft
    const rustle = ctx.createBufferSource()
    rustle.buffer = this.createNoiseBuffer(ctx, 0.18)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1800, now)
    const rGain = ctx.createGain()
    rGain.gain.setValueAtTime(0.14, now)
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17)
    rustle.connect(bp).connect(rGain).connect(ctx.destination)
    rustle.start(now)
    rustle.stop(now + 0.18)
  }
}

export const catSound = new CatSoundEngine()
