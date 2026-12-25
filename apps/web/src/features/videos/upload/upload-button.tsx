import { type ComponentProps, type ReactNode, useRef } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { useUploads } from './upload-provider.tsx'

/** Opens the file picker. The library shows how the upload goes. */
export function UploadButton({
  children,
  onPicked,
  ...props
}: Omit<ComponentProps<typeof Button>, 'onClick'> & { children: ReactNode; onPicked?: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { start } = useUploads()

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="video/*,.webm,.mp4,.mov,.mkv,.avi"
        aria-label="Video file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (!file) return
          start(file)
          // Without this, picking the same file again changes nothing.
          event.target.value = ''
          onPicked?.()
        }}
      />
      <Button {...props} onClick={() => inputRef.current?.click()}>
        {children}
      </Button>
    </>
  )
}
