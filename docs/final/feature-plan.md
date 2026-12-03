# Feature plan: Expense Tags

**Project:** Spliit — CIS 285 Final Project  
**Repository:** `sakibkabir11/cis285-final-sakibkabir11`  
**Feature branch:** `feature/sakibkabir11-final`  
**Selected feature:** F4 — Expense Tags

## 1. Existing system (Part A)

### Architecture

The existing application uses the Next.js App Router and React for its browser UI. Pages and client components in `src/app/` use shared UI components from `src/components/`. Client components call the typed tRPC React client in `src/trpc/client.tsx`, which sends requests to the Next.js route handler at `src/app/api/trpc/[trpc]/route.ts`. That handler dispatches through the application router in `src/trpc/routers/_app.ts` to feature routers and procedures under `src/trpc/routers/`. Procedures reuse shared Zod validation and business/data-access functions in `src/lib/`; those functions use the Prisma Client configured in `src/lib/prisma.ts` to read and write the PostgreSQL database. The existing component diagram is [`design/final/architecture.puml`](../../design/final/architecture.puml).

### Data model

The existing Prisma schema defines eight models: `Group`, `Participant`, `Expense`, `ExpensePaidFor`, `Category`, `ExpenseDocument`, `RecurringExpenseLink`, and `Activity`. Groups own participants, expenses, and activities. Expenses reference a payer and category, have participant split rows through `ExpensePaidFor`, may have documents, and may have a one-to-one recurring-expense link. The three enums are `SplitMode`, `RecurrenceRule`, and `ActivityType`. The class diagram documents the fields, types, declared relations, and multiplicities from the current `prisma/schema.prisma`. It also notes that `Activity.participantId`, `Activity.expenseId`, and `RecurringExpenseLink.groupId` are scalar fields rather than declared Prisma relations. See [`design/final/data-model.puml`](../../design/final/data-model.puml).

### Request trace: “add an expense”

1. The browser opens `src/app/groups/[groupId]/expenses/create/page.tsx`, which renders `CreateExpenseForm` from `src/app/groups/[groupId]/expenses/create-expense-form.tsx`.
2. `CreateExpenseForm` renders the shared `ExpenseForm` in `src/app/groups/[groupId]/expenses/expense-form.tsx`. The form uses React Hook Form with `zodResolver(expenseFormSchema)`; the shared schema is defined in `src/lib/schemas.ts`.
3. On submission, `CreateExpenseForm` calls `trpc.groups.expenses.create.useMutation()`. The client and HTTP batching link are configured in `src/trpc/client.tsx`.
4. The request reaches `src/app/api/trpc/[trpc]/route.ts`, which dispatches to `appRouter` in `src/trpc/routers/_app.ts`, then to the groups and group-expenses routers in `src/trpc/routers/groups/index.ts` and `src/trpc/routers/groups/expenses/index.ts`.
5. `src/trpc/routers/groups/expenses/create.procedure.ts` validates the input with the same `expenseFormSchema` and calls `createExpense()`.
6. `createExpense()` in `src/lib/api.ts` verifies the group and participant IDs, records the activity, and calls `prisma.expense.create()` with the expense and its related split/document data.
7. The Prisma Client, configured with the PostgreSQL adapter in `src/lib/prisma.ts`, executes the database operation against PostgreSQL and the procedure returns the created expense ID.

## 2. Existing code I will change

- `prisma/schema.prisma` — defines the Prisma models; add the expense tags field.
- `prisma/migrations/` — add a new migration for the field; existing migrations will not be edited.
- `src/lib/schemas.ts` — shared Zod expense form validation; add tag validation and normalization.
- `src/lib/api.ts` — creates, updates, and lists expenses; persist and select tags and support optional list filtering.
- `src/trpc/routers/groups/expenses/list.procedure.ts` — validates list query inputs and passes pagination/search options to the API.
- `src/app/groups/[groupId]/expenses/expense-form.tsx` — shared create/edit form; add tag entry and defaults.
- `src/app/groups/[groupId]/expenses/expense-list.tsx` — displays search controls and paginated expenses; add the manual tag filter.
- `src/app/groups/[groupId]/expenses/expense-card.tsx` — renders each expense summary; display its tags.
- `src/lib/schemas.test.ts` — existing schema tests; add tests for valid, invalid, trimmed, and duplicate tags.

The create and update tRPC procedures already reuse `expenseFormSchema`; their behavior will receive the shared validation changes without duplicating tag rules.

## 3. Requirements

### Functional requirements

**FR-01 — Add and edit tags.** Given a user creates or edits an expense, when they submit one or more valid tags, then the tags are saved with that expense; removing all tags saves an empty collection.

**FR-02 — Validate tags.** Given a tag is entered, when the expense is submitted, then leading/trailing whitespace is trimmed, blank tags are excluded or rejected, duplicate tags are removed case-insensitively while preserving the first capitalization, and invalid limits are rejected. An expense may have at most 10 tags, each 1–30 characters after trimming.

**FR-03 — Display tags.** Given an expense has tags, when its card appears in the expense list, then its tags are displayed beneath the title; if it has no tags, no empty tag area is displayed.

**FR-04 — Filter by one tag.** Given a user enters a tag in the expense-list filter, when results load, then only expenses with an exact case-insensitive tag match are returned. The tag filter combines with existing title/notes search using AND semantics, is applied before pagination, and is removed when the input is cleared.

