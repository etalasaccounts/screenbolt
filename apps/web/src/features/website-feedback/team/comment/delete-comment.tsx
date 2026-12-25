import { useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { TrashIcon } from '#/shared/ui/icons.tsx'
import { Notice } from '#/shared/ui/notice.tsx'

interface DeleteCommentProps {
  /** A client can be blocked. Someone from the team can’t. */
  isFromVisitor: boolean
  onDelete: (options: { isVisitorBlocked: boolean }) => Promise<void>
}

export function DeleteComment({ isFromVisitor, onDelete }: DeleteCommentProps) {
  const [isAsking, setAsking] = useState(false)
  const [isBusy, setBusy] = useState(false)

  async function remove(isVisitorBlocked: boolean) {
    setBusy(true)
    await onDelete({ isVisitorBlocked })
    setBusy(false)
  }

  if (!isAsking) {
    return (
      <Button tone="danger-plain" className="-ml-2" onClick={() => setAsking(true)}>
        <TrashIcon />
        Delete comment
      </Button>
    )
  }
  return (
    <Notice>
      <p>{isFromVisitor ? 'Delete it and block this visitor?' : 'Delete this comment?'} You can’t undo this.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {isFromVisitor && (
          <Button tone="danger-white" disabled={isBusy} onClick={() => void remove(true)}>
            Delete and block
          </Button>
        )}
        <Button tone="danger-white" disabled={isBusy} onClick={() => void remove(false)}>
          {isFromVisitor ? 'Just delete' : 'Delete'}
        </Button>
        <Button tone="white" disabled={isBusy} onClick={() => setAsking(false)}>
          Keep it
        </Button>
      </div>
    </Notice>
  )
}
