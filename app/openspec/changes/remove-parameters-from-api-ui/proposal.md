# Remove Parameters from API Library UI

## Summary

Remove the "Parameters" section from the API Library detail panel and the "Parameters" tab from the API Editor modal. The full JSON schemas captured from OpenAPI imports now provide complete request structure information, making the simplified parameters list redundant.

## Problem

Currently, the API Library UI shows two different representations of request data:

1. **Parameters** - A simplified table showing parameter name, type, location (path/query/header/body), required flag, and description
2. **Schemas** - The full JSON schema definition from OpenAPI imports (recently added)

This creates:
- **Redundancy**: Both sections describe the same request structure
- **Inconsistency**: Schemas have more detail than the parameters table
- **Maintenance overhead**: Two data structures to maintain for the same information
- **UI clutter**: Extra sections that don't add value when schemas are available

## Proposed Solution

Remove the Parameters UI from:

1. **ApiDetailPanel** - Remove the "Parameters" section (table with columns: name, type, location, required, description)
2. **ApiEditorModal** - Remove the "Parameters" tab (editable table for managing parameters)

The JSON Schema viewer (added in `display-schema-info-in-api-ui`) provides a more complete and accurate view of request structure.

## Scope

### In Scope
- Remove Parameters table from ApiDetailPanel
- Remove Parameters tab from ApiEditorModal
- Remove related parameter editing functions from ApiEditorModal
- Clean up unused imports

### Out of Scope
- Removing `parameters` field from database/types (still used internally by parsers and other services)
- Modifying the OpenAPI parser
- Changing how parameters are stored

## Acceptance Criteria

- [ ] ApiDetailPanel no longer shows "Parameters" section
- [ ] ApiEditorModal no longer has "Parameters" tab
- [ ] TypeScript compilation passes
- [ ] No broken imports or unused code warnings in modified files

## Questions

None - straightforward UI removal.