### Nonfunctional requirement

**NFR-01 — Compatibility and data integrity.** Existing expenses must remain valid with no tags after migration. Existing create/edit behavior, text search, pagination, balances, and totals must continue to work. Filtering must be performed in the database rather than only against the currently loaded browser page.

### Out of scope

No group-wide tag registry, tag colors, tag suggestions, tag analytics, or simultaneous filtering by multiple tags. The existing category system is unchanged.

## 4. Design

### Database

Add `tags String[] @default([])` to the existing Prisma `Expense` model. Use a new migration named `add_expense_tags`; do not modify existing migration files. The empty-array default keeps existing and untagged expenses valid.

### API

- Reuse `expenseFormSchema` in `src/lib/schemas.ts` for create and update validation.
- Persist tags in `createExpense()` and `updateExpense()` in `src/lib/api.ts`.
- Return tags from `getGroupExpenses()`.
- Extend `listGroupExpensesProcedure` with an optional single-tag filter and pass it to `getGroupExpenses()`.
- Match tags exactly and case-insensitively in the database. Trim the filter; an empty filter means no restriction. Combine the tag condition with the existing title/notes OR search so both filters are ANDed. Apply the condition before skip/take pagination. Do not pass the filter to balance or total calculations.

### UI

- **Expense form:** Add a tag-entry control near the title/category fields. Users can add and remove tags; editing an expense starts with its saved tags.
- **Expense list:** Place a manually typed tag-filter input beside or near the existing search bar. Keep existing text search and infinite scrolling.
- **Expense card:** Show compact tag labels directly beneath the expense title.

Illustrative layout (not a screenshot):

```text
Expense form:  Title [ Hotel             ]
               Tags  [ Trip × ] [ Work × ] [ Add tag ]

Expense list:  Search [ hotel             ]
               Tag    [ Trip              ]

Expense card:  Hotel
               [Trip] [Work]
               Paid by ...
```

### Proposed sequence diagram

The proposed create/update interaction is [`design/final/sequence.puml`](../../design/final/sequence.puml). It shows the user and React form, shared Zod validation, tRPC client and procedure, API function, and PostgreSQL persistence through Prisma.

### Testing

Automated Jest schema tests cover trimming, blank-tag removal, maximum tag length and count, and case-insensitive deduplication. Jest API tests cover tag persistence on update, exact case-insensitive filtering, combining tag and text filters before pagination, and empty-filter behavior. The full test suite (`npm test -- --runInBand`) and type check (`npm run check-types`) have passed.

Browser-level manual verification passed for creating, editing, and removing tags; displaying tags on expense cards; and using the tag filter. The specific checks are recorded in the FR-by-FR results below.

---

**AI-assisted documentation prompts:** See [`AI_LOG.md`](../../AI_LOG.md).  
**Existing-system diagrams:** `design/final/architecture.puml` and `design/final/data-model.puml`.  
**Proposed feature sequence:** `design/final/sequence.puml`.

## Test results

| Requirement | Test | Pass/fail |
|---|---|---|
| **FR-01 — Add and edit tags.** Given a user creates or edits an expense, when they submit one or more valid tags, then the tags are saved with that expense; removing all tags saves an empty collection. | Manual browser test: created `Sydney Trip` with `Food` and `Trip`; edited it to add `Hotel`; then removed all three tags and saved. Each save succeeded and the tags reflected the saved state. API update persistence is also covered by Jest test `persists normalized tags when updating an expense` in `src/lib/api.test.ts`. | Pass |
| **FR-02 — Validate tags.** Given a tag is entered, when the expense is submitted, then leading/trailing whitespace is trimmed, blank tags are excluded or rejected, duplicate tags are removed case-insensitively while preserving the first capitalization, and invalid limits are rejected. An expense may have at most 10 tags, each 1–30 characters after trimming. | Jest tests `trims valid tags and removes blank values`, `rejects tags over 30 characters and more than 10 tags`, and `deduplicates tags case-insensitively and preserves first capitalization` in `src/lib/schemas.test.ts`. | Pass |
| **FR-03 — Display tags.** Given an expense has tags, when its card appears in the expense list, then its tags are displayed beneath the title; if it has no tags, no empty tag area is displayed. | Manual browser test: confirmed `Food` and `Trip` appeared on the `Sydney Trip` expense card, then confirmed the tags disappeared from the card after removing all tags and saving. | Pass |
| **FR-04 — Filter by one tag.** Given a user enters a tag in the expense-list filter, when results load, then only expenses with an exact case-insensitive tag match are returned. The tag filter combines with existing title/notes search using AND semantics, is applied before pagination, and is removed when the input is cleared. | Manual browser tests: lowercase `food` returned `Sydney Trip`; filter `Food` included `Sydney Trip` and excluded `Road Trip Meal` tagged `Road Food`; combined `Food` plus `Sydney` returned `Sydney Trip`, while `Food` plus `Birthday` returned no results; clearing both filters restored the full list including both expenses. Jest tests `matches a trimmed tag case-insensitively and combines filters before pagination` and `does not apply a database tag condition for an empty tag filter` in `src/lib/api.test.ts` cover API query behavior. | Pass |

Overall checks: `npm test -- --runInBand` passed (42 suites, 522 tests); `npm run check-types` passed; `npm run lint` completed with 0 errors and 21 warnings; `git diff --check` passed. The demo seed command was reported as run successfully twice.
