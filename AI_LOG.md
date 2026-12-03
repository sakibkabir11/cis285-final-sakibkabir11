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
- All three PlantUML diagrams were opened in the Codespace and visually confirmed to render: `design/final/architecture.puml`, `design/final/data-model.puml`, and `design/final/sequence.puml`.

## Step 3 implementation and Step 4 testing/documentation

### Codex implementation work

Codex implemented the approved Expense Tags (F4) plan: server-side tag validation and normalization, the create/edit expense form, expense-card tag display, exact case-insensitive tag filtering in the database, the new Prisma migration, the idempotent `seed:demo` script, and Jest coverage for schema and API behavior.

The original Step 3 request is available in the conversation. Selected verbatim excerpts:

> “Read `docs/final/feature-plan.md`, then inspect the files it lists.”
>
> “Implement the feature exactly as planned”
>
> “Then run `npm test` and `npm run check-types`, fix any problems you caused, and report what you changed and the test results.”

### Follow-up Codex prompts

**Seed environment loading — actual prompt excerpt:**

> “Fix the environment-variable loading issue in `src/scripts/seed-demo.ts`.”

The follow-up explained that direct `tsx` execution does not load `prisma.config.ts`; Codex added `import 'dotenv/config'` before reading `POSTGRES_PRISMA_URL`, leaving the adapter and upserts intact.

**Tag input length — actual prompt excerpt:**

> “In `src/app/groups/[groupId]/expenses/expense-form.tsx`, find the input used to enter expense tags. Change its `maxLength` from `32` to `30` so it matches the `EXPENSE_TAG_MAX_LENGTH` validation limit in `src/lib/schemas.ts`.”

### ChatGPT review and verification

ChatGPT reviewed the implementation against the approved plan and project restrictions, inspected the migration and seed behavior, and checked the test evidence and diffs. The seed command was reported as having run successfully twice; this is the reported result, rather than a run performed during this documentation update.

- `npm test -- --runInBand` — 42 suites and 522 tests passed.
- `npm run check-types` — passed.
- `npm run lint` — 0 errors and 21 warnings (command run during Step 4 documentation work).
- `git diff --check` — passed.
- `npm run seed:demo` — reported successful on two runs.

### Manual browser verification

The following F4 browser checks were reported as performed and passed:

1. Created an expense titled `Sydney Trip` with tags `Food` and `Trip`. Its save succeeded after regenerating Prisma Client and restarting the development server.
2. Confirmed both tags appeared on the expense card.
3. Edited the expense, added `Hotel`, and confirmed all three tags appeared.
4. Removed all three tags and saved; the tags disappeared from the card.
5. Added `Food` and `Trip` again. Searching with lowercase `food` returned `Sydney Trip`, confirming case-insensitive matching.
6. Created `Road Trip Meal` with the tag `Road Food`. With the filter set to `Food`, `Sydney Trip` appeared and `Road Trip Meal` did not, confirming exact matching.
7. Combined the `Food` tag filter with regular text search: `Sydney` returned `Sydney Trip`, while `Birthday` returned no results.
8. Cleared both filters; the full expense list returned, including `Sydney Trip` and `Road Trip Meal`.

The initial create attempt failed because Prisma Client had not yet been regenerated for the schema change. Regenerating Prisma Client and restarting the development server resolved the issue; the subsequent create and the reported edit/removal saves succeeded.

The plan's FR test table records these manual results alongside the automated schema/API tests. FR-02's existing Jest evidence and the recorded full test-suite and type-check results are unchanged.
