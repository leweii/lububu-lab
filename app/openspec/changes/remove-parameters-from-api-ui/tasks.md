# Remove Parameters from API Library UI - Tasks

## Status: Draft

## Task List

### Phase 1: Update API Detail Panel

- [ ] **Task 1: Remove Parameters section from ApiDetailPanel**
  - Remove paramColumns definition
  - Remove Parameters section with Table component
  - Remove ApiParameter import if no longer needed
  - Remove ColumnsType import if no longer needed
  - File: `src/renderer/components/api/ApiDetailPanel.tsx`

### Phase 2: Update API Editor Modal

- [ ] **Task 2: Remove Parameters tab from ApiEditorModal**
  - Remove parameters state and related handlers (handleAddParameter, handleDeleteParameter, handleParameterChange)
  - Remove parameterColumns definition
  - Remove "parameters" tab from tabItems
  - Remove parameters from save updates object
  - Clean up unused imports (ApiParameter, ParameterLocation, ParameterType, Table, Checkbox, PlusOutlined, DeleteOutlined)
  - File: `src/renderer/components/api/ApiEditorModal.tsx`

### Phase 3: Verification

- [ ] **Task 3: Verify implementation**
  - TypeScript compilation passes
  - No unused import warnings in modified files
  - UI renders correctly without Parameters sections

## Dependencies

- Task 2 depends on Task 1 being conceptually understood but can run in parallel

## Estimated Complexity

- Total: 2 files modified
- Low complexity - UI removal only
- Low risk - purely subtractive changes
