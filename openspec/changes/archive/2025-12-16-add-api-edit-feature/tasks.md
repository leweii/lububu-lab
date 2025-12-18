# Tasks: Add API Edit Feature

## Implementation Tasks

- [x] **Task 1: Add i18n keys for API editor**
  - Add `apiEditor` namespace to `en.json` and `zh.json`
  - Keys for form labels, validation messages, success/error messages

- [x] **Task 2: Create ApiEditorModal component**
  - Create `app/src/renderer/components/api/ApiEditorModal.tsx`
  - Form with tabs or sections:
    - Basic Info: name, description, category
    - API Config: method, endpoint, headers
    - Parameters: dynamic list with add/edit/delete
    - Response: successCodes, keyFields
  - Form validation with Ant Design Form
  - Loading state during save

- [x] **Task 3: Integrate ApiEditorModal in ApisPage**
  - Import ApiEditorModal
  - Add state for edit modal visibility
  - Update handleEditApi to open modal instead of showing message
  - Handle save callback

- [x] **Task 4: Export ApiEditorModal from index**
  - Add export to `components/api/index.ts`

## Validation

- [x] **Test: TypeScript compilation**
  - Run `npm run typecheck` - no new errors in modified files

- [ ] **Test: Manual verification**
  - Click edit button in API list
  - Verify modal opens with API data pre-filled
  - Edit fields and save
  - Verify changes persist
