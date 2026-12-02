# AI_LOG — CIS 285 Final Project

Repository: `sakibkabir11/cis285-final-sakibkabir11`  
Feature branch: `feature/sakibkabir11-final`  
Selected feature: F4 — Expense Tags

This log records the AI-assisted prompts used to reverse-engineer the existing system and prepare the Step 2 documentation. The diagrams in `design/final/architecture.puml` and `design/final/data-model.puml` describe the existing application only. The sequence diagram describes the proposed F4 flow.

## Prompt 1 — Existing architecture component diagram

> Inspect the existing Spliit repository on the feature branch. Trace the actual application structure from the Next.js App Router pages and React components in `src/app/` and `src/components/`, through the tRPC React client and HTTP route handler, into the routers under `src/trpc/routers/`, shared validation and business logic in `src/lib/`, Prisma Client setup, and PostgreSQL. Create a PlantUML component diagram at `design/final/architecture.puml`. Show the real layers and call directions, use actual source paths and component names where possible, and do not include proposed F4 changes in this existing-system diagram.

## Prompt 2 — Existing Prisma data model class diagram

> Read `prisma/schema.prisma` directly and completely. Create a PlantUML class diagram at `design/final/data-model.puml` for the existing Prisma data model. Include Group, Participant, Expense, ExpensePaidFor, Category, ExpenseDocument, RecurringExpenseLink, and Activity; include their main fields with Prisma types; include SplitMode, RecurrenceRule, and ActivityType; and show the declared relationships with correct multiplicities. Distinguish actual Prisma relations from scalar ID fields that are not declared relations. Do not add the proposed tags field or any other feature changes.

## Prompt 3 — Existing expense creation request trace

> Trace one real “add an expense” request through the current code. Start at the Next.js create-expense page and React form, follow the client mutation through the tRPC client and HTTP route handler, identify the registered router and create procedure, show where the shared Zod schema validates the form values, follow the call into the API/business-logic function, and identify the Prisma operation and PostgreSQL persistence layer. Use exact repository paths and explain each handoff. Do not infer files or behavior that are not present in the source.

## Prompt 4 — Proposed F4 sequence diagram

> Using the approved F4 Expense Tags feature plan, create a PlantUML sequence diagram at `design/final/sequence.puml`. Show the user entering expense details and tags, client-side shared Zod validation, the tRPC create or update mutation and server-side procedure validation, the API function, Prisma persistence to PostgreSQL, and the success response. Label this as a proposed feature flow, not as part of the existing-system architecture.

## Review and verification notes

- Source of truth for the existing model: `prisma/schema.prisma`.
- Source files used for the expense creation trace include:
  - `src/app/groups/[groupId]/expenses/create/page.tsx`
  - `src/app/groups/[groupId]/expenses/create-expense-form.tsx`
  - `src/app/groups/[groupId]/expenses/expense-form.tsx`
  - `src/lib/schemas.ts`
  - `src/trpc/client.tsx`
  - `src/app/api/trpc/[trpc]/route.ts`
  - `src/trpc/routers/_app.ts`
  - `src/trpc/routers/groups/index.ts`
  - `src/trpc/routers/groups/expenses/index.ts`
  - `src/trpc/routers/groups/expenses/create.procedure.ts`
  - `src/lib/api.ts`
  - `src/lib/prisma.ts`
- The PlantUML files still need to be opened with the PlantUML extension in the Codespace and visually previewed before Step 2 is considered fully verified.
