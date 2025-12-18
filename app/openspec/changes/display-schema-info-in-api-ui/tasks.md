# Display Schema Info in API UI - Tasks

## Status: Completed

## Task List

### Phase 1: Create Schema Viewer Component

- [x] **Task 1: Create SchemaViewerModal component**
  - New component to display JSON schema in formatted view
  - Show type, properties, required fields, enums
  - Use code block with syntax highlighting
  - Support collapsible sections for nested objects
  - File: `src/renderer/components/api/SchemaViewerModal.tsx`

### Phase 2: Update API Card

- [x] **Task 2: Update ApiCard to show schema names**
  - Add row below endpoint showing request/response schema names
  - Format: `Request: TypeName | Response: TypeName`
  - Only show if schemaNames exist
  - Use compact styling (smaller font, code style)
  - File: `src/renderer/components/api/ApiCard.tsx`

### Phase 3: Update API Detail Panel

- [x] **Task 3: Update ApiDetailPanel with schema info**
  - Add "Request Schema" section with schema name and "View" button
  - Add "Response Schema" section with schema name and "View" button
  - Clicking "View" opens SchemaViewerModal
  - Only show sections if schemas exist
  - File: `src/renderer/components/api/ApiDetailPanel.tsx`

### Phase 4: Update API Editor

- [x] **Task 4: Add Schema tab to ApiEditorModal**
  - Add new "Schema" tab (read-only)
  - Show request schema JSON if available
  - Show response schemas JSON if available
  - Add note that schemas come from OpenAPI import
  - File: `src/renderer/components/api/ApiEditorModal.tsx`

### Phase 5: Verification

- [x] **Task 5: Verify implementation**
  - TypeScript compilation passes
  - Test with APIs that have schemas
  - Test with APIs without schemas
  - Verify schema viewer displays correctly

## Dependencies

- Task 2, 3, 4 depend on Task 1 (SchemaViewerModal needed by other components)
- Tasks 2, 3, 4 can run in parallel after Task 1

## Estimated Complexity

- Total: ~4 files modified/created
- Low-medium complexity - mostly UI changes
- Low risk - additive changes, no breaking changes
