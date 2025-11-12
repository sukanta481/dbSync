import mysql from 'mysql2/promise';

export async function testConnection(conn: {
  type: string;
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
}) {
  if (conn.type === 'mysql') {
    const config = {
      host: conn.host,
      port: parseInt(conn.port || '3306', 10),
      user: conn.username,
      password: conn.password,
      database: conn.database,
      connectTimeout: 10000, // Increased timeout for remote connections
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    };

    console.log('[MySQL Connection] Attempting to connect to:', {
      host: config.host,
      port: config.port,
      user: config.user,
      database: config.database,
    });

    try {
      const connection = await mysql.createConnection(config as any);
      console.log('[MySQL Connection] Connection established, testing ping...');
      await connection.ping();
      console.log('[MySQL Connection] Ping successful!');
      await connection.end();
      return { ok: true };
    } catch (e: any) {
      console.error('[MySQL Connection] Error:', {
        code: e.code,
        errno: e.errno,
        sqlState: e.sqlState,
        message: e.message,
      });
      
      // Provide more specific error messages
      let errorMessage = e.message;
      if (e.code === 'ER_ACCESS_DENIED_ERROR') {
        errorMessage = `Access denied for user '${conn.username}'. Please check your username and password.`;
      } else if (e.code === 'ECONNREFUSED') {
        errorMessage = `Connection refused. Please check if MySQL server is running on ${conn.host}:${conn.port}`;
      } else if (e.code === 'ETIMEDOUT' || e.code === 'ECONNABORTED') {
        errorMessage = `Connection timeout. Please check your host address and firewall settings.`;
      } else if (e.code === 'ENOTFOUND') {
        errorMessage = `Host not found. Please check your host address: ${conn.host}`;
      } else if (e.code === 'ER_BAD_DB_ERROR') {
        errorMessage = `Database '${conn.database}' does not exist.`;
      }
      
      return { ok: false, error: errorMessage };
    }
  }

  // default to postgres (dynamic import to support different module shapes)
  const pg = await import('pg');
  const PgClient = (pg as any).Client || (pg as any).default?.Client;
  if (!PgClient) {
    return { ok: false, error: 'pg client not available' };
  }
  const pgClient = new PgClient({
    host: conn.host,
    port: parseInt(conn.port || '5432', 10),
    user: conn.username,
    password: conn.password,
    database: conn.database,
    connectionTimeoutMillis: 5000,
  });

  try {
    await pgClient.connect();
    await pgClient.query('SELECT 1');
    await pgClient.end();
    return { ok: true };
  } catch (e) {
    try {
      await pgClient.end();
    } catch {}
    return { ok: false, error: (e as Error).message };
  }
}

