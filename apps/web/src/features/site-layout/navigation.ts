import { CameraIcon, CursorIcon, CursorSolidIcon, PeopleIcon, PeopleSolidIcon, RecordIcon } from '#/shared/ui/icons.tsx'

/**
 * The main pages of the app, in the order in which every menu shows them. `hasSubpages` keeps the link active on
 * the pages below it.
 */
export const navigation = [
  { label: 'Videos', to: '/d', icon: CameraIcon, activeIcon: RecordIcon, hasSubpages: false },
  { label: 'Feedback', to: '/d/feedback', icon: CursorIcon, activeIcon: CursorSolidIcon, hasSubpages: true },
  { label: 'Workspace', to: '/d/workspace', icon: PeopleIcon, activeIcon: PeopleSolidIcon, hasSubpages: false },
] as const
