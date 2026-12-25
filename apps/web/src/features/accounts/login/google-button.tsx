import googleLogo from '#/shared/ui/art/google.svg'

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="ring-ink/10 hover:bg-fog focus-visible:outline-cobalt mt-6 flex h-[54px] w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-white text-base ring-1 transition-colors ring-inset focus-visible:outline-2"
      >
        <img src={googleLogo} alt="" className="w-5" />
        Continue with Google
      </button>
      <p className="text-ash mt-[18px] mb-3.5 text-center text-[15px]">or with email</p>
    </>
  )
}
