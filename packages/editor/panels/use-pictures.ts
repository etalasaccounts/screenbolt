import { useEffect, useState } from 'react'

const COUNT = 9
const HEIGHT = 168

/** Small pictures from the whole length of the video, for the timeline. */
export function usePictures(url: string | null, duration: number): string[] {
  const [pictures, setPictures] = useState<string[]>([])

  useEffect(() => {
    setPictures([])
    if (!url || !(duration > 0)) return
    let isStopped = false
    const video = document.createElement('video')
    video.muted = true
    video.preload = 'auto'
    const canvas = document.createElement('canvas')
    const made: string[] = []

    const seekToNext = () => {
      video.currentTime = ((made.length + 0.5) / COUNT) * duration
    }
    video.onloadeddata = () => {
      canvas.height = HEIGHT
      canvas.width = Math.round((video.videoWidth / video.videoHeight) * HEIGHT)
      video.onloadeddata = null
      seekToNext()
    }
    video.onseeked = () => {
      if (isStopped) return
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
      made.push(canvas.toDataURL('image/jpeg', 0.7))
      setPictures([...made])
      if (made.length < COUNT) seekToNext()
    }
    video.src = url

    return () => {
      isStopped = true
      video.removeAttribute('src')
      video.load()
    }
  }, [url, duration])

  return pictures
}

export const PICTURE_SLOTS = Array.from({ length: COUNT }, (_, slot) => slot)
