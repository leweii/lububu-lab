import type { Database as SqlJsDatabase } from 'sql.js'

interface Migration {
  version: number
  name: string
  up: (db: SqlJsDatabase) => void
}

const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    up: (db) => {
      db.run(`
        -- Migration tracking
        CREATE TABLE IF NOT EXISTS migrations (
          version INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          applied_at INTEGER NOT NULL
        )
      `)

      db.run(`
        -- Application settings
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT,
          updated_at INTEGER NOT NULL
        )
      `)

      db.run(`
        -- Skills definitions
        CREATE TABLE IF NOT EXISTS skills (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          category TEXT,
          definition TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `)

      db.run(`
        -- Test cases
        CREATE TABLE IF NOT EXISTS test_cases (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          steps TEXT NOT NULL,
          tags TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `)

      db.run(`
        -- Execution records
        CREATE TABLE IF NOT EXISTS executions (
          id TEXT PRIMARY KEY,
          test_case_id TEXT NOT NULL,
          environment TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          result TEXT,
          started_at INTEGER NOT NULL,
          finished_at INTEGER,
          FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
        )
      `)

      // Indexes
      db.run(`CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category)`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_executions_test_case ON executions(test_case_id)`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_executions_status ON executions(status)`)
    },
  },
  {
    version: 2,
    name: 'add_agent_tables',
    up: (db) => {
      // Agent会话表
      db.run(`
        CREATE TABLE IF NOT EXISTS agent_sessions (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `)

      // Agent消息表
      db.run(`
        CREATE TABLE IF NOT EXISTS agent_messages (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL,
          role TEXT NOT NULL,
          type TEXT NOT NULL,
          content TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          FOREIGN KEY (session_id) REFERENCES agent_sessions(id) ON DELETE CASCADE
        )
      `)

      // Agent执行上下文表
      db.run(`
        CREATE TABLE IF NOT EXISTS agent_contexts (
          session_id TEXT PRIMARY KEY,
          context TEXT NOT NULL,
          updated_at INTEGER NOT NULL,
          FOREIGN KEY (session_id) REFERENCES agent_sessions(id) ON DELETE CASCADE
        )
      `)

      // 索引
      db.run(`CREATE INDEX IF NOT EXISTS idx_agent_messages_session ON agent_messages(session_id)`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_agent_sessions_updated ON agent_sessions(updated_at DESC)`)
    },
  },
  {
    version: 3,
    name: 'rename_skills_to_apis',
    up: (db) => {
      // Rename skills table to apis
      db.run(`ALTER TABLE skills RENAME TO apis`)

      // Update index name
      db.run(`DROP INDEX IF EXISTS idx_skills_category`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_apis_category ON apis(category)`)
    },
  },
  {
    version: 4,
    name: 'add_folders_and_folder_id',
    up: (db) => {
      // Create folders table for test case organization
      db.run(`
        CREATE TABLE IF NOT EXISTS folders (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          parent_id TEXT,
          position INTEGER DEFAULT 0,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE CASCADE
        )
      `)

      // Add folder_id column to test_cases table
      db.run(`ALTER TABLE test_cases ADD COLUMN folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL`)

      // Indexes for efficient folder queries
      db.run(`CREATE INDEX IF NOT EXISTS idx_folders_parent ON folders(parent_id)`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_test_cases_folder ON test_cases(folder_id)`)
    },
  },
  {
    version: 5,
    name: 'add_execute_plans',
    up: (db) => {
      // Create execute_plans table
      db.run(`
        CREATE TABLE IF NOT EXISTS execute_plans (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          folder_id TEXT NOT NULL,
          folder_name TEXT NOT NULL,
          test_case_ids TEXT NOT NULL,
          repeat_count INTEGER DEFAULT 1,
          mode TEXT DEFAULT 'sequential',
          concurrency INTEGER DEFAULT 3,
          status TEXT DEFAULT 'pending',
          progress TEXT,
          created_at INTEGER NOT NULL,
          started_at INTEGER,
          finished_at INTEGER,
          FOREIGN KEY (folder_id) REFERENCES folders(id)
        )
      `)

      // Create execute_plan_results table
      db.run(`
        CREATE TABLE IF NOT EXISTS execute_plan_results (
          id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL,
          execution_id TEXT NOT NULL,
          test_case_id TEXT NOT NULL,
          test_case_name TEXT NOT NULL,
          iteration INTEGER DEFAULT 1,
          status TEXT NOT NULL,
          duration INTEGER NOT NULL,
          error TEXT,
          FOREIGN KEY (plan_id) REFERENCES execute_plans(id) ON DELETE CASCADE,
          FOREIGN KEY (execution_id) REFERENCES executions(id),
          FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
        )
      `)

      // Add plan_id column to executions table
      db.run(`ALTER TABLE executions ADD COLUMN plan_id TEXT REFERENCES execute_plans(id)`)

      // Indexes for execute plans
      db.run(`CREATE INDEX IF NOT EXISTS idx_execute_plans_folder ON execute_plans(folder_id)`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_execute_plans_status ON execute_plans(status)`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_execute_plan_results_plan ON execute_plan_results(plan_id)`)
      db.run(`CREATE INDEX IF NOT EXISTS idx_executions_plan ON executions(plan_id)`)
    },
  },
  {
    version: 6,
    name: 'add_api_examples',
    up: (db) => {
      // Add examples column to apis table for storing request/response examples from OpenAPI
      db.run(`ALTER TABLE apis ADD COLUMN examples TEXT`)
    },
  },
  {
    version: 7,
    name: 'add_api_schemas',
    up: (db) => {
      // Add schemas column to apis table for storing request/response JSON schemas from OpenAPI
      db.run(`ALTER TABLE apis ADD COLUMN schemas TEXT`)
    },
  },
  {
    version: 8,
    name: 'add_api_schema_names',
    up: (db) => {
      // Add schema_names column to apis table for storing schema names from $ref
      db.run(`ALTER TABLE apis ADD COLUMN schema_names TEXT`)
    },
  },
]

export function runMigrations(db: SqlJsDatabase): void {
  // Ensure migrations table exists first
  db.run(`
    CREATE TABLE IF NOT EXISTS migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    )
  `)

  // Get current version
  const result = db.exec('SELECT MAX(version) as version FROM migrations')
  const currentVersion = (result[0]?.values[0]?.[0] as number) ?? 0

  // Run pending migrations
  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      console.log(`Running migration ${migration.version}: ${migration.name}`)

      migration.up(db)

      db.run(
        'INSERT INTO migrations (version, name, applied_at) VALUES (?, ?, ?)',
        [migration.version, migration.name, Date.now()]
      )

      console.log(`Migration ${migration.version} completed`)
    }
  }
}
