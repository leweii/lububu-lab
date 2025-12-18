# Execute Plan Specification

## Overview

The Execute Plan feature enables batch execution of test cases within a folder with configurable options for repeat count, execution mode, and real-time progress tracking.

## Status: Deployed

Implemented and deployed as of December 2024.

## API Reference

### Types

```typescript
// Execute plan status
type ExecutePlanStatus = 'pending' | 'running' | 'completed' | 'cancelled'

// Progress tracking
interface ExecutePlanProgress {
  total: number      // Total executions (testCases * repeatCount)
  completed: number
  passed: number
  failed: number
  running: number
}

// Plan definition
interface ExecutePlan {
  id: string
  name: string
  folderId: string
  folderName: string
  testCaseIds: string[]
  repeatCount: number
  mode: 'sequential' | 'parallel'
  concurrency: number
  status: ExecutePlanStatus
  progress: ExecutePlanProgress
  createdAt: number
  startedAt: number | null
  finishedAt: number | null
}

// Plan configuration (for creation)
interface ExecutePlanConfig {
  folderId: string
  name?: string
  repeatCount: number
  mode: 'sequential' | 'parallel'
  concurrency?: number
}

// Individual execution result
interface ExecutePlanResult {
  id: string
  planId: string
  executionId: string
  testCaseId: string
  testCaseName: string
  iteration: number
  status: 'passed' | 'failed'
  duration: number
  error?: string
}
```

### IPC API

```typescript
interface ExecutePlanIpcApi {
  create: (config: ExecutePlanConfig) => Promise<ExecutePlan>
  start: (planId: string, options: ExecutionOptions) => Promise<void>
  cancel: (planId: string) => Promise<void>
  get: (planId: string) => Promise<ExecutePlan | null>
  list: (options?: { limit?: number }) => Promise<ExecutePlan[]>
  delete: (planId: string) => Promise<boolean>
  getResults: (planId: string) => Promise<ExecutePlanResult[]>
  onProgress: (callback: (planId: string, progress: ExecutePlanProgress) => void) => () => void
  onCompleted: (callback: (planId: string, plan: ExecutePlan) => void) => () => void
}
```

## Database Schema

### execute_plans table

| Column | Type | Description |
|--------|------|-------------|
| id | TEXT PRIMARY KEY | Unique identifier |
| name | TEXT NOT NULL | Plan name |
| folder_id | TEXT NOT NULL | Target folder ID |
| folder_name | TEXT NOT NULL | Folder display name |
| test_case_ids | TEXT NOT NULL | JSON array of test case IDs |
| repeat_count | INTEGER NOT NULL | Number of repetitions |
| mode | TEXT NOT NULL | 'sequential' or 'parallel' |
| concurrency | INTEGER NOT NULL | Max parallel executions |
| status | TEXT NOT NULL | Plan status |
| progress | TEXT NOT NULL | JSON progress object |
| created_at | INTEGER NOT NULL | Creation timestamp |
| started_at | INTEGER | Execution start timestamp |
| finished_at | INTEGER | Completion timestamp |

### execute_plan_results table

| Column | Type | Description |
|--------|------|-------------|
| id | TEXT PRIMARY KEY | Unique identifier |
| plan_id | TEXT NOT NULL | Parent plan ID (FK) |
| execution_id | TEXT NOT NULL | Execution record ID |
| test_case_id | TEXT NOT NULL | Test case ID |
| test_case_name | TEXT NOT NULL | Test case name |
| iteration | INTEGER NOT NULL | Repeat iteration (1-based) |
| status | TEXT NOT NULL | 'passed' or 'failed' |
| duration | INTEGER NOT NULL | Execution time in ms |
| error | TEXT | Error message if failed |

## Components

### Backend
- `src/main/repositories/execute-plan-repository.ts` - Data access
- `src/main/services/execution/execute-plan-service.ts` - Execution orchestration
- `src/main/ipc/execute-plan-handlers.ts` - IPC communication

### Frontend
- `src/renderer/stores/useExecutePlanStore.ts` - State management
- `src/renderer/components/testcase/ExecutePlanModal.tsx` - Configuration UI
- `src/renderer/components/testcase/ExecutePlanProgress.tsx` - Progress display
- `src/renderer/components/execution/ExecutionPlanList.tsx` - History list
- `src/renderer/components/execution/ExecutionDetailPanel.tsx` - Result details

## User Interface

### Test Cases Page
- Right-click folder → "Execute All" opens ExecutePlanModal
- Configure repeat count (1-100), mode, concurrency
- Progress modal shows real-time updates during execution

### Executions Page
- Left sidebar: List of execution plans with status indicators
- Right panel: Selected plan details with results table
- Actions: Refresh, Delete
