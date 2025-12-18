# Remove Case Generator Parameter Validation

## Summary

Remove the parameter validation logic from the test case generator. Currently, the generator validates that LLM-generated parameters match the API definition schema (checking for unknown parameters, required parameters, and type correctness). This validation will be removed to allow more flexible test case generation.

## Problem Statement

The current case generator validates generated test case parameters against the API definition:
1. Rejects unknown parameters not defined in the API schema
2. Requires all mandatory parameters to be present (except for negative tests)
3. Validates parameter types match the schema
4. Retries generation up to 3 times if validation fails

This strict validation can be overly restrictive for testing scenarios where:
- Testers want to include extra parameters to test API robustness
- The API definition may be incomplete or outdated
- LLM creativity in test case generation is constrained

## Proposed Solution

Remove all parameter validation from the case generator:
1. Remove the `validateParameters` function
2. Remove the `validateGeneratedCases` function
3. Remove the retry loop that re-prompts LLM with validation errors
4. Remove validation-related prompt sections (validation errors feedback)

The generator will accept all LLM-generated test cases without parameter schema validation.

## Scope

**In Scope:**
- Remove `validateParameters()` function from case-generator.ts
- Remove `validateGeneratedCases()` function from case-generator.ts
- Remove validation retry loop in `generate()` method
- Remove `validationErrors` handling in prompts.ts
- Simplify prompt template to remove validation-related constraints

**Out of Scope:**
- JSON parsing validation (still needed to ensure valid JSON response)
- Test case structure validation (name, steps, etc.)

## Impact

- **Files Modified:** 2 (`case-generator.ts`, `prompts.ts`)
- **Risk:** Low - removes constraints, doesn't break existing functionality
- **Behavior Change:** Generated test cases may include parameters not in API definition
