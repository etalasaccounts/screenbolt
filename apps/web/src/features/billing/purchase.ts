/** What someone wants to pay for. */
export interface Purchase {
  /** For how many people. More time is always for the people who are paid for already. */
  seats: number
  months: 1 | 12
  /** Adds these people to the time that is paid for, and does not make it longer. */
  isAdding: boolean
}
