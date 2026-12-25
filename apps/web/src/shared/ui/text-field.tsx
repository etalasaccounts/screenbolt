import { type ComponentProps, useId } from 'react'

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
  /** Says what is wrong with this field, and turns it red. */
  error?: string | null
}

export function TextField({ label, error, ...props }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-ash mb-[7px] ml-[18px] block text-[15px] leading-[1.3]">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`read-only:text-ash focus-visible:border-cobalt h-[52px] w-full rounded-[18px] border-2 px-4 text-base outline-none placeholder:text-[#6b7378] ${error ? 'bg-blush border-[#e5352b]' : 'bg-fog border-transparent'}`}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-danger mx-[18px] mt-2 text-[15px] leading-[1.45]">
          {error}
        </p>
      )}
    </div>
  )
}
