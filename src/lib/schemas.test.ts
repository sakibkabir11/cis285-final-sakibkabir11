import { expenseFormSchema } from './schemas'

function byAmountExpense(amount: string, shares: string[]) {
  return {
    expenseDate: new Date('2026-09-01'),
    title: 'Dinner',
    amount,
    paidBy: 'a',
    splitMode: 'BY_AMOUNT',
    saveDefaultSplittingOptions: false,
    isReimbursement: false,
    paidFor: shares.map((shares, i) => ({ participant: `p${i}`, shares })),
  }
}

function issueMessages(input: unknown): string[] {
  const result = expenseFormSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((i) => i.message)
}

describe('expenseFormSchema, split by amount', () => {
  it('accepts amounts that add up to the expense amount', () => {
    expect(
      issueMessages(
        byAmountExpense('524.34', [
          '110.11',
          '209.74',
          '104.87',
          '89.14',
          '10.48',
        ]),
      ),
    ).toEqual([])
  })

  it('rejects amounts one cent off', () => {
    expect(
      issueMessages(
        byAmountExpense('524.34', [
          '110.11',
          '209.74',
          '104.87',
          '89.14',
          '10.49',
        ]),
      ),
    ).toEqual(['amountSum'])
  })

  it('sums amounts typed with a decimal comma', () => {
    expect(
      issueMessages(byAmountExpense('100', ['50', '30', '20,00'])),
    ).toEqual([])
  })

  it('reports an emptied amount instead of throwing on it', () => {
    expect(issueMessages(byAmountExpense('100', ['60', '']))).toEqual([
      'noZeroShares',
      'amountSum',
    ])
  })
})

describe('expenseFormSchema tags', () => {
  it('trims valid tags and removes blank values', () => {
    const result = expenseFormSchema.safeParse({
      ...byAmountExpense('100', ['100']),
      tags: [' Trip ', '  ', 'Work'],
    })

    expect(result.success && result.data.tags).toEqual(['Trip', 'Work'])
  })

  it('rejects tags over 30 characters and more than 10 tags', () => {
    const tooLong = expenseFormSchema.safeParse({
      ...byAmountExpense('100', ['100']),
      tags: ['x'.repeat(31)],
    })
    const tooMany = expenseFormSchema.safeParse({
      ...byAmountExpense('100', ['100']),
      tags: Array.from({ length: 11 }, (_, i) => `tag${i}`),
    })

    expect(tooLong.success).toBe(false)
    expect(tooMany.success).toBe(false)
  })

  it('deduplicates tags case-insensitively and preserves first capitalization', () => {
    const result = expenseFormSchema.safeParse({
      ...byAmountExpense('100', ['100']),
      tags: ['Trip', 'trip', ' TRIP ', 'Work'],
    })

    expect(result.success && result.data.tags).toEqual(['Trip', 'Work'])
  })
})
