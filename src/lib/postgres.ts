import pg from 'pg';
import fs from 'fs';
import path from 'path';

let pool: pg.Pool | null = null;
let resolvedConfig: pg.PoolConfig | null = null;

/**
 * Probes for a valid local PostgreSQL connection.
 */
async function probeConnection(): Promise<pg.PoolConfig | null> {
  const optionsToTest: { name: string; config: pg.PoolConfig }[] = [];

  const databases = ['postgres', 'fieldforce'];
  for (const db of databases) {
    optionsToTest.push({
      name: `Peer Auth / Local socket (database: ${db})`,
      config: {
        database: db,
        connectionTimeoutMillis: 1000
      }
    });
  }

  const hosts = ['localhost'];
  const users = ['postgres'];
  const passwords = ['2484'];

  for (const host of hosts) {
    for (const db of databases) {
      for (const user of users) {
        for (const pass of passwords) {
          optionsToTest.push({
            name: `Local TCP (Host: ${host}, DB: ${db}, User: ${user || 'default'}, Pass: ${pass ? 'yes' : 'no'})`,
            config: {
              host,
              database: db,
              user: user || undefined,
              password: pass || undefined,
              port: 5432,
              connectionTimeoutMillis: 1000,
              ssl: false 
            }
          });
        }
      }
    }
  }

  for (const option of optionsToTest) {
    let testPool: pg.Pool | null = null;
    let client: pg.PoolClient | null = null;
    try {
      testPool = new pg.Pool(option.config);
      client = await testPool.connect();
      await client.query('SELECT 1;');
      client.release();
      await testPool.end().catch(() => {});
      return option.config;
    } catch (err: any) {
      if (client) client.release();
      if (testPool) await testPool.end().catch(() => {});
    }
  }

  return null;
}

export function getDbPool(): pg.Pool {
  if (pool) return pool;
  return new pg.Pool({ 
    host: 'localhost', 
    database: 'postgres', 
    user: 'postgres', 
    password: '2484',
    ssl: false 
  });
}

export async function query(text: string, params?: any[]) {
  const activePool = getDbPool();
  return activePool.query(text, params);
}

/**
 * Automatically initializes database tables using schema.sql after verifying active local DB connection.
 */
