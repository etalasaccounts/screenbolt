import { PlanBenefits } from './plan-benefits.tsx'
import { planOffers } from './plan-offers.ts'

/** The plan page of someone whose Business comes with the workspace of someone else. */
export function TeamPlanView({ ownerName, workspaceName }: { ownerName: string | null; workspaceName: string }) {
  const { name, art } = planOffers.business
  return (
    <>
      <section className="bg-fog mt-8 flex flex-wrap items-center gap-x-10 gap-y-6 rounded-[32px] px-[34px] py-[30px]">
        <img src={art} alt="" width={400} height={330} className="w-[180px]" />
        <div className="flex-[1_1_260px]">
          <h2 className="serif-title text-[50px]">
            You’re <em>on {name}</em>
          </h2>
          <p className="text-ash mt-2.5 text-lg leading-[1.45] [overflow-wrap:anywhere]">
            {ownerName ?? 'The owner'} pays for everyone in {workspaceName}. You have it as long as you’re in there.
          </p>
        </div>
      </section>
      <PlanBenefits plan="business" />
    </>
  )
}
