# Change: Add Resizable and Collapsible Page Sidebars

## Why
The page-level sidebars (Categories in APIs page, Test Cases list, Execution History) currently have fixed widths and cannot be hidden. Users need the ability to resize these sidebars to accommodate different content lengths and screen sizes, and to collapse them to maximize the main content area when needed.

## What Changes
- Add collapse/expand toggle to page-level sidebars (APIs Categories, Test Cases list, Execution History)
- Add drag handle for resizing sidebar width
- Persist sidebar width and collapsed state per page
- Ensure independent scrolling is maintained when sidebar is visible

## Impact
- Affected specs: `app-shell`
- Affected code:
  - `app/src/renderer/pages/ApisPage.tsx`
  - `app/src/renderer/pages/TestCasesPage.tsx`
  - `app/src/renderer/pages/ExecutionsPage.tsx`
  - `app/src/renderer/stores/useAppStore.ts` (add page sidebar state)
  - New component: `app/src/renderer/components/ResizableSider.tsx`
