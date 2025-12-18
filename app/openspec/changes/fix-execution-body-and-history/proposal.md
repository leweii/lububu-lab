# Fix Test Case Execution Body and History Recording

## Summary

Fix two issues with test case execution:
1. HTTP PUT requests fail with "body is missing" error even when body is defined
2. Execution history not showing records after test run

## Problem Analysis

### Issue 1: Body Not Being Sent

**Symptoms:**
- Error: `INVALID_HTTP_REQUEST: body is missing or unsupported content type, method=PUT, contentType=application/json`
- Happens on PUT request to `/bo/item/bulk-get` with body `{"item_numbers":["8803278"]}`

**Root Cause (in `execution-engine.ts`):**
The body building logic (lines 307-343) requires:
1. API definition must have parameters with `in: 'body'`
2. Test case step parameters must match those parameter names

Potential issues:
- Array parameters may be incorrectly serialized
- Parameter name mismatch between API definition and test case
- Content-Length header not set (some servers require it)

**Code path:**
```
test case step.parameters → interpolateParameters() → body build logic → sendRequest()
```

### Issue 2: Execution History Not Recorded

**Symptoms:**
- After running a test case, no execution record appears in history

**Potential Causes:**
1. Exception thrown before `executionRepository.create()` completes
2. Exception thrown before `executionRepository.updateResult()` is called
3. UI not refreshing or looking at wrong location
4. Database transaction not committed

## Proposed Fixes

### Fix 1: Improve Body Handling

1. **Add Content-Length header** in `http-client.ts`:
   ```typescript
   if (options.body) {
     requestOptions.headers['Content-Length'] = Buffer.byteLength(options.body)
   }
   ```

2. **Handle direct body parameter** - Allow test case to specify body directly without API parameter mapping

3. **Add debug logging** for body construction to trace issues

### Fix 2: Ensure Execution Recording

1. **Wrap execution in try-finally** to ensure record is saved even on error
2. **Add error status** if execution fails before completion
3. **Verify database writes** with immediate read-back

### Fix 3: Verify UI Display

1. Check if execution history component fetches correct data
2. Ensure refresh after execution completes

## Acceptance Criteria

- [ ] PUT request with JSON body succeeds (no "body missing" error)
- [ ] Execution record is saved even when request fails
- [ ] Execution history shows records after test run
- [ ] Error details are captured in execution record

## Investigation Needed

Before implementing, verify:
1. How is the API parameter `item_numbers` defined? (`in: 'body'`?)
2. Where is user looking for execution history? (Test case detail? Executions page?)
