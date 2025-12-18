# Change: Add Pagination for Execution History Page

## Why
The current execution history list loads all records at once (up to 100), which can cause performance issues and poor user experience when the execution history grows large. Users need efficient pagination to browse through large execution histories without loading all data into memory.

## What Changes
- **Paginated List API**: Extend the execution repository and IPC API to support cursor-based or offset-based pagination
- **Pagination UI Controls**: Add page navigation controls (previous/next buttons, page size selector) to the ExecutionHistoryList component
- **Persistent Page Size**: Store user's preferred page size in local settings
- **Updated Filter Integration**: Ensure pagination works seamlessly with existing filters (status, date range, search)
- **Total Count Display**: Show total number of matching records alongside pagination controls

## Impact
- Affected specs: `test-execution`
- Affected code:
  - `app/src/main/repositories/execution-repository.ts` - Add paginated query methods
  - `app/src/main/ipc/execution-handlers.ts` - Expose pagination via IPC (if exists)
  - `app/src/shared/types/index.ts` - Add pagination types (`PaginatedResult`, extend `ExecutionFilter`)
  - `app/src/renderer/components/execution/ExecutionHistoryList.tsx` - Add pagination UI
  - `app/src/preload/index.ts` - Update API exposure
  - `app/src/renderer/i18n/locales/` - Add pagination-related i18n strings
