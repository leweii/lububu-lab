# Tasks: Add API Test Generation

## Implementation Tasks

- [x] **Task 1: Update CaseGeneratorModal to support pre-selected API**
  - Add `preSelectedApiId?: string` prop to `CaseGeneratorModal`
  - When provided, auto-select the API and optionally skip to config step
  - Update `CaseGeneratorModalProps` interface

- [x] **Task 2: Add generate button to ApiDetailPanel**
  - Import `ThunderboltOutlined` icon
  - Add "生成测试用例" button in the header actions (next to Test and Edit)
  - Add state for controlling modal visibility
  - Pass selected API id to modal

- [x] **Task 3: Integrate CaseGeneratorModal in API Library page**
  - Import `CaseGeneratorModal` in `ApisPage.tsx`
  - Add modal component with proper props
  - Handle modal open/close state

- [x] **Task 4: Add optional navigation after import**
  - Add callback prop `onImportSuccess?: (count: number) => void` to CaseGeneratorModal
  - In ApisPage, navigate to TestCases page on success (optional)
  - Show success message with navigation link

## Validation

- [ ] **Test: Manual verification**
  - Open API detail panel
  - Click "生成测试用例" button
  - Verify API is pre-selected in modal
  - Generate test cases
  - Verify cases appear in TestCases page

- [x] **Test: TypeScript compilation**
  - Run `npm run typecheck` - no new errors (only pre-existing unused variable warnings)
  - Run `npm test` - all 96 tests pass
