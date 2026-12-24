/** The Screenbolt wordmark. `className` sets the height, and the width follows. */
export function Logo({ alt, className }: { alt: string; className: string }) {
  return <img src="/logo.svg" alt={alt} width={613} height={93} className={className} />;
}
