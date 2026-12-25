/** `className` can set the size and the colors. The words next to it say what is loading. */
export function Spinner({ className = 'size-5 border-2 border-[#d5dde2] border-t-cobalt' }: { className?: string }) {
  return <span aria-hidden="true" className={`block flex-none animate-spin rounded-full ${className}`} />
}
