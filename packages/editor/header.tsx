import { useEffect, useState } from 'react'

import { Button } from './button'
import { useHost } from './host'
import { useEditorState } from './state/editor-state'
import { sendMessage } from './utils/extension-api'

interface HeaderProps {
  hasEdits: boolean
  onUndoAll: () => void
  onSave: () => void
  isSaveDisabled: boolean
}

export function Header({ hasEdits, onUndoAll, onSave, isSaveDisabled }: HeaderProps) {
  const isExtension = useHost().takeOver === null

  return (
    <header className="ed-header">
      <img src="/assets/editor/logo.svg" alt="Screenbolt" className="ed-logo" />
      {isExtension && <Title />}
      <Button tone="plain" disabled={!hasEdits} onClick={onUndoAll}>
        Revert to original
      </Button>
      <Button tone="white" onClick={() => void sendMessage({ type: 'open-home' })}>
        {isExtension ? 'Your library' : 'Cancel'}
      </Button>
      <Button tone="cobalt" disabled={isSaveDisabled} onClick={onSave}>
        {isExtension ? 'Save to Screenbolt' : 'Save changes'}
      </Button>
    </header>
  )
}

/** The web app asks for the name while it saves. The extension saves from here, so it asks here. */
function Title() {
  const [{ title }, setState] = useEditorState()
  const [draft, setDraft] = useState(title ?? '')
  useEffect(() => setDraft(title ?? ''), [title])

  return (
    <input
      aria-label="Name of the recording"
      className="ed-title"
      value={draft}
      maxLength={200}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => (draft.trim() ? setState({ title: draft.trim() }) : setDraft(title ?? ''))}
      onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
    />
  )
}
