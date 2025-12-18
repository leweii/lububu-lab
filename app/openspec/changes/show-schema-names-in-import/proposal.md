# Show Schema Names in Import Preview

## Summary

Display the request and response schema names (e.g., `BOBulkGetItemsRequest`, `BOBulkGetItemVersionsResponse`) in the API Import modal's review step. This helps users understand the data structures associated with each API before importing.

## Problem

Currently, when importing an OpenAPI spec:
1. The import modal shows API name, method, endpoint, and category
2. The schema information (request/response types) is captured internally but not displayed
3. Users cannot see which request/response models each API uses
4. This makes it harder to verify the import is capturing the right information

## Proposed Solution

### 1. Capture Schema Names During Parsing

Extend the parser to preserve the original `$ref` schema names:
- **Request schema name**: From `requestBody.content.*.schema.$ref` (e.g., "BOBulkGetItemsRequest")
- **Response schema name**: From `responses.*.content.*.schema.$ref` (e.g., "BOBulkGetItemVersionsResponse")

### 2. Add Schema Names to ApiSkeleton Type

Add optional `schemaNames` field to track the original schema references:
```typescript
interface ApiSkeleton {
  // ... existing fields
  schemaNames?: {
    request?: string  // e.g., "BOBulkGetItemsRequest"
    responses?: Record<string, string>  // e.g., { "200": "BOBulkGetItemVersionsResponse" }
  }
}
```

### 3. Display Schema Names in Import Modal

Add new columns or expandable rows to show:
- Request type name (if present)
- Response type name for success codes (if present)

Example display in table:
| Method | Name | Endpoint | Request | Response |
|--------|------|----------|---------|----------|
| POST | bulkGetItems | /items/bulk | BOBulkGetItemsRequest | BOBulkGetItemsResponse |

## Scope

### In Scope
- Parse and preserve `$ref` schema names during OpenAPI import
- Add `schemaNames` field to `ApiSkeleton` type
- Update Import Modal UI to display schema names
- Store schema names in database

### Out of Scope
- Displaying full schema structure in import modal (already available via schemas field)
- Schema validation or editing
- Swagger 2.0 support

## Acceptance Criteria

- [x] OpenAPI parser captures request body schema name from `$ref`
- [x] OpenAPI parser captures response schema names from `$ref`
- [x] Schema names stored in `ApiSkeleton.schemaNames`
- [x] Import modal displays request/response schema names in review table
- [x] APIs without schema refs show "-" or are handled gracefully

## Questions

None - straightforward UI enhancement building on existing schema capture.
