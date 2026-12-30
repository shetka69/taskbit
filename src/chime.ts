let audio: AudioContext | undefined

// Short notification tone, generated locally after an explicit user interaction.
export function chime() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  const wave = audio.createOscillator()
  const gain = audio.createGain()
  const now = audio.currentTime
  wave.frequency.setValueAtTime(740, now)
  wave.frequency.exponentialRampToValueAtTime(1175, now + 0.07)
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(0.055, now + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
  wave.connect(gain).connect(audio.destination)
  wave.start(now)
  wave.stop(now + 0.26)
}
