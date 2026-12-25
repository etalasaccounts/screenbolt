import type { ComponentProps } from 'react'

const tones = {
  cobalt: 'bg-cobalt text-white hover:bg-[#1238b4]',
  ink: 'bg-ink text-white hover:bg-[#2a2e30]',
  fog: 'bg-fog text-ink hover:bg-mist',
  white: 'bg-white text-ink hover:bg-mist',
  plain: 'bg-transparent text-ink hover:bg-fog',
  danger: 'bg-danger-strong text-white hover:bg-danger',
  'danger-fog': 'bg-fog text-danger hover:bg-blush',
  'danger-white': 'bg-white text-danger hover:bg-blush',
  'danger-plain': 'bg-transparent text-danger hover:bg-blush',
}

const sizes = {
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-[52px] px-7 text-base',
  xl: 'h-14 px-7 text-[17px]',
  icon: 'size-11 flex-none',
}

interface ButtonStyle {
  tone?: keyof typeof tones
  size?: keyof typeof sizes
  className?: string | undefined
}

/** The look of a button, for a link. Use `Button` for a button. */
export function buttonStyle({ tone = 'fog', size = 'md', className = '' }: ButtonStyle = {}): string {
  return `inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-full leading-none whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt disabled:cursor-default disabled:bg-fog disabled:text-[#6b7378] ${tones[tone]} ${sizes[size]} ${className}`
}

export function Button({ tone, size, className, ...props }: ButtonStyle & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={buttonStyle({ ...(tone && { tone }), ...(size && { size }), className })}
      {...props}
    />
  )
}
