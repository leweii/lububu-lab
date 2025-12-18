## 1. Backend Implementation
- [x] 1.1 Add `PaginatedResult<T>` and `PaginationParams` types to shared types
- [x] 1.2 Extend `ExecutionFilter` interface to include pagination params (page, pageSize)
- [x] 1.3 Add `listPaginated` method to execution-repository with total count support
- [x] 1.4 Expose paginated list method via IPC handlers

## 2. Frontend Implementation
- [x] 2.1 Update ExecutionHistoryList to use paginated API
- [x] 2.2 Add pagination controls (Ant Design Pagination component) below the list
- [x] 2.3 Handle page change and page size change events
- [x] 2.4 Show loading state during page transitions
- [x] 2.5 Persist page size preference to local storage

## 3. Integration
- [x] 3.1 Ensure filter changes reset to page 1
- [x] 3.2 Update stats to reflect filtered total when filters are active
- [x] 3.3 Add i18n strings for pagination labels

## 4. Testing
- [ ] 4.1 Test pagination with various page sizes
- [ ] 4.2 Test pagination combined with filters
- [ ] 4.3 Test edge cases (empty results, single page, last page)
