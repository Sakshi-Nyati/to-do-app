# Architect Design

## Document Information
- Repository: `Sakshi-Nyati/to-do-app`
- Target branch: `feature/design-approved-enhancements`
- File: `docs/architect-design.md`
- Source inputs: verified repository inspection (React + Vite) and user story TODO-012
- Last updated: 2026-12-08

## Context and Background
The To‑Do List Manager is a single‑page React application (Vite) that allows users to create, edit, complete, delete, filter, and search tasks. Tasks are persisted locally in the browser using `localStorage`.

## Architecture Goals
- Keep the solution simple and consistent with the existing app.
- Preserve existing task flows (add/edit/delete/complete/filter/search).
- Ensure persistence correctness via LocalStorage.
- Add approved enhancements without introducing backend dependencies.

## Scope and Non-Goals
### In Scope
- Document the existing (verified) application architecture.
- Document the approved enhancement: **TODO-012 Clear Completed Tasks**.

### Non-Goals
- Backend/database changes.
- User accounts, sync, or multi-device storage.
- Undo functionality for bulk deletions.

## Constraints and Assumptions
- Persistence remains LocalStorage.
- Client-only architecture (no API).
- Must not break existing functionality.

## Existing Application Architecture
### Technology Stack (Verified)
- React 18
- Vite
- JavaScript (ES Modules)
- CSS stylesheets
- Browser `localStorage`

### Key Source Modules (Verified)
- `src/main.jsx`: mounts the React app.
- `src/App.jsx`: contains the majority of UI + state + handlers + persistence.

### Existing High-Level Diagram
```mermaid
flowchart TD
  User[(User)] --> UI[React UI<br/>src/App.jsx]
  UI --> State[(In-memory state<br/>tasks, filter, search, editing state)]
  UI -->|useEffect on tasks| LS[(localStorage<br/>key: todo-manager-tasks)]
  LS -->|init on load| UI
```

## High-Level Architecture
The application follows a typical single-page React pattern:
- UI and state live in the `App` component.
- User interactions call handler functions that update state.
- A `useEffect` persists the `tasks` array to LocalStorage.

## Component Responsibilities
### App (`src/App.jsx`) (Verified)
Responsibilities include:
- Initialize tasks from LocalStorage.
- Maintain state:
  - `tasks`: array of tasks
  - `taskTitle`: add-input
  - `filter`: `all | pending | completed`
  - `searchTerm`: search input
  - `editingId`, `editingTitle`: inline editing
- Handlers:
  - Add task
  - Toggle completion
  - Delete task
  - Start/cancel/save edit
  - Clear filters
- Derived data:
  - `completedCount`, `filterCounts`
  - `visibleTasks` via filter + search
- Persist tasks to LocalStorage on state change.

## Data Flows
### Initialization
1. On initial render, tasks are loaded from LocalStorage using key `todo-manager-tasks`.
2. JSON is parsed into an array (or empty array fallback).

### Mutations
- Add/edit/toggle/delete all update `tasks` via `setTasks`.

### Persistence
- `useEffect([tasks])` writes `JSON.stringify(tasks)` to LocalStorage.

## Interfaces and Integrations
- Browser APIs:
  - `localStorage.getItem` / `localStorage.setItem`
  - `crypto.randomUUID()` for task IDs
  - (Proposed for TODO-012) `window.confirm()` or an in-app confirmation modal

## Data Model and Persistence
### Task Model (Verified)
```ts
type Task = {
  id: string;
  title: string;
  completed: boolean;
}
```

### Persistence Key (Verified)
- `todo-manager-tasks`

## Approved Enhancements
### TODO-012 — Clear Completed Tasks
**User story:** Allow users to remove all completed tasks at once.

**Acceptance Criteria:**
- AC1: Display a "Clear Completed" button above task list; enable only when at least one completed task exists.
- AC2: On click, remove all completed tasks; pending tasks remain.
- AC3: Ask for confirmation; remove only after confirmation.
- AC4: Update LocalStorage; removed tasks do not reappear after refresh.
- AC5: Existing functionality continues to work.

## Proposed Architecture (for TODO-012)
Because the app is currently monolithic (`App.jsx`), the enhancement can be implemented with minimal change:
- Add a derived boolean `hasCompleted = completedCount > 0`.
- Add a handler `clearCompletedTasks()` that:
  - confirms via `window.confirm(...)` (or modal)
  - performs a state transformation `tasks.filter(t => !t.completed)`
- Rely on existing persistence effect to update LocalStorage.

### Proposed Flow
```mermaid
sequenceDiagram
  participant U as User
  participant A as App
  participant LS as localStorage

  U->>A: Click "Clear Completed"
  A->>A: If completedCount==0, button disabled
  A->>U: Confirmation prompt
  alt Cancel
    U->>A: Cancel
    A->>A: No state change
  else Confirm
    U->>A: Confirm
    A->>A: tasks = tasks.filter(!completed)
    A->>LS: setItem(todo-manager-tasks, JSON.stringify(tasks))
    A->>A: Re-render list + counts
  end
```

## Non-Functional Requirements
- Correctness: pending tasks must not be modified during clear.
- Persistence: LocalStorage must match UI state.
- Usability: destructive bulk action requires confirmation.

## Security Considerations
- Data is stored in LocalStorage (readable by scripts on same origin).
- Confirmation reduces accidental data loss.

## Accessibility Considerations
- "Clear Completed" must be a semantic `<button>` with a discernible label.
- Disabled state should use the `disabled` attribute.
- If a custom modal is used, ensure focus management and keyboard support.

## Risks and Limitations
- Bulk removal could conflict with editing state (if a completed task is being edited). Recommended mitigation: after clearing, cancel edit if `editingId` no longer exists.
- LocalStorage JSON parse has no error handling currently; malformed JSON could break load.

## Architecture Decisions
- Keep client-only architecture; no backend introduced.
- Keep LocalStorage persistence key unchanged (`todo-manager-tasks`).
- Implement clear completed as a pure filter transformation gated by confirmation.

## Testing Considerations
- Unit test: clearCompleted removes completed only.
- UI test: button enabled/disabled behavior.
- Interaction test: confirm/cancel paths.
- Persistence test: refresh does not restore cleared tasks.

## Open Questions and TODOs
- Confirmation UX: native `window.confirm` vs custom modal?
- Any other approved enhancements besides TODO-012?

## References
- `src/App.jsx` (existing behavior)
- User story: TODO-012
