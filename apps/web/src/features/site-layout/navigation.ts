import { CameraIcon, PeopleIcon, PeopleSolidIcon, RecordIcon } from '#/shared/ui/icons'

/** The main pages of the app, in the order in which every menu shows them. */
export const navigation = [
  { label: 'Videos', to: '/d', icon: CameraIcon, activeIcon: RecordIcon },
  { label: 'Workspace', to: '/d/workspace', icon: PeopleIcon, activeIcon: PeopleSolidIcon },
] as const
