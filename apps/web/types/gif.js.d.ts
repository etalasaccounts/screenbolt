/** The part of gif.js that we use. It comes without types. */
declare module 'gif.js' {
  interface Options {
    workers: number
    workerScript: string
    width: number
    height: number
    /** 1 is the best and slowest. */
    quality: number
  }

  export default class GIF {
    constructor(options: Options)
    addFrame(image: ImageData, options: { delay: number }): void
    on(event: 'finished', listener: (blob: Blob) => void): void
    on(event: 'progress', listener: (done: number) => void): void
    render(): void
    abort(): void
  }
}
