import type { ButtonHTMLAttributes } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'cobalt' | 'ink' | 'white' | 'fog' | 'plain' }

export function Button({ tone = 'fog', className = '', ...props }: ButtonProps) {
  return <button type="button" className={`ed-button ed-button--${tone} ${className}`} {...props} />
}
