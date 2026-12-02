# Feature Plan: Expense Tags

**Project:** Spliit — CIS 285 Final Project  
**Repository:** `sakibkabir11/cis285-final-sakibkabir11`  
**Feature branch:** `feature/sakibkabir11-final`  
**Feature:** F4 — Expense Tags  
**Status:** Proposed

---

## 1. Feature Overview

### 1.1 Problem Statement

Users can create expenses, assign categories, and search expenses by title or notes. Categories are predefined classifications, however, and do not let users organize expenses with their own descriptive labels. For example, a user may want to identify expenses associated with a trip, work, groceries, or a particular event.

### 1.2 Proposed Solution

Add free-text tags to expenses. Users will be able to:

- Add one or more tags when creating an expense.
- Edit or remove tags when updating an expense.
- View tags directly on expense cards.
- Filter the expense list by manually entering one tag.

The feature will integrate with the existing expense form, Prisma data model, tRPC procedures, and paginated expense list.

### 1.3 Scope

**Included:** multiple free-text tags per expense; tag creation, editing, and removal; tag display on expense cards; manual filtering by one tag; case-insensitive exact matching; compatibility with existing text search and pagination; validation and automated tests.

**Excluded:** group-wide tag management or a predefined tag registry; tag colors; filtering by multiple tags simultaneously; tag analytics or suggestions; changes to the existing expense category system.

---

## 2. Functional Requirements

### FR-1: Add Tags to an Expense

The system shall allow users to add multiple free-text tags to an expense when creating or editing it.

**Acceptance criteria:**

- Given a user is creating an expense, when they enter valid tags and save, then the tags are saved with that expense.
- Given a user edits an existing expense, when they add or remove tags and save, then the updated tags are persisted.
- Given an expense has no tags, when it is saved, then it remains valid with an empty tag collection.

### FR-2: Validate Expense Tags

The system shall validate tags before saving an expense.

**Acceptance criteria:**

- Given a tag contains leading or trailing whitespace, when the expense is submitted, then the whitespace is removed.
- Given a tag is empty after trimming, when the expense is submitted, then it is rejected or excluded before persistence.
- Given an expense contains duplicate tags, when it is submitted, then duplicate values are removed using case-insensitive comparison.
- Given an expense contains more than 10 tags or a tag exceeds 30 characters, when it is submitted, then validation rejects the invalid input.

### FR-3: Display Expense Tags

The system shall display an expense's tags on its expense card.

**Acceptance criteria:**

- Given an expense has tags, when the expense list is displayed, then its tags appear beneath the expense title.
- Given an expense has no tags, when its card is displayed, then no empty tag area or placeholder is shown.
- Given an expense is updated, when the list refreshes, then its displayed tags reflect the saved values.

### FR-4: Filter Expenses by Tag

The system shall allow users to manually enter one tag to filter a group's expense list.

**Acceptance criteria:**

- Given a group contains expenses with different tags, when a user enters a tag, then only expenses containing that tag are displayed.
- Given a user enters a tag with different capitalization, when the filter is applied, then matching tags are found regardless of capitalization.
- Given a tag filter is active, when the user also enters text in the existing search bar, then both filters are applied.
- Given a user clears the tag filter, when the list refreshes, then expenses are displayed without the tag restriction.
- Given matching expenses span multiple pages, when the user scrolls, then pagination continues to return matching expenses rather than unfiltered results.

---

## 3. Nonfunctional Requirements

- **NFR-1 — Data integrity:** Tags shall be persisted with their associated expense. Existing expenses without tags must remain valid after the database migration.
- **NFR-2 — Performance:** Tag filtering shall occur in the database query rather than only on the currently loaded browser page. Existing pagination and text-search behavior shall remain functional.
- **NFR-3 — Maintainability:** The implementation shall reuse existing application patterns, including the shared Zod expense schema, tRPC expense procedures, Prisma data access, and existing React form components.
- **NFR-4 — Compatibility:** The feature shall not break existing expense creation, editing, category selection, balance calculations, or expense-list behavior.

---

## 4. Existing Architecture and Data Model

### 4.1 Existing Architecture

