# Tasks: Fix LLM JSON Parsing

## Implementation Tasks

- [x] **Task 1: Enhance Prompt to Prohibit JavaScript Expressions**
  - Updated `CASE_GENERATION_SYSTEM_PROMPT` in `prompts.ts`
  - Added explicit constraint with examples of invalid vs valid JSON values
  - Added reminder section at the end of user prompt

- [x] **Task 2: Enhance JSON Parser with Pre-processing**
  - Updated `parseJSONFromResponse()` in `case-generator.ts`
  - Added `sanitizeJavaScriptExpressions()` function
  - Handles patterns:
    - `"string".repeat(n)` → replace with actual repeated string (truncated to 100 chars)
    - `"a" + "b"` string concatenation → replace with concatenated result
    - Template literals `` `string` `` → replace with proper quotes

- [x] **Task 3: Add Retry with Better Error Feedback**
  - Enhanced error message in retry prompt
  - Includes specific JSON format requirements
  - Lists prohibited JavaScript patterns

- [x] **Task 4: Add Unit Tests**
  - Created `case-generator.test.ts`
  - Tests for:
    - Valid JSON unchanged
    - `.repeat()` expression sanitization
    - String concatenation sanitization
    - Template literal sanitization
    - Multiple expressions in one string
    - Markdown code block extraction
    - Parse error handling

## Validation

- [x] **Test: Run existing tests**
  - `npm test` passes - all 106 tests pass

- [ ] **Test: Manual verification**
  - Generate test cases
  - Verify no JSON parse errors
  - Verify fallback sanitization works
