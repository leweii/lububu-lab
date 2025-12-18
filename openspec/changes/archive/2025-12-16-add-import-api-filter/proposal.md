# Add Import API Filter

## Summary

Add a search/filter input to the Import API Definition modal's selection page, allowing users to quickly find APIs by endpoint path or name when importing from large OpenAPI specifications.

## Problem Statement

When importing APIs from an OpenAPI specification file, users are presented with a table of all parsed APIs. For large specifications with many endpoints (e.g., 50+), finding specific APIs to import requires scrolling through the entire list. This is time-consuming and error-prone.

## Proposed Solution

Add a search input field above the API selection table that filters the displayed APIs in real-time. The filter will match against:
- API name
- Endpoint path
- HTTP method

This follows the existing pattern used in `FolderTreePanel.tsx` and other list components in the codebase.

## User Experience

1. User imports an OpenAPI file
2. Modal shows parsed APIs in a table
3. User types in the search input (e.g., "user" or "/api/v1")
4. Table instantly filters to show only matching APIs
5. User can select from filtered results
6. Clearing the search shows all APIs again

## Scope

**In Scope:**
- Search input with clear button above the API selection table
- Client-side filtering (no backend changes needed)
- Filter matches name, endpoint, and method (case-insensitive)
- i18n support for placeholder text

**Out of Scope:**
- Advanced filtering (by category, method dropdown, etc.)
- Persistent filter state
- Server-side filtering

## Impact

- **Files Modified:** 1 (`app/src/renderer/components/api/ImportModal.tsx`)
- **i18n:** 1 new translation key
- **Risk:** Low - isolated UI change with no backend impact
