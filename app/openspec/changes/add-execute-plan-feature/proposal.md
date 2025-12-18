# Execute Plan Feature

## Status: Deployed

Implemented and deployed December 2024.

## Summary

Add the ability to execute all test cases within a folder with configurable repeat count, execution mode (sequential/parallel), and real-time progress tracking.

## Motivation

Users need to batch execute test cases for regression testing, stress testing, or validation across multiple scenarios. This feature enables:
- Executing all test cases in a folder hierarchy
- Repeating executions multiple times for reliability testing
- Running tests in parallel for faster execution
- Tracking progress in real-time with pass/fail statistics

## Detailed Design

### Data Model

**ExecutePlan** - Represents a batch execution configuration and state:
- `id`: Unique identifier
- `name`: Plan name (auto-generated or user-provided)
- `folderId`: Target folder containing test cases
- `folderName`: Display name of the folder
- `testCaseIds`: Array of test case IDs to execute
- `repeatCount`: Number of times to repeat each test case
- `mode`: 'sequential' | 'parallel'
- `concurrency`: Max parallel executions (for parallel mode)
- `status`: 'pending' | 'running' | 'completed' | 'cancelled'
- `progress`: Real-time progress tracking object
- `createdAt`, `startedAt`, `finishedAt`: Timestamps

**ExecutePlanResult** - Individual test execution result:
- `id`: Unique identifier
- `planId`: Parent plan reference
- `executionId`: Link to full execution details
- `testCaseId`, `testCaseName`: Test case reference
- `iteration`: Which repeat iteration (1-based)
- `status`: 'passed' | 'failed'
- `duration`: Execution time in ms
- `error`: Error message if failed

### User Flow

1. User right-clicks a folder in the test case tree
2. Selects "Execute All" from context menu
3. Modal opens with configuration options:
   - Repeat count (default: 1)
   - Execution mode (sequential/parallel)
   - Concurrency limit (for parallel mode)
4. User clicks "Start" to begin execution
5. Progress modal shows real-time updates:
   - Progress bar with percentage
   - Pass/fail/running counts
   - Cancel button to abort
6. On completion, user can view results in Executions page

### Architecture

- **Repository**: `execute-plan-repository.ts` - CRUD operations for plans and results
- **Service**: `execute-plan-service.ts` - Execution orchestration with progress events
- **IPC Handlers**: `execute-plan-handlers.ts` - Bridge between renderer and main process
- **UI Components**:
  - `ExecutePlanModal.tsx` - Configuration dialog
  - `ExecutePlanProgress.tsx` - Real-time progress display
  - `ExecutionPlanList.tsx` - History list in Executions page
  - `ExecutionDetailPanel.tsx` - Detailed results view

## Acceptance Criteria

- [x] User can execute all test cases in a folder
- [x] User can configure repeat count (1-100)
- [x] User can choose sequential or parallel execution
- [x] Progress updates in real-time during execution
- [x] User can cancel a running execution
- [x] Results are persisted and viewable in Executions page
- [x] Failed test results include error messages
