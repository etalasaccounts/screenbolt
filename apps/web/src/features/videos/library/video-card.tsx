import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { formatShortDate } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { TrashIcon } from '#/shared/ui/icons.tsx'
import { RenameForm } from './rename-form.tsx'
import { useVideoActions } from './use-video-actions.ts'
import type { LibraryVideo } from './use-videos.ts'
import { VideoMenu } from './video-menu.tsx'
import { VideoThumbnail } from './video-thumbnail.tsx'

interface VideoCardProps {
  video: LibraryVideo
  /** Only the owner can change a video. */
  isOwner: boolean
  /** Shows a delete button instead of the menu, for a library that must become smaller. */
  isMakingRoom?: boolean
}

export function VideoCard({ video, isOwner, isMakingRoom = false }: VideoCardProps) {
  const actions = useVideoActions(video)
  const [isRenaming, setRenaming] = useState(false)
  const [isDeleting, setDeleting] = useState(false)

  return (
    <article className="group min-w-0">
      <Link
        to="/watch/$id"
        params={{ id: video.id }}
        aria-label={`Watch ${video.title}`}
        className="pressable block rounded-3xl [--press:.99]"
      >
        <VideoThumbnail url={video.thumbnailUrl} duration={video.duration} />
      </Link>

      {isRenaming ? (
        <RenameForm title={video.title} onSave={actions.rename} onClose={() => setRenaming(false)} />
      ) : (
        <div className="flex items-start gap-1.5 pt-3.5 pl-1">
          <div className="min-w-0 flex-1">
            <h3 className="text-[17px] leading-[1.3] tracking-[-.01em] [overflow-wrap:anywhere]">
              <Link
                to="/watch/$id"
                params={{ id: video.id }}
                className="hover:text-cobalt rounded-sm transition-colors"
              >
                {video.title}
              </Link>
            </h3>
            <p className="text-ash mt-[3px] text-sm leading-[1.4]">
              {formatShortDate(video.createdAt)} · {video.views} {video.views === 1 ? 'view' : 'views'}
            </p>
            {isMakingRoom && (
              <Button
                tone="danger-fog"
                aria-label={`Delete ${video.title}`}
                onClick={() => setDeleting(true)}
                className="mt-2.5"
              >
                <TrashIcon />
                Delete
              </Button>
            )}
          </div>
          {!isMakingRoom && (
            <VideoMenu
              title={video.title}
              isOwner={isOwner}
              onCopyLink={actions.copyLink}
              onRename={() => setRenaming(true)}
              onSaveTo={actions.saveTo}
              onDelete={() => setDeleting(true)}
            />
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={isDeleting}
        onClose={() => setDeleting(false)}
        title={
          <>
            Delete <em>this video?</em>
          </>
        }
        text="The link stops working. You can’t undo this."
        keepLabel="Keep it"
        confirmLabel="Delete"
        onConfirm={actions.remove}
      />
    </article>
  )
}