The application uses Next.js and React for the user interface, React Hook Form and Zod for form state and validation, tRPC for client-server communication, Prisma ORM for database access, and PostgreSQL for persistent storage.

The existing expense workflow is:

1. The expense form collects user input.
2. The shared `expenseFormSchema` validates the submitted values.
3. The tRPC create or update procedure receives the validated values.
4. `createExpense()` or `updateExpense()` in `src/lib/api.ts` performs the database operation.
5. `getGroupExpenses()` retrieves expenses for the group.
6. `ExpenseList` renders the results using `ExpenseCard`.

### 4.2 Existing System Diagram 1: Expense Workflow

```mermaid
flowchart TD
    A[User] --> B[Expense Form]
    B --> C[Zod Validation]
    C --> D[tRPC Expense Procedure]
    D --> E[API Business Logic]
    E --> F[Prisma ORM]
    F --> G[(PostgreSQL)]
    G --> H[getGroupExpenses]
    H --> I[Expense List]
    I --> J[Expense Card]
```

### 4.3 Existing Data Model

The existing Prisma `Expense` model includes an ID, group, title, date, amount and currency information, category, payer, participants sharing the expense, notes, documents, and recurrence information. It is related to `Group`, `Participant`, `Category`, and supporting expense models. Categories are separate entities and will remain unchanged.

### 4.4 Existing System Diagram 2: Simplified Expense Data Relationships

The diagram below summarizes the existing relationships relevant to expenses. It is a conceptual view, not a replacement for the complete Prisma schema.

```mermaid
erDiagram
    GROUP ||--o{ EXPENSE : contains
    GROUP ||--o{ PARTICIPANT : has
    CATEGORY ||--o{ EXPENSE : classifies
    PARTICIPANT ||--o{ EXPENSE : pays
    EXPENSE ||--o{ EXPENSE_PAID_FOR : splits
    PARTICIPANT ||--o{ EXPENSE_PAID_FOR : participates
    EXPENSE ||--o{ EXPENSE_DOCUMENT : has

    GROUP {
        string id PK
    }
    PARTICIPANT {
        string id PK
        string groupId FK
    }
    CATEGORY {
        int id PK
    }
    EXPENSE {
        string id PK
        string groupId FK
        string paidById FK
        int categoryId FK
        string title
        int amount
        string notes
    }
    EXPENSE_PAID_FOR {
        string expenseId FK
        string participantId FK
    }
    EXPENSE_DOCUMENT {
        string id PK
        string expenseId FK
    }
```

---

## 5. Proposed Design

### 5.1 Data Model

Add a PostgreSQL string-array field to the existing Prisma `Expense` model:

```prisma
model Expense {
  // Existing fields remain unchanged.
  tags String[] @default([])
}
```

Tags are free-text labels belonging directly to an expense, so a separate `Tag` or `ExpenseTag` model would add unnecessary complexity for this feature.

Create a **new** Prisma migration. Do not modify existing migration files. Existing expenses should receive an empty array through the database default.

### 5.2 Validation and Normalization

Extend `expenseFormSchema` in `src/lib/schemas.ts`. The agreed proposed constraints are:

- Maximum of 10 tags per expense.
- Each tag contains 1–30 characters after trimming.
- Leading and trailing whitespace is removed.
- Empty tags are rejected or excluded before persistence.
- Duplicate tags are removed using case-insensitive comparison.
- Original capitalization is preserved for display.

These limits are implementation decisions for this project, not additional requirements stated by the professor.

### 5.3 API and Query Behavior

Update the existing expense creation and update operations to persist tags. Update `getGroupExpenses()` to return the tags field.

Extend the expense-list tRPC procedure to accept an optional tag filter. The database query will combine the group restriction, existing title/notes search, optional tag matching, existing sorting, and pagination.

Tag matching will be **exact but case-insensitive**. For example, a filter value of `trip` matches a stored tag of `Trip`, but does not match `Road Trip`. Trim the filter value before querying; an empty value means no active tag filter.

Filtering must occur before pagination in the database query. The optional tag filter must only be applied to expense-list requests; other consumers of `getGroupExpenses()`, such as balance calculations, must remain unaffected.

### 5.4 User Interface

