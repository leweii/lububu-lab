# Improve Test Case UI and Execution History

## Summary

Fix three UI/UX issues:
1. Single test case executions not visible in Executions page
2. Test case editor modal layout needs improvement
3. Assertion "expected" field too small for complex values

## Problem Analysis

### Issue 1: Missing Single Execution History

**Current behavior:**
- Executions page (`ExecutionsPage.tsx`) only shows Execute Plans (batch folder executions)
- Single test case runs ARE saved to `executions` table
- But there's no UI to view them outside the test case detail panel

**User expectation:**
- All execution history visible in Executions page
- Or a clear way to access individual test case run history

### Issue 2: Test Case Editor Layout

**Current state** (in `TestCaseEditorModal.tsx`):
- Assertion fields cramped in single row with `<Space wrap>`
- Fixed widths: Type (120px), Field (200px), Expected (150px)
- On smaller screens, wrapping looks awkward

**Desired:**
- Better organized assertion form
- Consistent field alignment
- More readable layout

### Issue 3: Assertion Expected Field Too Small

**Current state:**
- Expected value uses `<Input>` with 150px width (line 420-438)
- Cannot display complex values like `["8803278"]` or JSON objects
- Difficult to edit multi-line expected values

**Desired:**
- Use `<TextArea>` for expected value
- Auto-resize or reasonable min-height
- Support JSON formatting

## Proposed Solution

### Solution 1: Add All Executions View

Option A: Add tabs to Executions page
- Tab 1: "Execution Plans" (current view)
- Tab 2: "All Executions" (individual test case runs)

Option B: Add execution history to test case list
- Show recent execution status badge on each test case
- Click to expand execution history

**Recommended: Option A** - Simpler, keeps execution history centralized

### Solution 2: Improve Assertion Form Layout

Change from horizontal `<Space wrap>` to vertical/grid layout:
```
┌─────────────────────────────────────────────┐
│ 断言类型: [状态码 ▼]    字段: [status    ]  │
│ 期望值:                                      │
│ ┌─────────────────────────────────────────┐ │
│ │ 200                                     │ │
│ └─────────────────────────────────────────┘ │
│                                    [删除] │
└─────────────────────────────────────────────┘
```

### Solution 3: TextArea for Expected Value

- Replace `<Input>` with `<TextArea>`
- Auto-rows: 1-4 lines based on content
- Full width within assertion card

## Acceptance Criteria

- [x] Executions page shows all execution history (plans + individual runs)
- [x] Assertion form has clear vertical layout
- [x] Expected value field uses TextArea with adequate size
- [x] Existing functionality unchanged

## Questions for Clarification

1. For Executions page, prefer tabs or a single unified list?
2. Should assertion form fields be full-width or keep some inline?
