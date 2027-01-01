import googleLogo from '#/shared/ui/art/google.svg'

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="pressable ring-ink/10 hover:bg-fog mt-6 flex h-[54px] w-full items-center justify-center gap-3 rounded-full bg-white text-base ring-1 [--press:.98] ring-inset"
      >
        <img src={googleLogo} alt="" className="w-5" />
        Continue with Google
      </button>
      <p className="text-ash mt-[18px] mb-3.5 text-center text-[15px]">or with email</p>
    </>
  )
}
