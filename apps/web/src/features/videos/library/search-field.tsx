import { useEffect, useState } from 'react'

import { SearchIcon } from '#/shared/ui/icons.tsx'

const TYPING_PAUSE_MS = 250

/** Searches after a short pause in the typing, so that not every letter asks the server. */
export function SearchField({ value, onSearch }: { value: string; onSearch: (search: string) => void }) {
  const [text, setText] = useState(value)

  // The address can change without this field, for example with "Show all videos".
  useEffect(() => setText(value), [value])

  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onSearch(text.trim()), TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [text, value, onSearch])

  return (
    <div className="bg-fog focus-within:outline-cobalt flex h-11 items-center gap-2.5 rounded-full pr-4 pl-4 focus-within:outline-2 max-md:w-full">
      <SearchIcon className="text-ash flex-none" />
      <input
        type="search"
        aria-label="Search videos"
        placeholder="Search videos"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="w-full bg-transparent text-base outline-none placeholder:text-[#6b7378] md:w-[170px]"
      />
    </div>
  )
}
