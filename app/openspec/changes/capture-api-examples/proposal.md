# Capture API Request/Response Examples

## Summary

Capture request/response examples from OpenAPI imports and use them as context when generating test cases via LLM. This provides the LLM with realistic data examples to generate higher-quality, more relevant test cases.

## Problem

Currently, when generating test cases:
1. OpenAPI 3.0 spec may include `example` or `examples` fields in request body and response schemas
2. These examples are discarded during import
3. The LLM only receives parameter schema information, not actual data examples
4. Generated test cases may use unrealistic parameter values that don't match business context

## Proposed Solution

### 1. Capture Examples During Import

Extend the OpenAPI 3.0 parser to extract:
- **Request body examples**: From `requestBody.content.*.example` and `requestBody.content.*.examples`
- **Response examples**: From `responses.*.content.*.example` and `responses.*.content.*.examples`
- **Parameter examples**: From `parameters[].example`

### 2. Store Examples in Database

Add an `examples` field to the `apis` table to store JSON with:
```json
{
  "request": {
    "body": { ... },  // Example request body
    "parameters": { "param1": "example_value" }
  },
  "responses": {
    "200": { ... },  // Example successful response
    "400": { ... }   // Example error response
  }
}
```

### 3. Pass Examples to LLM During Test Case Generation

Update the test case generation prompts to include:
- Request body examples as reference data
- Response examples to help craft assertions
- Parameter examples for realistic test values

## Scope

### In Scope
- OpenAPI 3.0 example extraction
- Database schema update (new column on apis table)
- Type definition updates (ApiDefinition, ApiSkeleton)
- Prompt enhancement for case generator

### Out of Scope
- Swagger 2.0 example extraction (can be added later)
- Postman collection examples (already has different structure)
- Manual example entry UI (future enhancement)

## Acceptance Criteria

- [x] OpenAPI imports capture request body examples when present
- [x] OpenAPI imports capture response examples when present
- [x] Examples stored in apis table
- [x] Test case generation prompt includes examples as context
- [x] LLM uses examples to generate more realistic test parameters
- [x] Existing imports without examples continue to work

## Questions

None - the implementation is straightforward.
