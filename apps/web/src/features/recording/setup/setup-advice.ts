import type { DeviceStatus } from './use-device.ts'

/** `picking` is while the box of the browser is open, `failed` when it could not share anything. */
export type SetupState = 'ready' | 'picking' | 'not-shared' | 'failed'

interface Setup {
  source: 'screen' | 'camera'
  camera: DeviceStatus
  microphone: DeviceStatus
}

interface Advice {
  tone: 'info' | 'error'
  text: string
}

const isBroken = (status: DeviceStatus) => status === 'blocked' || status === 'missing' || status === 'busy'

const cameraProblems = {
  blocked: 'Your browser is blocking your camera. Click the icon next to the address, then Allow.',
  missing: 'We can’t find a camera. Plug one in to show your face.',
  busy: 'Another app is using your camera. Close it, then try again.',
}

const microphoneProblems = {
  blocked:
    'Nobody will hear you. Your browser is blocking your microphone. Click the icon next to the address, then Allow.',
  missing: 'Nobody will hear you. Plug one in, or carry on without sound.',
  busy: 'Nobody will hear you. Another app is using your microphone.',
}

/** The one thing that the person must know now. What stops them from being heard comes first. */
export function adviceFor(setup: Setup & { state: SetupState; canScreen: boolean }): Advice | null {
  const { source, camera, microphone, state, canScreen } = setup
  if (state === 'picking')
    return { tone: 'info', text: 'Pick a tab, a window or your whole screen in the box of your browser.' }
  if (microphone === 'blocked' || microphone === 'missing' || microphone === 'busy') {
    return { tone: 'error', text: microphoneProblems[microphone] }
  }
  if (camera === 'blocked' || camera === 'missing' || camera === 'busy') {
    return { tone: 'error', text: cameraProblems[camera] }
  }
  if (state === 'failed') return { tone: 'error', text: 'Your browser couldn’t share that. Try another tab or window.' }
  if (state === 'not-shared') return { tone: 'info', text: 'Nothing was shared. Start again when you’re ready.' }
  if (!canScreen) {
    return {
      tone: 'info',
      text: 'Use Chrome or Edge on a computer to record your screen. Your camera works here.',
    }
  }
  if (source === 'camera' && camera === 'ask') {
    return { tone: 'info', text: 'Your browser will ask about your camera. Choose Allow.' }
  }
  if (microphone === 'ask') return { tone: 'info', text: 'Your browser will ask about your microphone. Choose Allow.' }
  return null
}

export function startLabel({ source, camera, microphone }: Setup): string {
  const isMute = isBroken(microphone)
  if (source === 'screen' && isBroken(camera)) return isMute ? 'Record without them' : 'Record without it'
  return isMute ? 'Record without sound' : 'Start recording'
}
