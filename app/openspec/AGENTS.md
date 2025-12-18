# OpenSpec Agent Instructions

## Overview

OpenSpec manages feature proposals, implementation tasks, and specifications for this project.

## Directory Structure

```
openspec/
├── AGENTS.md           # This file - instructions for AI agents
└── changes/            # Feature change proposals
    └── <change-id>/
        ├── proposal.md # Feature proposal and acceptance criteria
        ├── tasks.md    # Implementation task checklist
        └── specs/      # Detailed specifications
            └── <spec-name>/
                └── spec.md
```

## Change Lifecycle

1. **Proposal** - Create `proposal.md` with summary, motivation, design, and acceptance criteria
2. **Tasks** - Break down into implementable tasks in `tasks.md`
3. **Implementation** - Work through tasks, marking `[x]` as completed
4. **Deployed** - Add "Status: Deployed" to proposal when complete

## Slash Commands

- `/openspec:proposal <id>` - Create a new change proposal
- `/openspec:apply <id>` - Implement a change proposal
- `/openspec:archive <id>` - Archive a deployed change

## Status Values

- **Draft** - Proposal in progress
- **Approved** - Ready for implementation
- **In Progress** - Being implemented
- **Deployed** - Fully implemented and released
- **Archived** - Moved to archive after deployment

## Task Format

```markdown
- [ ] **Task N: Title**
  - Description of work
  - File: `path/to/file.ts`

- [x] **Task N: Title** (completed)
  - Description of work
  - File: `path/to/file.ts`
```

## Best Practices

1. Keep proposals focused on a single feature
2. Break tasks into small, verifiable units
3. Update task status immediately after completion
4. Include file paths for traceability
5. Document API changes in spec.md
