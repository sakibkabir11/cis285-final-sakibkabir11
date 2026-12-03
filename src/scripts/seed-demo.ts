import 'dotenv/config'
import { PrismaClient } from '@/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = process.env.POSTGRES_PRISMA_URL
if (!connectionString) throw new Error('POSTGRES_PRISMA_URL is required')

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
})

async function main() {
  const groupId = 'final-demo'
  const participants = [
    { id: 'final-demo-alex', name: 'Alex' },
    { id: 'final-demo-jamie', name: 'Jamie' },
    { id: 'final-demo-sam', name: 'Sam' },
  ]

  await prisma.group.upsert({
    where: { id: groupId },
    create: { id: groupId, name: 'Expense Tags Demo', currency: '$' },
    update: { name: 'Expense Tags Demo', currency: '$' },
  })

  for (const participant of participants) {
    await prisma.participant.upsert({
      where: { id: participant.id },
      create: { ...participant, groupId },
      update: { ...participant, groupId },
    })
  }

  const sampleExpenses = [
    {
      id: 'final-demo-hotel',
      title: 'Hotel',
      amount: 24000,
      paidById: participants[0].id,
      tags: ['Trip', 'Lodging'],
    },
    {
      id: 'final-demo-dinner',
      title: 'Dinner',
      amount: 9600,
      paidById: participants[1].id,
      tags: ['Trip', 'Food'],
    },
    {
      id: 'final-demo-groceries',
      title: 'Groceries',
      amount: 5300,
      paidById: participants[2].id,
      tags: ['Home', 'Food'],
    },
  ]

  for (const [index, expense] of sampleExpenses.entries()) {
    await prisma.expense.upsert({
      where: { id: expense.id },
      create: {
        ...expense,
        groupId,
        categoryId: 0,
        expenseDate: new Date(Date.UTC(2026, 10, 1 + index)),
        splitMode: 'EVENLY',
        isReimbursement: false,
        paidFor: {
          createMany: {
            data: participants.map(({ id: participantId }) => ({
              participantId,
            })),
          },
        },
      },
      update: {
        title: expense.title,
        amount: expense.amount,
        paidById: expense.paidById,
        tags: expense.tags,
      },
    })
  }
}

main()
  .finally(() => prisma.$disconnect())
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
