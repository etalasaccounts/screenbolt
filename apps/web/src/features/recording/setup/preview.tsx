import lake from '#/shared/ui/images/lake.jpg?w=480;960&format=avif;webp&as=picture'
import { Picture } from '#/shared/ui/picture.tsx'
import { LiveVideo } from '../live/live-video.tsx'

/** What the recording will look like. */
export function Preview({ source, camera }: { source: 'screen' | 'camera'; camera: MediaStream | null }) {
  return (
    <div className="relative min-h-[400px] flex-[1.15] overflow-hidden rounded-3xl max-md:hidden">
      <Picture source={lake} alt="" sizes="430px" className="absolute inset-0 size-full object-cover" />
      {source === 'camera' && camera && (
        <div className="absolute inset-0">
          <LiveVideo stream={camera} />
        </div>
      )}
      {source === 'screen' && (
        <div className="absolute inset-x-8 top-1/2 -translate-y-[54%] rounded-[22px] bg-white/50 p-3">
          <div aria-hidden="true" className="flex h-[22px] gap-1.5 px-1.5 pt-1">
            <span className="size-[9px] rounded-full bg-white" />
            <span className="size-[9px] rounded-full bg-white" />
            <span className="size-[9px] rounded-full bg-white" />
          </div>
          <div className="flex h-[200px] flex-col items-center justify-center gap-[9px] rounded-[14px] bg-white">
            <span className="h-3 w-[46%] rounded-full bg-[#dde3e7]" />
            <span className="h-3 w-[30%] rounded-full bg-[#dde3e7]" />
          </div>
          {camera && (
            <div className="bg-sky absolute -bottom-[30px] -left-3.5 size-[116px] overflow-hidden rounded-full shadow-[0_0_0_5px_#fff,0_18px_36px_-10px_rgb(4_24_42/.4)]">
              <LiveVideo stream={camera} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
