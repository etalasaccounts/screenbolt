import { getUserInitials } from '#/shared/format.ts'

const tones = { cobalt: 'bg-cobalt text-white', sky: 'bg-sky text-ink', leaf: 'bg-[#dff3cf] text-ink' }

interface AvatarProps {
  name: string
  image?: string | null | undefined
  tone?: keyof typeof tones
  /** Sets the size of the circle and of the initials. */
  className?: string
}

/** Always next to the name, so a screen reader skips it. */
export function Avatar({ name, image, tone = 'sky', className = 'size-[46px] text-[17px]' }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex flex-none items-center justify-center overflow-hidden rounded-full leading-none ${tones[tone]} ${className}`}
    >
      {image ? <img src={image} alt="" className="size-full object-cover" /> : getUserInitials(name)}
    </span>
  )
}
