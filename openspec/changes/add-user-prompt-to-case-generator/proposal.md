# Change: Add User Prompt to Case Generator

## Why
Currently the test case generator only allows users to select API, count, and test focus (positive/negative/boundary). Users cannot describe specific scenarios or requirements they want the AI to focus on when generating test cases.

The backend already supports a `context` field in `CaseGenerationOptions` that gets injected into the LLM prompt, but this is not exposed in the UI.

## What Changes
- Add a text input field to the Case Generator Modal where users can describe what kind of test cases they want
- Pass this user prompt as the `context` parameter to the generation API
- The LLM will use this context to guide test case generation

## Impact
- Affected specs: `case-generation`
- Affected code:
  - `app/src/renderer/components/testcase/CaseGeneratorModal.tsx` - Add text input for user prompt
  - `app/src/renderer/stores/useTestCaseStore.ts` - Pass context to API call
  - `app/src/renderer/i18n/locales/en.json` - Add i18n keys
  - `app/src/renderer/i18n/locales/zh.json` - Add i18n keys

## Examples of User Prompts
- "Focus on authentication edge cases"
- "Generate tests for pagination with different page sizes"
- "Test scenarios with concurrent user access"
- "Focus on error handling when database is unavailable"
