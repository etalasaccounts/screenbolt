import { Enter } from './enter.tsx'
import { ExpandIcon } from './icons.tsx'
import { Heading } from './parts.tsx'

const QUESTIONS = [
  {
    question: 'Do my clients need an account?',
    answer: 'No. They open your link and watch, or click on the website and comment.',
  },
  {
    question: 'Is this still a screen recorder?',
    answer:
      'Yes. Recording works the way it always has. It’s now one of the ways to explain something, next to commenting on the page itself.',
  },
  {
    question: 'Who can see what a client sends?',
    answer: 'Your workspace. Links can also be locked with a PIN.',
  },
  {
    question: 'What’s in the free plan?',
    answer: 'Up to 25 videos of 5 minutes each, with screen, camera and voice. You can trim and mute them too.',
  },
]

export function Faq() {
  return (
    <section id="faq" className="px-3.5 pb-3.5">
      <div className="bg-fog rounded-4xl px-3.5 pt-14 pb-15 md:px-6 md:pt-21 md:pb-23">
        <Enter className="mx-auto max-w-[760px]">
          <div className="mb-8 text-center">
            <Heading lead="Good" emphasis="to know." breakLine="never" />
          </div>
          <div className="flex flex-col gap-2.5">
            {QUESTIONS.map(({ question, answer }, index) => (
              <details key={question} open={index === 0} className="group rounded-[20px] bg-white">
                <summary className="pressable hover:text-cobalt flex list-none items-center justify-between gap-4 rounded-[20px] py-4.5 pr-4 pl-4.5 text-lg leading-[1.3] tracking-[-0.01em] md:py-5 md:pr-[22px] md:pl-[26px] md:text-[19px] [&::-webkit-details-marker]:hidden">
                  {question}
                  <ExpandIcon className="size-6 transition-transform group-open:rotate-45 motion-reduce:transition-none" />
                </summary>
                <p className="text-ash max-w-[calc(56ch+52px)] px-4.5 pb-5 text-base leading-normal md:px-[26px] md:pb-6">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </Enter>
      </div>
    </section>
  )
}
