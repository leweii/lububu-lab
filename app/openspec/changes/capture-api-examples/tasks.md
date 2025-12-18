# Capture API Examples - Tasks

## Status: Completed

## Task List

### Phase 1: Data Model Updates

- [x] **Task 1: Update type definitions**
  - Add `examples` field to `ApiDefinition` and `ApiSkeleton` types
  - Define `ApiExamples` interface structure
  - Files: `src/shared/types/api.ts`, `src/shared/types/skill.ts`

- [x] **Task 2: Add database migration**
  - Add `examples` column to `apis` table (TEXT, nullable, JSON)
  - Version 6 migration
  - File: `src/main/database/migrations/index.ts`

### Phase 2: Parser Updates

- [x] **Task 3: Update OpenAPI 3.0 parser**
  - Extract request body examples from `requestBody.content.*.example`
  - Extract response examples from `responses.*.content.*.example`
  - Extract parameter examples from `parameters[].example`
  - Return examples in `SkillSkeleton.examples`
  - File: `src/main/services/parsers/openapi3-parser.ts`

- [x] **Task 4: Update API repository**
  - Store examples JSON when creating APIs
  - Return examples when fetching APIs
  - File: `src/main/repositories/api-repository.ts`

### Phase 3: Test Case Generation Enhancement

- [x] **Task 5: Update generation prompts**
  - Add examples section to user prompt template
  - Show request body example as reference
  - Show response example for assertion guidance
  - File: `src/main/services/testcase/prompts.ts`

- [x] **Task 6: Update case generator**
  - Pass examples to prompt builder (automatic - api object already passed)
  - File: `src/main/services/testcase/case-generator.ts`

### Phase 4: Verification

- [x] **Task 7: Verify implementation**
  - TypeScript compilation passes
  - Code changes reviewed

## Dependencies

- Task 2 depends on Task 1 (types needed for migration)
- Task 3 depends on Task 1 (types needed for parser return)
- Task 4 depends on Tasks 1, 2
- Tasks 5, 6 can run in parallel with Phase 2
- Task 7 depends on all previous tasks

## Estimated Complexity

- Total: ~6 files modified
- Low risk - additive changes, no breaking changes to existing functionality
