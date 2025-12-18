# Show Schema Names in Import - Tasks

## Status: Completed

## Task List

### Phase 1: Data Model Updates

- [x] **Task 1: Update type definitions**
  - Add `schemaNames` field to `ApiSkeleton` and `ApiDefinition` types
  - Define structure: `{ request?: string, responses?: Record<string, string> }`
  - Files: `src/shared/types/api.ts`, `src/shared/types/skill.ts`

- [x] **Task 2: Add database migration**
  - Add `schema_names` column to `apis` table (TEXT, nullable, JSON)
  - Version 8 migration
  - File: `src/main/database/migrations/index.ts`

### Phase 2: Parser Updates

- [x] **Task 3: Update OpenAPI 3.0 parser to extract schema names**
  - Extract request schema name from `requestBody.content.*.schema.$ref`
  - Extract response schema names from `responses.*.content.*.schema.$ref`
  - Parse schema name from `$ref` path (e.g., `#/components/schemas/Foo` -> `Foo`)
  - Return schema names in `SkillSkeleton.schemaNames`
  - File: `src/main/services/parsers/openapi3-parser.ts`

- [x] **Task 4: Update API repository**
  - Store schema_names JSON when creating APIs
  - Return schema_names when fetching APIs
  - File: `src/main/repositories/api-repository.ts`

### Phase 3: UI Updates

- [x] **Task 5: Update Import Modal to display schema names**
  - Add "Request" and "Response" columns to the preview table
  - Show schema names or "-" if not available
  - Use compact display (e.g., tooltip for long names)
  - File: `src/renderer/components/api/ImportModal.tsx`

### Phase 4: Verification

- [x] **Task 6: Verify implementation**
  - TypeScript compilation passes
  - Test import with OpenAPI spec containing schema refs
  - Verify schema names display correctly in import preview

## Dependencies

- Task 2 depends on Task 1 (types needed for migration)
- Task 3 depends on Task 1
- Task 4 depends on Tasks 1, 2
- Task 5 depends on Task 1 (types needed for UI)
- Task 6 depends on all previous tasks

## Estimated Complexity

- Total: ~5 files modified
- Low complexity - simple string extraction and display
- Low risk - additive changes only
