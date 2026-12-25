import type { SVGProps } from 'react'

import { Icon } from '#/shared/ui/icons.tsx'

export function ScissorsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M16.4013 20.5L6 2M22 19C22 20.6569 20.6569 22 19 22C17.3431 22 16 20.6569 16 19C16 17.3431 17.3431 16 19 16C20.6569 16 22 17.3431 22 19Z" />
      <path d="M7.59865 20.5L18 2M2 19C2 20.6569 3.34315 22 5 22C6.65685 22 8 20.6569 8 19C8 17.3431 6.65685 16 5 16C3.34315 16 2 17.3431 2 19Z" />
    </Icon>
  )
}

export function CropIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M22 19H13C9.22876 19 7.34315 19 6.17157 17.8284C5 16.6569 5 14.7712 5 11V2" />
      <path d="M8 5H11C14.7712 5 16.6569 5 17.8284 6.17157C19 7.34315 19 9.22876 19 13V16M2 5H5M19 19V22" />
    </Icon>
  )
}

export function SoundOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon strokeLinejoin="round" {...props}>
      <path d="M15.4 8.6C15.3 6.1 15.1 4.8 14.3 4.2C14.1 4.1 13.9 4 13.7 3.9C12.6 3.6 11.4 4.4 8.8 6.1L8.6 6.2C7.7 6.8 7.3 7 6 7C4.6 7 3.9 7 3.3 7.3C2.8 7.5 2.2 8 2 8.6C1.6 9.2 1.5 10 1.5 12C1.5 14 1.6 14.8 2 15.4C2.2 16 2.8 16.5 3.3 16.7C3.9 17 4.6 17 6 17H7" />
      <path d="M9.2 18.2C11.5 19.7 12.7 20.4 13.7 20.1C15.2 19.6 15.3 17.8 15.5 12" />
      <path d="M22 2L2 22" />
    </Icon>
  )
}

export function UndoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon strokeLinejoin="round" {...props}>
      <path d="M8 4L4 8L8 12" />
      <path d="M4 8H14.5C17.5 8 20 10.5 20 13.5C20 16.5 17.5 19 14.5 19H8" />
    </Icon>
  )
}
