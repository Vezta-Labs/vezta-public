let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext()
  }
  return audioCtx
}

/** Volume from 0–100, mapped to gain 0–1 */
function volumeToGain(volume: number): number {
  return Math.max(0, Math.min(1, volume / 100))
}

function playTone(
  frequency: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
  rampDown = true
) {
  const ctx = getAudioContext()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(frequency, ctx.currentTime)
  gain.gain.setValueAtTime(volumeToGain(volume) * 0.4, ctx.currentTime)

  if (rampDown) {
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  }

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + duration)
}

function playNudge(volume: number) {
  const ctx = getAudioContext()
  // Two quick low tones
  const t = ctx.currentTime
  for (let i = 0; i < 2; i++) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(440, t + i * 0.12)
    gain.gain.setValueAtTime(volumeToGain(volume) * 0.35, t + i * 0.12)
    gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.1)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t + i * 0.12)
    osc.stop(t + i * 0.12 + 0.1)
  }
}

function playChime(volume: number) {
  const ctx = getAudioContext()
  const t = ctx.currentTime
  // Rising two-note chime
  const notes = [523.25, 659.25] // C5, E5
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(freq, t + i * 0.15)
    gain.gain.setValueAtTime(volumeToGain(volume) * 0.3, t + i * 0.15)
    gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.15 + 0.25)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t + i * 0.15)
    osc.stop(t + i * 0.15 + 0.3)
  })
}

function playDing(volume: number) {
  // Single bright ding
  playTone(880, 0.4, volume, "sine")
}

function playBell(volume: number) {
  const ctx = getAudioContext()
  const t = ctx.currentTime
  // Bell: fundamental + overtone
  const freqs = [600, 1500]
  const gains = [0.35, 0.15]
  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(volumeToGain(volume) * gains[i], t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.55)
  })
}

function playPop(volume: number) {
  const ctx = getAudioContext()
  const t = ctx.currentTime
  // Quick descending pop
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = "sine"
  osc.frequency.setValueAtTime(900, t)
  osc.frequency.exponentialRampToValueAtTime(300, t + 0.08)
  gain.gain.setValueAtTime(volumeToGain(volume) * 0.4, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(t)
  osc.stop(t + 0.15)
}

const SOUND_PLAYERS: Record<string, (volume: number) => void> = {
  nudge: playNudge,
  chime: playChime,
  ding: playDing,
  bell: playBell,
  pop: playPop,
}

export function playNotificationSound(soundName: string, volume: number) {
  if (soundName === "none" || !soundName) return
  const player = SOUND_PLAYERS[soundName]
  if (player) {
    player(volume)
  }
}
