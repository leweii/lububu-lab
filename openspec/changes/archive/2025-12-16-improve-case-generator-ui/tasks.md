# Tasks: Improve Case Generator UI

## Implementation Tasks

- [x] **Task 1: Add i18n keys for case generator**
  - Added keys to `en.json` and `zh.json`
  - Added `caseGenerator` namespace with all UI strings
  - Added `testCase.generate` and `testCase.importSuccess` keys

- [x] **Task 2: Update CaseGeneratorModal to use i18n**
  - Imported useTranslation hook
  - Replaced all hardcoded Chinese text with t() calls
  - Changed title from "模型用例裂变" to "用例裂变" (via i18n key `caseGenerator.title`)

- [x] **Task 3: Update generation count limits**
  - Changed max from 20 to 12 in InputNumber
  - Hint text now uses i18n key

- [x] **Task 4: Enlarge generate button icon in ApiDetailPanel**
  - Added `fontSize: 16` style to ThunderboltOutlined icon
  - Fixed i18n key from `testcase.generate` to `testCase.generate`

## Validation

- [x] **Test: TypeScript compilation**
  - `npm run typecheck` - only pre-existing unused variable warnings
  - `npm test` - all 106 tests pass
