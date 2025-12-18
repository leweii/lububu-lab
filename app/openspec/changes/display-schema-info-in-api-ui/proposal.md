# Display Schema Info in API Library UI

## Summary

Display request/response schema names in the API Library listing (ApiCard) and detail pages (ApiDetailPanel), and add a modal/drawer to view the full request parameter schema definitions captured from OpenAPI imports.

## Problem

Currently, in the API Library:
1. API cards only show method, name, endpoint, and category
2. The detail panel shows parameters but not the schema type names (e.g., `BOBulkGetItemsRequest`)
3. There's no way to view the full JSON schema definitions that were captured during import
4. Users cannot see the complete structure of request/response objects

## Proposed Solution

### 1. Add Schema Names to API Card

Show request/response type names below the endpoint in ApiCard:
```
[POST] bulkGetItems
Get items in bulk
/api/items/bulk
Request: BOBulkGetItemsRequest | Response: BOBulkGetItemsResponse
[Items]
```

### 2. Add Schema Info to API Detail Panel

Add new sections to ApiDetailPanel:
- **Request Schema**: Show schema name and button to view full definition
- **Response Schema**: Show schema name and button to view full definition
- Both should display the JSON schema when clicked

### 3. Add Schema Viewer Modal

Create a new modal component to display:
- Full JSON schema structure (formatted, syntax highlighted)
- Property types, required fields, enums
- Nested object structures
- Collapsible tree view for complex schemas

### 4. Add Schema Tab to API Editor

Add a read-only "Schema" tab in the API Editor modal showing:
- Request schema (if present)
- Response schemas (if present)
- Note: These are captured from OpenAPI import and are read-only

## Scope

### In Scope
- Display schema names in ApiCard
- Display schema info in ApiDetailPanel
- Create SchemaViewerModal component
- Add Schema tab to ApiEditorModal (read-only)

### Out of Scope
- Editing schemas (they come from OpenAPI imports)
- Schema validation
- Manual schema creation

## Acceptance Criteria

- [x] ApiCard shows request/response schema names when available
- [x] ApiDetailPanel shows request/response schema names
- [x] ApiDetailPanel has "View Schema" buttons that open schema viewer
- [x] SchemaViewerModal displays formatted JSON schema
- [x] ApiEditorModal has read-only Schema tab
- [x] All components handle missing schemas gracefully (show "-" or hide section)

## Questions

None - straightforward UI enhancement using existing schema data.
