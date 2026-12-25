import { createContext, useContext } from 'react'

/** What is different between the extension and the web app around this editor. */
export interface EditorHost {
  /**
   * The web app takes the video over from the editor and saves it itself.
   * The extension has no page for that, so there the editor uploads and shows the link.
   */
  takeOver: ((take: { blob: Blob; seconds: number; title: string }) => void) | null
  /** Opens the plans when the person's plan only trims and mutes. Null when it can also crop, cut and add audio. */
  openPlans: (() => void) | null
}

export const extensionHost: EditorHost = { takeOver: null, openPlans: null }

const HostContext = createContext(extensionHost)
export const HostProvider = HostContext.Provider
export const useHost = () => useContext(HostContext)
