# Capture API Request/Response Schemas

## Summary

Capture complete JSON schema definitions for request body and response objects from OpenAPI imports and pass them to the LLM as context during test case generation. This provides the LLM with full structural information (types, enums, required fields, nested objects) to generate more accurate and comprehensive test cases.

## Problem

Currently, when generating test cases:
1. OpenAPI specs contain detailed schema definitions for request/response objects (e.g., `BOBulkGetItemsRequest`, `BOBulkGetItemVersionsResponse`)
2. These schemas include important information: property types, enums, required fields, nested object structures
3. Only basic parameter information is passed to the LLM
4. The LLM lacks full context about complex nested structures and constraints
5. Generated test cases may miss edge cases related to object structure and type constraints

## Proposed Solution

### 1. Capture Schemas During Import

Extend the OpenAPI 3.0 parser to extract and resolve:
- **Request body schema**: From `requestBody.content.*.schema` with `$ref` resolution
- **Response schemas**: From `responses.*.content.*.schema` with `$ref` resolution
- **Nested schemas**: Recursively resolve all `$ref` references to inline definitions

### 2. Store Schemas in Database

Add a `schemas` field to the `apis` table to store JSON with:
```json
{
  "request": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "contextId": { "type": "string" },
            "itemId": { "type": "string" }
          },
          "required": ["contextId", "itemId"]
        }
      }
    },
    "required": ["items"]
  },
  "responses": {
    "200": {
      "type": "object",
      "properties": {
        "items": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "item": { "$ref": "#/components/schemas/BOItem" },
              "success": { "type": "boolean" },
              "error": { "type": "string" }
            }
          }
        }
      }
    }
  }
}
```

### 3. Pass Schemas to LLM During Test Case Generation

Update the test case generation prompts to include:
- Full request body schema as structural reference
- Response schemas to understand expected output structure
- Schema information helps LLM generate tests for:
  - Required vs optional fields
  - Array bounds and types
  - Nested object validation
  - Enum value coverage

## Scope

### In Scope
- OpenAPI 3.0 schema extraction with `$ref` resolution
- Database schema update (new `schemas` column on apis table)
- Type definition updates (ApiSchemas interface)
- Prompt enhancement for case generator with schema context

### Out of Scope
- Swagger 2.0 schema extraction (can be added later)
- Schema validation during test execution
- UI for viewing/editing schemas

## Acceptance Criteria

- [x] OpenAPI imports capture request body schemas with resolved `$ref`
- [x] OpenAPI imports capture response schemas with resolved `$ref`
- [x] Schemas stored in apis table as JSON
- [x] Test case generation prompt includes schema definitions as context
- [x] LLM uses schema info to generate tests covering type constraints
- [x] Existing imports without schemas continue to work

## Questions

None - builds on the existing examples capture pattern.
