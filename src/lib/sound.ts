let context: AudioContext | undefined
const tones = { switch: [660, 880], press: [720], confirm: [660, 880, 1320], cancel: [520, 390], toggle: [960] }

export function blip(enabled: boolean, sound: keyof typeof tones) {
  if (!enabled || !window.AudioContext) return
  const audio = context ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  tones[sound].forEach((hz, index) => {
    const start = audio.currentTime + index * .055
    const wave = audio.createOscillator()
    const volume = audio.createGain()
    wave.type = 'square'
    wave.frequency.value = hz
    volume.gain.setValueAtTime(.022, start)
    volume.gain.exponentialRampToValueAtTime(.0001, start + .065)
    wave.connect(volume).connect(audio.destination)
    wave.start(start)
    wave.stop(start + .07)
  })
}
