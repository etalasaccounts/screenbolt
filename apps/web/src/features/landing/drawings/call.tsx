import { CallCameraIcon, DoneIcon, HandIcon, HangUpIcon, MicrophoneIcon, MoreIcon, MutedIcon } from '../icons.tsx'
import { Glass } from './glass.tsx'
import { Bolt, Drawing } from './pieces.tsx'
import './call.css'

const PEOPLE = [
  { name: 'Maya', color: 'bg-[#7b1fa2]', delay: '' },
  { name: 'Leo', color: 'bg-[#00796b]', delay: '[animation-delay:-4s]' },
  { name: 'Jill', color: 'bg-[#c2410c]', delay: '[animation-delay:-2s]' },
]

const CONTROLS = [
  { id: 'microphone', icon: <MicrophoneIcon /> },
  { id: 'camera', icon: <CallCameraIcon /> },
  { id: 'hand', icon: <HandIcon /> },
  { id: 'more', icon: <MoreIcon /> },
]

export function CallDrawing() {
  const tile = 'relative flex items-center justify-center rounded-[14px]'
  const name = 'absolute bottom-[9px] left-3 text-sm leading-tight'
  const badge = 'absolute top-[9px] right-[9px] flex size-6.5 items-center justify-center rounded-full'
  return (
    <Drawing label="A video call with Maya, Leo, Jill and Screenbolt. The ring moves to whoever is talking.">
      <div className="absolute inset-x-3.5 top-[92px] mx-auto flex h-[290px] max-w-[452px] flex-col gap-2 rounded-[22px] bg-[#131314] p-[9px] text-white shadow-[0_26px_50px_-20px_rgba(4,24,42,.7)] md:top-[76px] md:h-[332px] md:gap-3 md:rounded-3xl md:p-3">
        <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2">
          {PEOPLE.map((person) => (
            <div key={person.name} className={`${tile} bg-[#2d2f31]`}>
              <span
                className={`flex size-[42px] items-center justify-center rounded-full text-xl leading-none md:size-[58px] md:text-[27px] ${person.color}`}
              >
                {person.name[0]}
              </span>
              <span className={name}>{person.name}</span>
              <span className={`${badge} bg-black/35`}>
                <MutedIcon className="size-3.5" />
              </span>
              <span
                className={`call-speaker absolute inset-0 rounded-[14px] ring-3 ring-[#a8c7fa] ring-inset ${person.delay}`}
              >
                <span className={`${badge} gap-[3px] bg-[#a8c7fa]`}>
                  <span className="call-wave" />
                  <span className="call-wave [animation-delay:-.35s]" />
                  <span className="call-wave [animation-delay:-.15s]" />
                </span>
              </span>
            </div>
          ))}
          <div className={`${tile} bg-cobalt`}>
            <Bolt className="h-7 w-8 max-md:mb-2.5 md:h-9.5 md:w-[43px]" />
            <span className={name}>Screenbolt</span>
            <span className="call-listening bg-leaf absolute top-[13px] right-[13px] size-[11px] rounded-full" />
          </div>
        </div>
        <div className="relative flex items-center justify-center gap-2">
          <span className="absolute left-2 hidden text-sm text-[#e3e3e3] md:block">10:24</span>
          {CONTROLS.map(({ id, icon }) => (
            <span
              key={id}
              className="flex size-9.5 items-center justify-center rounded-full bg-[#333537] text-[#e3e3e3]"
            >
              {icon}
            </span>
          ))}
          <span className="flex h-9.5 w-13.5 items-center justify-center rounded-full bg-[#dc362e]">
            <HangUpIcon />
          </span>
        </div>
      </div>
    </Drawing>
  )
}

const NOTES = [
  { text: 'Clearer button', delay: '' },
  { text: 'New cut on Friday', delay: '[animation-delay:.8s]' },
  { text: 'Jill checks prices', delay: '[animation-delay:1.6s]' },
]

export function NotesDrawing() {
  return (
    <Drawing label={`The notes that Screenbolt took: ${NOTES.map((note) => note.text).join(', ')}`}>
      <Glass
        look="thin"
        bezelPx={16}
        className="absolute inset-x-3.5 bottom-3.5 rounded-[28px] px-5 pt-5 pb-2.5 md:inset-x-[22px] md:bottom-[22px]"
      >
        <p className="mb-1.5 flex items-center gap-[11px] font-serif text-[29px] leading-[1.1] tracking-[-0.025em]">
          <span className="bg-cobalt flex size-8.5 items-center justify-center rounded-full">
            <Bolt className="h-[15px] w-[17px]" />
          </span>
          Notes
        </p>
        {NOTES.map((note) => (
          <p
            key={note.text}
            className={`call-note border-ink/12 flex items-center gap-[11px] py-2.5 text-base leading-[1.3] not-last:border-b ${note.delay}`}
          >
            <span className="bg-leaf flex size-6.5 items-center justify-center rounded-full">
              <DoneIcon className="size-4" />
            </span>
            {note.text}
          </p>
        ))}
      </Glass>
    </Drawing>
  )
}
