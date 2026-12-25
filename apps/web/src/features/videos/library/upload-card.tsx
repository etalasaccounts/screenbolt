import { Button } from '#/shared/ui/button.tsx'
import { WarningIcon } from '#/shared/ui/icons.tsx'
import { type Upload, useUploads } from '../upload/upload-provider.tsx'
import { VideoThumbnail } from './video-thumbnail.tsx'

/** A video on its way to the library. */
export function UploadCard({ upload }: { upload: Upload }) {
  const { retry, remove } = useUploads()
  const hasFailed = upload.state === 'failed'

  return (
    <article className="min-w-0">
      <VideoThumbnail url={upload.previewUrl}>
        <span className="absolute inset-0 bg-white/60" />
        {hasFailed ? (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="text-danger flex size-[60px] items-center justify-center rounded-full bg-white shadow-[0_0_0_5px_rgba(255,255,255,.6),0_12px_28px_-8px_rgba(4,24,42,.45)]">
              <WarningIcon width={26} height={26} />
            </span>
          </span>
        ) : (
          <span
            role="progressbar"
            aria-label={`Uploading ${upload.file.name}`}
            aria-valuenow={upload.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="absolute inset-x-5 bottom-5 h-2.5 overflow-hidden rounded-full bg-white"
          >
            <span
              className="bg-cobalt block h-full origin-left rounded-full transition-transform"
              style={{ transform: `scaleX(${upload.percent / 100})` }}
            />
          </span>
        )}
      </VideoThumbnail>

      <div className="px-1 pt-3.5">
        <h3 className="text-[17px] leading-[1.3] [overflow-wrap:anywhere]">{upload.file.name}</h3>
        <p
          role={hasFailed ? 'alert' : 'status'}
          className={`mt-[3px] text-sm leading-[1.4] ${hasFailed ? 'text-danger' : 'text-ash'}`}
        >
          {upload.state === 'uploading' && `Uploading, ${upload.percent}%`}
          {upload.state === 'finishing' && 'Getting it ready'}
          {hasFailed && `Stopped at ${upload.percent}%. ${upload.error}`}
        </p>
        <div className="mt-2.5 flex gap-1.5">
          {hasFailed && (
            <Button tone="cobalt" onClick={() => retry(upload)}>
              Try again
            </Button>
          )}
          {upload.state !== 'finishing' && (
            <Button onClick={() => remove(upload)}>{hasFailed ? 'Remove' : 'Cancel'}</Button>
          )}
        </div>
      </div>
    </article>
  )
}