export async function initializeDatabaseSchema() {
  try {
    console.log('[DB] Scanning for active local PostgreSQL connection...');
    
    const activeConfig = await probeConnection();
    if (!activeConfig) {
      throw new Error('All local PostgreSQL connection attempts failed. Please ensure Postgres is running locally.');
    }

    resolvedConfig = activeConfig;
    pool = new pg.Pool(resolvedConfig);

    pool.on('error', (err) => {
      console.error('[DB] Unexpected error on idle client', err);
    });

    const client = await pool.connect();
    console.log(`[DB] Successfully connected to local PostgreSQL! Active DB: ${resolvedConfig.database || 'default'}`);

    try {
      // Self-healing: Check if 'password' column exists in 'users' table
      const userColCheck = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'password';
      `);

      if (userColCheck.rows.length === 0) {
        console.log('[DB] Missing "password" column in "users" table. Adding it now...');
        await client.query('ALTER TABLE users ADD COLUMN password TEXT;');
      }

      // Self-healing: Check if 'distributor' column exists in 'orders' table
      const orderColCheck = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'orders' AND column_name = 'distributor';
      `);

      if (orderColCheck.rows.length === 0) {
        console.log('[DB] Missing "distributor" column in "orders" table. Adding it now...');
        await client.query('ALTER TABLE orders ADD COLUMN distributor TEXT;');
      }

      const tableColumnChecks = [
        {
          table: 'users',
          column: 'flag_status',
          alter: `ALTER TABLE users ADD COLUMN flag_status CHAR(1) DEFAULT '1' CHECK (flag_status IN ('0','1'));`
        },
        {
          table: 'users',
          column: 'created_by',
          alter: `ALTER TABLE users ADD COLUMN created_by TEXT;`
        },
        {
          table: 'users',
          column: 'updated_by',
          alter: `ALTER TABLE users ADD COLUMN updated_by TEXT;`
        },
        {
          table: 'users',
          column: 'deleted_by',
          alter: `ALTER TABLE users ADD COLUMN deleted_by TEXT;`
        },
        {
          table: 'users',
          column: 'deleted_at',
          alter: `ALTER TABLE users ADD COLUMN deleted_at TIMESTAMPTZ;`
        },
        {
          table: 'shops',
          column: 'flag_status',
          alter: `ALTER TABLE shops ADD COLUMN flag_status CHAR(1) DEFAULT '1' CHECK (flag_status IN ('0','1'));`
        },
        {
          table: 'shops',
          column: 'created_by',
          alter: `ALTER TABLE shops ADD COLUMN created_by TEXT;`
        },
        {
          table: 'shops',
          column: 'updated_by',
          alter: `ALTER TABLE shops ADD COLUMN updated_by TEXT;`
        },
        {
          table: 'shops',
          column: 'deleted_by',
          alter: `ALTER TABLE shops ADD COLUMN deleted_by TEXT;`
        },
        {
          table: 'shops',
          column: 'deleted_at',
          alter: `ALTER TABLE shops ADD COLUMN deleted_at TIMESTAMPTZ;`
        },
        {
          table: 'shops',
          column: 'updated_at',
          alter: `ALTER TABLE shops ADD COLUMN updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;`
        },
        {
          table: 'attendance',
          column: 'flag_status',
          alter: `ALTER TABLE attendance ADD COLUMN flag_status CHAR(1) DEFAULT '1' CHECK (flag_status IN ('0','1'));`
        },
        {
          table: 'attendance',
          column: 'created_by',
          alter: `ALTER TABLE attendance ADD COLUMN created_by TEXT;`
        },
        {
          table: 'attendance',
          column: 'updated_by',
          alter: `ALTER TABLE attendance ADD COLUMN updated_by TEXT;`
        },
        {
          table: 'attendance',
          column: 'deleted_by',
          alter: `ALTER TABLE attendance ADD COLUMN deleted_by TEXT;`
        },
        {
          table: 'attendance',
          column: 'deleted_at',
          alter: `ALTER TABLE attendance ADD COLUMN deleted_at TIMESTAMPTZ;`
        },
        {
          table: 'attendance',
          column: 'updated_at',
          alter: `ALTER TABLE attendance ADD COLUMN updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;`
        },
        {
          table: 'attendance',
          column: 'created_at',
          alter: `ALTER TABLE attendance ADD COLUMN created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;`
        },
        {
          table: 'orders',
          column: 'flag_status',
          alter: `ALTER TABLE orders ADD COLUMN flag_status CHAR(1) DEFAULT '1' CHECK (flag_status IN ('0','1'));`
        },
        {
          table: 'orders',
          column: 'created_by',
          alter: `ALTER TABLE orders ADD COLUMN created_by TEXT;`
        },
        {
          table: 'orders',
          column: 'updated_by',
          alter: `ALTER TABLE orders ADD COLUMN updated_by TEXT;`
        },
        {
          table: 'orders',
          column: 'deleted_by',
          alter: `ALTER TABLE orders ADD COLUMN deleted_by TEXT;`
        },
        {
          table: 'orders',
          column: 'deleted_at',
          alter: `ALTER TABLE orders ADD COLUMN deleted_at TIMESTAMPTZ;`
        },
        {
          table: 'orders',
          column: 'updated_at',
          alter: `ALTER TABLE orders ADD COLUMN updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;`
        },
        {
          table: 'orders',
          column: 'created_at',
          alter: `ALTER TABLE orders ADD COLUMN created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;`
        }
      ];

      for (const { table, column, alter } of tableColumnChecks) {
        const tableExists = await client.query(
          `SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = $1) AS exists`,
          [table]
        );

        if (!tableExists.rows[0]?.exists) {
          continue;
        }

        const colCheck = await client.query(
          `SELECT column_name FROM information_schema.columns WHERE table_name = $1 AND column_name = $2`,
          [table, column]
        );

        if (colCheck.rows.length === 0) {
          console.log(`[DB] Missing "${column}" column in "${table}" table. Adding it now...`);
          await client.query(alter);

          if (table === 'users' && column === 'flag_status') {
            const statusExists = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'status';`);
            if (statusExists.rows.length > 0) {
              await client.query(`UPDATE users SET flag_status = CASE WHEN status = 'active' THEN '1' ELSE '0' END;`);
            }
          }

          if (table === 'shops' && column === 'flag_status') {
            const statusExists = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'shops' AND column_name = 'status';`);
            if (statusExists.rows.length > 0) {
              await client.query(`UPDATE shops SET flag_status = CASE WHEN status = 'approved' THEN '1' ELSE '0' END;`);
            }
          }

          if (table === 'orders' && column === 'created_at') {
            const timestampExists = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'timestamp';`);
            if (timestampExists.rows.length > 0) {
              await client.query(`UPDATE orders SET created_at = timestamp WHERE created_at IS NULL;`);
            }
          }
        }
      }

      // Repair legacy users_audit audit column if present as user_id
      const auditColumnCheck = await client.query(
        `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users_audit' AND column_name = 'users_id'`
      );
      if (auditColumnCheck.rows.length === 0) {
        const legacyAuditColumn = await client.query(
          `SELECT column_name FROM information_schema.columns WHERE table_name = 'users_audit' AND column_name = 'user_id'`
        );
        if (legacyAuditColumn.rows.length > 0) {
          console.log('[DB] Renaming legacy users_audit.user_id to users_audit.users_id');
          await client.query(`ALTER TABLE users_audit RENAME COLUMN user_id TO users_id;`);
        }
      } else if (auditColumnCheck.rows[0]?.data_type === 'uuid') {
        console.log('[DB] Altering users_audit.users_id type from UUID to TEXT');
        await client.query(`ALTER TABLE users_audit ALTER COLUMN users_id TYPE TEXT`);
      }

      const schemaPath = path.join(process.cwd(), 'schema.sql');
      if (fs.existsSync(schemaPath)) {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        await client.query(schemaSql);
        console.log('[DB] Local PostgreSQL schema applied successfully!');
      }
    } finally {
      client.release();
    }
  } catch (err: any) {
    console.error('[DB] Error during local PostgreSQL initialization:', err.message);
  }
}