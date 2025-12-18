# Capture API Schemas - Tasks

## Status: Completed

## Task List

### Phase 1: Data Model Updates

- [x] **Task 1: Update type definitions**
  - Add `ApiSchemas` interface structure
  - Add `schemas` field to `ApiDefinition` and `ApiSkeleton` types
  - Files: `src/shared/types/api.ts`, `src/shared/types/skill.ts`

- [x] **Task 2: Add database migration**
  - Add `schemas` column to `apis` table (TEXT, nullable, JSON)
  - Version 7 migration
  - File: `src/main/database/migrations/index.ts`

### Phase 2: Parser Updates

- [x] **Task 3: Add schema resolution utilities**
  - Create `resolveSchemaRef()` function to resolve `$ref` references
  - Create `extractSchemas()` function to extract and flatten schemas
  - Handle circular references gracefully
  - File: `src/main/services/parsers/openapi3-parser.ts`

- [x] **Task 4: Update OpenAPI 3.0 parser**
  - Extract request body schema from `requestBody.content.*.schema`
  - Extract response schemas from `responses.*.content.*.schema`
  - Resolve all `$ref` references inline
  - Return schemas in `SkillSkeleton.schemas`
  - File: `src/main/services/parsers/openapi3-parser.ts`

- [x] **Task 5: Update API repository**
  - Store schemas JSON when creating APIs
  - Return schemas when fetching APIs
  - File: `src/main/repositories/api-repository.ts`

### Phase 3: Test Case Generation Enhancement

- [x] **Task 6: Update generation prompts**
  - Add schemas section to user prompt template
  - Show request body schema as structural reference
  - Show response schema for output validation guidance
  - File: `src/main/services/testcase/prompts.ts`

### Phase 4: Verification

- [x] **Task 7: Verify implementation**
  - TypeScript compilation passes
  - Test with OpenAPI spec containing complex schemas
  - Code changes reviewed

## Dependencies

- Task 2 depends on Task 1 (types needed for migration)
- Task 4 depends on Tasks 1, 3
- Task 5 depends on Tasks 1, 2
- Task 6 can run in parallel with Phase 2
- Task 7 depends on all previous tasks

## Estimated Complexity

- Total: ~5 files modified
- Medium complexity - requires `$ref` resolution logic
- Low risk - additive changes, no breaking changes to existing functionality
