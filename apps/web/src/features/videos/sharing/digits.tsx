/** Six digits in a box each. `aria-hidden`, so give the whole number to a screen reader next to it. */
export function Digits({ value, className }: { value: string; className: (index: number) => string }) {
  return (
    <span aria-hidden="true" className="grid grid-cols-6 gap-1.5 md:gap-2">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <span key={index} className={`flex items-center justify-center tabular-nums ${className(index)}`}>
          {value[index]}
        </span>
      ))}
    </span>
  )
}