// Enhanced schema introspection: returns tables, columns, indexes, and foreign keys
export async function introspectSchema(conn: { type: string; host: string; port: string; database: string; username: string; password: string; }) {
  if (conn.type === 'mysql') {
    const mysql = await import('mysql2/promise');
    console.log('[MySQL Introspection] Connecting to:', {
      host: conn.host,
      port: parseInt(conn.port || '3306', 10),
      user: conn.username,
      database: conn.database,
    });
    
    const connection = await mysql.createConnection({
      host: conn.host,
      port: parseInt(conn.port || '3306', 10),
      user: conn.username,
      password: conn.password,
      database: conn.database,
      connectTimeout: 10000,
    } as any);
    
    try {
      console.log('[MySQL Introspection] Querying schema...');
      
      // Get columns
      const [columns] = await connection.query(
        `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ?
         ORDER BY TABLE_NAME, ORDINAL_POSITION`,
        [conn.database],
      );
      
      // Get indexes
      const [indexes] = await connection.query(
        `SELECT TABLE_NAME, INDEX_NAME, COLUMN_NAME, NON_UNIQUE, SEQ_IN_INDEX
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = ?
         ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX`,
        [conn.database],
      );
      
      // Get foreign keys
      const [foreignKeys] = await connection.query(
        `SELECT 
          TABLE_NAME,
          COLUMN_NAME,
          CONSTRAINT_NAME,
          REFERENCED_TABLE_NAME,
          REFERENCED_COLUMN_NAME
         FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL
         ORDER BY TABLE_NAME, CONSTRAINT_NAME`,
        [conn.database],
      );
      
      // Organize data by table
      const tableMap: Record<string, any> = {};
      
      for (const col of columns as any[]) {
        const tableName = col['TABLE_NAME'];
        if (!tableMap[tableName]) {
          tableMap[tableName] = { 
            name: tableName, 
            columns: [], 
            indexes: [],
            foreignKeys: []
          };
        }
        tableMap[tableName].columns.push({
          name: col['COLUMN_NAME'],
          type: col['COLUMN_TYPE'],
          nullable: col['IS_NULLABLE'] === 'YES',
          default: col['COLUMN_DEFAULT'],
          extra: col['EXTRA']
        });
      }
      
      // Add indexes
      const indexMap: Record<string, any> = {};
      for (const idx of indexes as any[]) {
        const tableName = idx['TABLE_NAME'];
        const indexName = idx['INDEX_NAME'];
        const key = `${tableName}.${indexName}`;
        
        if (!indexMap[key]) {
          indexMap[key] = {
            name: indexName,
            columns: [],
            unique: idx['NON_UNIQUE'] === 0,
            primary: indexName === 'PRIMARY'
          };
        }
        indexMap[key].columns.push(idx['COLUMN_NAME']);
      }
      
      for (const key in indexMap) {
        const [tableName] = key.split('.');
        if (tableMap[tableName]) {
          tableMap[tableName].indexes.push(indexMap[key]);
        }
      }
      
      // Add foreign keys
      for (const fk of foreignKeys as any[]) {
        const tableName = fk['TABLE_NAME'];
        if (tableMap[tableName]) {
          tableMap[tableName].foreignKeys.push({
            name: fk['CONSTRAINT_NAME'],
            column: fk['COLUMN_NAME'],
            referencedTable: fk['REFERENCED_TABLE_NAME'],
            referencedColumn: fk['REFERENCED_COLUMN_NAME']
          });
        }
      }
      
      const tables = Object.values(tableMap);
      console.log('[MySQL Introspection] Found tables:', tables.map(t => t.name));
      await connection.end();
      return { tables };
    } catch (e: any) {
      console.error('[MySQL Introspection] Error:', e.message);
      try { await connection.end(); } catch {}
      throw e;
    }
  }

  // postgres
  const pg = await import('pg');
  const ClientCtor = (pg as any).Client || (pg as any).default?.Client;
  if (!ClientCtor) {
    throw new Error('pg Client not available');
  }
  const client = new ClientCtor({
    host: conn.host,
    port: parseInt(conn.port || '5432', 10),
    user: conn.username,
    password: conn.password,
    database: conn.database,
  });
  
  try {
    await client.connect();
    console.log('[PostgreSQL Introspection] Connected, querying schema...');
    
    // Get columns
    const columnsResult = await client.query(
      `SELECT table_name, column_name, data_type, is_nullable, column_default
       FROM information_schema.columns
       WHERE table_schema = 'public'
       ORDER BY table_name, ordinal_position`,
    );
    
    // Get indexes
    const indexesResult = await client.query(
      `SELECT 
        t.relname AS table_name,
        i.relname AS index_name,
        a.attname AS column_name,
        ix.indisunique AS is_unique,
        ix.indisprimary AS is_primary
       FROM pg_index ix
       JOIN pg_class t ON t.oid = ix.indrelid
       JOIN pg_class i ON i.oid = ix.indexrelid
       JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
       JOIN pg_namespace n ON n.oid = t.relnamespace
       WHERE n.nspname = 'public'
       ORDER BY t.relname, i.relname`,
    );
    
    // Get foreign keys
    const foreignKeysResult = await client.query(
      `SELECT
        tc.table_name,
        kcu.column_name,
        tc.constraint_name,
        ccu.table_name AS referenced_table,
        ccu.column_name AS referenced_column
       FROM information_schema.table_constraints AS tc
       JOIN information_schema.key_column_usage AS kcu
         ON tc.constraint_name = kcu.constraint_name
         AND tc.table_schema = kcu.table_schema
       JOIN information_schema.constraint_column_usage AS ccu
         ON ccu.constraint_name = tc.constraint_name
         AND ccu.table_schema = tc.table_schema
       WHERE tc.constraint_type = 'FOREIGN KEY'
         AND tc.table_schema = 'public'
       ORDER BY tc.table_name, tc.constraint_name`,
    );
    
    // Organize data
    const tableMap: Record<string, any> = {};
    
    for (const row of columnsResult.rows) {
      const tableName = row.table_name;
      if (!tableMap[tableName]) {
        tableMap[tableName] = {
          name: tableName,
          columns: [],
          indexes: [],
          foreignKeys: []
        };
      }
      tableMap[tableName].columns.push({
        name: row.column_name,
        type: row.data_type,
        nullable: row.is_nullable === 'YES',
        default: row.column_default
      });
    }
    
    // Add indexes
    const indexMap: Record<string, any> = {};
    for (const row of indexesResult.rows) {
      const key = `${row.table_name}.${row.index_name}`;
      if (!indexMap[key]) {
        indexMap[key] = {
          name: row.index_name,
          columns: [],
          unique: row.is_unique,
          primary: row.is_primary
        };
      }
      indexMap[key].columns.push(row.column_name);
    }
    
    for (const key in indexMap) {
      const [tableName] = key.split('.');
      if (tableMap[tableName]) {
        tableMap[tableName].indexes.push(indexMap[key]);
      }
    }
    
    // Add foreign keys
    for (const row of foreignKeysResult.rows) {
      const tableName = row.table_name;
      if (tableMap[tableName]) {
        tableMap[tableName].foreignKeys.push({
          name: row.constraint_name,
          column: row.column_name,
          referencedTable: row.referenced_table,
          referencedColumn: row.referenced_column
        });
      }
    }
    
    await client.end();
    const tables = Object.values(tableMap);
    console.log('[PostgreSQL Introspection] Found tables:', tables.map((t: any) => t.name));
    return { tables };
  } catch (e) {
    try { await client.end(); } catch {}
    throw e;
  }
}