- **Expense form:** Add a tag-entry control near the title or category field. Users can add and remove tags before saving.
- **Expense card:** Display tags immediately below the expense title using compact labels.
- **Expense list:** Add a manual tag-filter input near the existing search bar. Users type one tag; the input is trimmed and matched exactly, without case sensitivity. Clearing it removes the tag restriction. The tag filter works together with existing text search.

The filter will not require a predefined list of group tags or a separate tag-management feature.

### 5.5 Proposed Architecture Diagram

```mermaid
flowchart TD
    A[User] --> B[Expense Form with Tags]
    B --> C[Zod Validation and Normalization]
    C --> D[tRPC Create or Update]
    D --> E[Expense API]
    E --> F[Prisma ORM]
    F --> G[(PostgreSQL: Expense.tags)]
    G --> H[Expense List Query]
    H --> I[Manual Tag Filter and Text Search]
    I --> J[Paginated Results]
    J --> K[Expense Cards with Tag Labels]
```

### 5.6 Proposed Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant UI as Expense Form
    participant Schema as Zod Schema
    participant API as tRPC Expense API
    participant DB as PostgreSQL

    User->>UI: Enter expense details and tags
    UI->>Schema: Submit form values
    Schema->>Schema: Validate and normalize tags
    Schema-->>UI: Validated values
    UI->>API: Create or update expense
    API->>DB: Persist expense and tags
    DB-->>API: Saved expense
    API-->>UI: Return success
    UI-->>User: Display updated expense
```

---

## 6. Testing Strategy

At least three Jest unit tests will be added or updated.

| Test | Expected result |
|---|---|
| Valid tags | Multiple valid tags pass validation. |
| Whitespace and duplicates | Tags are normalized and duplicates removed. |
| Invalid tag length | A tag exceeding 30 characters is rejected. |
| Maximum tag count | More than 10 tags are rejected. |
| Empty tags | Empty values do not become persisted tags. |

Additional verification:

- Verify tags persist after creating and editing an expense.
- Verify tags display on expense cards.
- Verify manually entered tag filters return only matching expenses.
- Verify matching is case-insensitive but exact.
- Verify text search and tag filtering work together.
- Verify pagination returns only matching expenses across pages.
- Verify clearing the tag filter restores the unfiltered list.
- Verify existing untagged expenses still display correctly.
- Run Jest tests, TypeScript checks, lint, and formatting checks.

Actual test results will be recorded after implementation and execution. No test is considered passed until it has been run.

---

## 7. Implementation Sequence

1. Review and approve this feature plan.
2. Add the tags field to the Prisma schema.
3. Create a new database migration.
4. Extend Zod validation and form defaults.
5. Update expense creation and editing persistence.
6. Update expense retrieval and tRPC filtering.
7. Implement tag entry and tag display.
8. Implement the manual expense-list tag filter.
9. Add and run automated tests.
10. Update the README and project documentation.
11. Verify the `seed:demo` script and required demo data.
12. Run all required checks.
13. Record test results and prepare the final demonstration.
14. Commit the feature implementation and submit the feature branch through a pull request.

---

## 8. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Existing expenses have no tags | Use an empty-array database default. |
| Tag filtering breaks pagination | Apply filtering in the database query before pagination. |
| Tag filtering interferes with balances | Apply the optional filter only to the expense-list request. |
| Invalid or inconsistent tags | Normalize and validate tags through the shared Zod schema. |
| Case differences cause missed matches | Use exact, case-insensitive matching. |
| Existing migration history is damaged | Create a new migration; do not modify existing migrations. |
| Existing expense behavior regresses | Run existing tests and verify create, update, search, and balance functionality. |

---

## 9. Definition of Done

The feature is complete when:

- Users can add, edit, and remove expense tags.
- Tags are saved and retrieved correctly.
- Tags appear on expense cards.
- Users can manually enter a tag to filter expenses.
- Tag matching is exact and case-insensitive.
- Tag filtering works with existing search and pagination.
- Required unit tests pass.
- Existing application functionality remains operational.
- Required project documentation is updated.
- The final project runs successfully in a fresh Codespace created from the `main` branch.
