// People keep using the same setup, so the panel opens with what they recorded with last time.

const CAMERA = 'recorder-camera'
const MICROPHONE = 'recorder-microphone'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Off for the first recording: a camera should not turn on without a question. */
export const wantsCamera = () => read(CAMERA) === 'on'

/** On, unless the person chose to record without it. */
export const wantsMicrophone = () => read(MICROPHONE) !== 'off'

export function rememberDevices({ camera, microphone }: { camera: boolean; microphone: boolean }) {
  try {
    localStorage.setItem(CAMERA, camera ? 'on' : 'off')
    localStorage.setItem(MICROPHONE, microphone ? 'on' : 'off')
  } catch {
    // Storage is off. The panel then opens as it does the first time.
  }
}
