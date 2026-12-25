/** One dot for each video of the free plan. `className` sets `--dot`, the size of a dot. */
export function UsageDots({ used, total, className }: { used: number; total: number; className: string }) {
  return (
    <span role="img" aria-label={`${used} of ${total} videos used`} className={`flex flex-wrap ${className}`}>
      {Array.from({ length: total }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: The dots never change order.
          key={index}
          className={`size-(--dot) rounded-full ${index < used ? 'bg-cobalt' : 'bg-sky'}`}
        />
      ))}
    </span>
  )
}
