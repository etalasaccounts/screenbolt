import { expect, it } from 'vitest'

import { priceOfTime, priceToAdd } from './prices.ts'

const now = new Date('2026-12-25T00:00:00Z')
const inDays = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000)

it('charges for each person, and ten months for a year', () => {
  expect(priceOfTime(3, 1)).toBe(297_000)
  expect(priceOfTime(2, 12)).toBe(1_980_000)
})

it.each([
  ['half a month', 1, 15, 50_000],
  ['a month for two', 2, 30, 198_000],
  ['the last hour', 1, 1 / 24, 4_000],
  ['most of a year', 1, 360, 990_000],
  ['a year and a month', 1, 395, 1_089_000],
])('adds people for the days that are left: %s', (_, people, days, price) => {
  expect(priceToAdd(people, inDays(days), now)).toBe(price)
})
