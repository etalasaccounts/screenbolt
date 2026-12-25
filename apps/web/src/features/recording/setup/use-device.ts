import { useCallback, useEffect, useRef, useState } from 'react'

import { stopStream } from '../capture/request-screen.ts'

type Kind = 'camera' | 'microphone'

/** `ask` is when the browser will ask for permission first. */
export type DeviceStatus = 'off' | 'ask' | 'on' | 'blocked' | 'missing' | 'busy'

export interface Device {
  status: DeviceStatus
  stream: MediaStream | null
  /** Empty until the browser tells which devices there are. */
  options: { id: string; label: string }[]
  selectedId: string | null
}

const constraints = {
  camera: (id: string | null): MediaStreamConstraints => ({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, ...(id && { deviceId: { exact: id } }) },
  }),
  microphone: (id: string | null): MediaStreamConstraints => ({ audio: id ? { deviceId: { exact: id } } : true }),
}

export function statusOfFailure(error: unknown): DeviceStatus {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'blocked'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing'
  // Another program holds it.
  return 'busy'
}

async function permissionFor(kind: Kind): Promise<PermissionState> {
  try {
    return (await navigator.permissions.query({ name: kind })).state
  } catch {
    // Firefox does not know these names.
    return 'prompt'
  }
}

const unused: Device = { status: 'off', stream: null, options: [], selectedId: null }

/** The camera or the microphone. It stops when the recorder closes. */
export function useDevice(kind: Kind) {
  const [device, setDevice] = useState(unused)
  const streamRef = useRef<MediaStream | null>(null)
  const selectedRef = useRef<string | null>(null)

  const change = useCallback((changes: Partial<Device>) => setDevice((old) => ({ ...old, ...changes })), [])

  const list = useCallback(async () => {
    const wanted = kind === 'camera' ? 'videoinput' : 'audioinput'
    const found = (await navigator.mediaDevices.enumerateDevices()).filter((other) => other.kind === wanted)
    // Without permission, a browser leaves out the ids and the names.
    const options = found.filter((other) => other.deviceId).map(({ deviceId, label }) => ({ id: deviceId, label }))
    change({ options })
    return found.length
  }, [kind, change])

  const turnOff = useCallback(() => {
    stopStream(streamRef.current)
    streamRef.current = null
    change({ status: 'off', stream: null })
  }, [change])

  /** Answers with the stream, or null when it did not work. The status then says why. */
  const turnOn = useCallback(async (): Promise<MediaStream | null> => {
    stopStream(streamRef.current)
    streamRef.current = null
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints[kind](selectedRef.current))
      streamRef.current = stream
      const [track] = stream.getTracks()
      selectedRef.current = track?.getSettings().deviceId ?? null
      change({ status: 'on', stream, selectedId: selectedRef.current })
      await list()
      return stream
    } catch (error) {
      selectedRef.current = null
      change({ status: statusOfFailure(error), stream: null })
      return null
    }
  }, [kind, change, list])

  /** Turns it on when that needs no question, and otherwise tells what will happen. */
  const prepare = useCallback(async () => {
    const [permission, count] = await Promise.all([permissionFor(kind), list()])
    if (count === 0) change({ status: 'missing' })
    else if (permission === 'granted') await turnOn()
    else change({ status: permission === 'denied' ? 'blocked' : 'ask' })
  }, [kind, change, list, turnOn])

  const select = useCallback(
    async (id: string) => {
      selectedRef.current = id
      await turnOn()
    },
    [turnOn],
  )

  /** For during a recording: the device stays on, so that turning it back on needs no wait. */
  const setSilent = useCallback((isSilent: boolean) => {
    for (const track of streamRef.current?.getTracks() ?? []) track.enabled = !isSilent
  }, [])

  // Someone may plug one in, or allow it in the settings of the browser.
  useEffect(() => {
    const update = () => void list()
    navigator.mediaDevices.addEventListener('devicechange', update)
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', update)
      stopStream(streamRef.current)
    }
  }, [list])

  return { ...device, prepare, turnOn, turnOff, select, setSilent }
}

export type DeviceControl = ReturnType<typeof useDevice>