export function diffSchemas(local: any, live: any) {
  // Enhanced diff: tables, columns, indexes, and foreign keys
  const liveTablesArr = (live && Array.isArray(live.tables)) ? live.tables : [];
  const localTablesArr = (local && Array.isArray(local.tables)) ? local.tables : [];
  const liveTables: Record<string, any> = {};
  const localTables: Record<string, any> = {};
  for (const t of liveTablesArr) liveTables[t.name] = t;
  for (const t of localTablesArr) localTables[t.name] = t;

  const allNamesSet: Record<string, boolean> = {};
  for (const n of Object.keys(liveTables)) allNamesSet[n] = true;
  for (const n of Object.keys(localTables)) allNamesSet[n] = true;

  const diffs: any[] = [];
  for (const name of Object.keys(allNamesSet)) {
    const l = localTables[name];
    const r = liveTables[name];
    
    if (l && !r) {
      // Table exists in local but not in live - added
      diffs.push({ 
        tableName: name, 
        changeType: 'added', 
        localColumns: l.columns || [], 
        localIndexes: l.indexes || [],
        localForeignKeys: l.foreignKeys || [],
        liveColumns: undefined,
        liveIndexes: undefined,
        liveForeignKeys: undefined,
        selected: true 
      });
    } else if (!l && r) {
      // Table exists in live but not in local - deleted
      diffs.push({ 
        tableName: name, 
        changeType: 'deleted', 
        localColumns: undefined,
        localIndexes: undefined,
        localForeignKeys: undefined,
        liveColumns: r.columns || [], 
        liveIndexes: r.indexes || [],
        liveForeignKeys: r.foreignKeys || [],
        selected: false 
      });
    } else if (l && r) {
      // Table exists in both - check for differences
      const localCols = (l.columns || []).map((c: any) => c.name).sort().join(',');
      const liveCols = (r.columns || []).map((c: any) => c.name).sort().join(',');
      const localIdxs = (l.indexes || []).map((i: any) => i.name).sort().join(',');
      const liveIdxs = (r.indexes || []).map((i: any) => i.name).sort().join(',');
      const localFKs = (l.foreignKeys || []).map((fk: any) => fk.name).sort().join(',');
      const liveFKs = (r.foreignKeys || []).map((fk: any) => fk.name).sort().join(',');
      
      const changed = localCols !== liveCols || localIdxs !== liveIdxs || localFKs !== liveFKs;
      
      diffs.push({ 
        tableName: name, 
        changeType: 'modified', 
        localColumns: l.columns || [], 
        localIndexes: l.indexes || [],
        localForeignKeys: l.foreignKeys || [],
        liveColumns: r.columns || [], 
        liveIndexes: r.indexes || [],
        liveForeignKeys: r.foreignKeys || [],
        selected: changed 
      });
    }
  }

  return diffs;
}
