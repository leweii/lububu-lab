# Improve Test Case UI - Tasks

## Status: Completed

## Task List

### Issue 1: Add All Executions to Executions Page

- [x] **Task 1: Create ExecutionHistoryList component**
  - New component to display individual test case executions
  - Show test case name, status, duration, timestamp
  - Support pagination/infinite scroll
  - File: `src/renderer/components/execution/ExecutionHistoryList.tsx`

- [x] **Task 2: Add API to list all executions**
  - Add IPC handler for `execution:listRecent` and `execution:get`
  - Return sorted by timestamp descending
  - Files: `src/main/ipc/test-case-handlers.ts`, `src/preload/index.ts`, `src/shared/types/index.ts`

- [x] **Task 3: Update ExecutionsPage with tabs**
  - Add Tabs: "执行计划" | "执行历史"
  - Tab 1: Current ExecutionPlanList
  - Tab 2: New ExecutionHistoryList
  - File: `src/renderer/pages/ExecutionsPage.tsx`

### Issue 2 & 3: Improve Test Case Editor

- [x] **Task 4: Redesign assertion form layout**
  - Change from horizontal Space to vertical layout
  - Row 1: Type select + Field input (inline)
  - Row 2: Expected TextArea (full width)
  - Row 3: Delete button (right-aligned)
  - File: `src/renderer/components/testcase/TestCaseEditorModal.tsx`

- [x] **Task 5: Replace expected Input with TextArea**
  - Use `<TextArea autoSize={{ minRows: 1, maxRows: 4 }} />`
  - Full width within assertion card
  - Preserve JSON parsing on change
  - File: `src/renderer/components/testcase/TestCaseEditorModal.tsx`

- [x] **Task 6: Add i18n strings if needed**
  - Added `tabPlans` and `tabHistory` translation keys
  - Files: `src/renderer/i18n/locales/en.json`, `zh.json`

### Verification

- [x] Single test case execution appears in Executions page
- [x] Assertion form is more readable and usable
- [x] Expected field can display complex JSON values
- [x] No regression in existing functionality
