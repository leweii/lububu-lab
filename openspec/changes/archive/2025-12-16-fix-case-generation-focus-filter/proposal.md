# Fix Case Generation Focus Filter

## Summary

When users select a specific test focus (e.g., "Positive Tests") in the Case Generator, the system should only return test cases of that category. Currently, the LLM may still generate mixed categories because the prompt only suggests focusing on a type rather than enforcing it.

## Problem Statement

Current behavior:
1. User selects "Positive Tests" as the focus
2. The prompt says "请重点关注 **positive** 类型的测试用例" (soft suggestion)
3. LLM generates a mix of positive, boundary, negative test cases
4. All generated cases are returned to user

Expected behavior:
1. User selects "Positive Tests" as the focus
2. Only positive test cases are returned

## Proposed Solution

Two-pronged approach for reliability:

1. **Strengthen the prompt** - Change the focus instruction from a soft suggestion to a strict requirement:
   - Old: "请重点关注 **{{focus}}** 类型的测试用例"
   - New: "**所有**测试用例的 category 必须为 **{{focus}}**，不要生成其他类型的用例"

2. **Filter results** - After LLM generation, filter out any test cases whose category doesn't match the selected focus (as a safety net)

## Scope

**In Scope:**
- Update prompt template to make focus a strict requirement
- Add post-generation filtering in case-generator.ts when focus is specified

**Out of Scope:**
- Changes to UI or focus options

## Impact

- **Files Modified:** 2 (`prompts.ts`, `case-generator.ts`)
- **Risk:** Low - only affects test case generation filtering
- **Behavior Change:** When focus is selected, only matching categories are returned
