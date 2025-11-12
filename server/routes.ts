import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { testConnection, introspectSchema, diffSchemas } from "./adapters";

export async function registerRoutes(app: Express): Promise<Server> {
  const routerBase = '/api';

  // Health check endpoint
  app.get(`${routerBase}/health`, (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Connections
  app.get(`${routerBase}/connections`, async (_req, res) => {
    const conns = await storage.listConnections();
    res.json(conns);
  });

  app.get(`${routerBase}/connections/:id`, async (req, res) => {
    const conn = await storage.getConnection(req.params.id);
    if (!conn) return res.status(404).json({ message: 'Connection not found' });
    res.json(conn);
  });

  app.post(`${routerBase}/connections`, async (req, res) => {
    const body = req.body;
    try {
      const conn = await storage.createConnection(body);
      res.status(201).json(conn);
    } catch (e) {
      res.status(500).json({ message: (e as Error).message });
    }
  });

  app.put(`${routerBase}/connections/:id`, async (req, res) => {
    try {
      const updated = await storage.updateConnection(req.params.id, req.body);
      if (!updated) return res.status(404).json({ message: 'Connection not found' });
      res.json(updated);
    } catch (e) {
      res.status(500).json({ message: (e as Error).message });
    }
  });

  app.delete(`${routerBase}/connections/:id`, async (req, res) => {
    try {
      const deleted = await storage.deleteConnection(req.params.id);
      if (!deleted) return res.status(404).json({ message: 'Connection not found' });
      res.json({ ok: true, message: 'Connection deleted' });
    } catch (e) {
      res.status(500).json({ message: (e as Error).message });
    }
  });

  app.post(`${routerBase}/connections/test`, async (req, res) => {
    try {
      const result = await testConnection(req.body);
      if (result.ok) return res.json({ ok: true });
      return res.status(400).json({ ok: false, error: result.error });
    } catch (e) {
      return res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  // Compare schemas (simple: introspect both and diff)
  app.post(`${routerBase}/compare`, async (req, res) => {
    try {
      const { local, live } = req.body;
      
      if (!local || !live) {
        return res.status(400).json({ message: 'Both local and live connections are required' });
      }

      console.log('[Compare] Starting schema comparison...');
      console.log('[Compare] Local:', { host: local.host, database: local.database, type: local.type });
      console.log('[Compare] Live:', { host: live.host, database: live.database, type: live.type });

      let localSchema = await introspectSchema(local);
      let liveSchema = await introspectSchema(live);

      const diffs = diffSchemas(localSchema, liveSchema);
      console.log('[Compare] Found', diffs.length, 'differences');
      res.json({ diffs });
    } catch (e) {
      console.error('[Compare] Error:', e);
      res.status(500).json({ message: (e as Error).message || 'Failed to compare schemas' });
    }
  });

  // Preview migration (returns SQL and affected tables)
  app.post(`${routerBase}/preview`, async (req, res) => {
    try {
      const { selectedTables, local, live } = req.body as { selectedTables: string[]; local?: any; live?: any };
      // get schemas
      const localSchema = local ? await introspectSchema(local) : await introspectSchema({ type: 'postgresql', host: 'localhost', port: '5432', database: '', username: '', password: '' } as any).catch(() => ({ tables: [] }));
      const liveSchema = live ? await introspectSchema(live) : await introspectSchema({ type: 'postgresql', host: 'localhost', port: '5432', database: '', username: '', password: '' } as any).catch(() => ({ tables: [] }));
      const diffs = diffSchemas(localSchema, liveSchema);
      // generate SQL for selected tables
      const sqlStatements: string[] = [];
      const affected: string[] = [];
      let hasDestructive = false;
      const selectedSet = new Set(selectedTables || diffs.filter((d: any) => d.selected).map((d: any) => d.tableName));
      for (const d of diffs) {
        if (!selectedSet.has(d.tableName)) continue;
        affected.push(d.tableName);
        if (d.changeType === 'added') {
          // create table with local columns
          const cols = (d.localColumns || []).map((c: any) => `  ${c.name} ${c.type}`).join(',\n');
          sqlStatements.push(`CREATE TABLE ${d.tableName} (\n${cols}\n);`);
        } else if (d.changeType === 'modified') {
          // add missing columns
          const localCols = (d.localColumns || []).map((c: any) => c.name);
          const liveCols = (d.liveColumns || []).map((c: any) => c.name);
          for (const col of (d.localColumns || [])) {
            if (!liveCols.includes(col.name)) {
              sqlStatements.push(`ALTER TABLE ${d.tableName} ADD COLUMN ${col.name} ${col.type};`);
            }
          }
        } else if (d.changeType === 'deleted') {
          // destructive
          hasDestructive = true;
          sqlStatements.push(`-- DROP TABLE ${d.tableName}; -- destructive (commented out)`);
        }
      }

      res.json({ sql: sqlStatements.join('\n\n'), affectedTables: affected, hasDestructive });
    } catch (e) {
      res.status(500).json({ message: (e as Error).message });
    }
  });

  // Execute migration: actually execute SQL on live database
  app.post(`${routerBase}/migrate`, async (req, res) => {
    try {
      const { localConnectionId, liveConnectionId, sql, affectedTables } = req.body;
      
      // Get the live connection details
      const liveConn = await storage.getConnection(liveConnectionId);
      if (!liveConn) {
        return res.status(404).json({ message: 'Live connection not found' });
      }

      console.log('[Migrate] Starting migration on:', liveConn.host, '/', liveConn.database);
      console.log('[Migrate] Affected tables:', affectedTables);

      // Execute the SQL on the live database
      if (liveConn.type === 'mysql') {
        const mysql = await import('mysql2/promise');
        const connection = await mysql.createConnection({
          host: liveConn.host,
          port: parseInt(liveConn.port || '3306', 10),
          user: liveConn.username,
          password: liveConn.password,
          database: liveConn.database,
          multipleStatements: true,
        } as any);

        try {
          await connection.beginTransaction();
          console.log('[Migrate] Transaction started');
          
          // Split SQL by semicolons and execute each statement
          const statements = sql.split(';').filter((s: string) => s.trim());
          for (const statement of statements) {
            if (statement.trim()) {
              const preview = statement.trim().substring(0, 80).replace(/\n/g, ' ');
              console.log('[Migrate] Executing:', preview + (statement.length > 80 ? '...' : ''));
              await connection.query(statement);
            }
          }
          
          await connection.commit();
          console.log('[Migrate] Transaction committed successfully!');
          await connection.end();
          
          // Create success record
          const mig = await storage.createMigration({ 
            localConnectionId, 
            liveConnectionId, 
            sql, 
            affectedTables, 
            status: 'success' 
          } as any);
          
          res.json(mig);
        } catch (execError: any) {
          await connection.rollback();
          await connection.end();
          console.error('[Migrate] Execution failed:', execError.message);
          
          // Create failed record
          const mig = await storage.createMigration({ 
            localConnectionId, 
            liveConnectionId, 
            sql, 
            affectedTables, 
            status: 'failed',
            error: execError.message 
          } as any);
          
          return res.status(500).json({ 
            message: 'Migration failed: ' + execError.message,
            migration: mig 
          });
        }
      } else if (liveConn.type === 'postgresql') {
        const pg = await import('pg');
        const Client = (pg as any).Client || (pg as any).default?.Client;
        const client = new Client({
          host: liveConn.host,
          port: parseInt(liveConn.port || '5432', 10),
          user: liveConn.username,
          password: liveConn.password,
          database: liveConn.database,
        });

        try {
          await client.connect();
          await client.query('BEGIN');
          console.log('[Migrate] PostgreSQL transaction started');
          
          await client.query(sql);
          
          await client.query('COMMIT');
          console.log('[Migrate] PostgreSQL transaction committed!');
          await client.end();
          
          const mig = await storage.createMigration({ 
            localConnectionId, 
            liveConnectionId, 
            sql, 
            affectedTables, 
            status: 'success' 
          } as any);
          
          res.json(mig);
        } catch (execError: any) {
          await client.query('ROLLBACK');
          await client.end();
          console.error('[Migrate] PostgreSQL execution failed:', execError.message);
          
          const mig = await storage.createMigration({ 
            localConnectionId, 
            liveConnectionId, 
            sql, 
            affectedTables, 
            status: 'failed',
            error: execError.message 
          } as any);
          
          return res.status(500).json({ 
            message: 'Migration failed: ' + execError.message,
            migration: mig 
          });
        }
      }
    } catch (e: any) {
      console.error('[Migrate] Error:', e);
      res.status(500).json({ message: (e as Error).message });
    }
  });

  app.get(`${routerBase}/migrations`, async (_req, res) => {
    const list = await storage.listMigrations();
    res.json(list);
  });

  app.post(`${routerBase}/migrations/:id/rollback`, async (req, res) => {
    const id = req.params.id;
    const mig = await storage.getMigration(id);
    if (!mig) return res.status(404).json({ message: 'Migration not found' });
    
    if (mig.status !== 'success') {
      return res.status(400).json({ message: 'Can only rollback successful migrations' });
    }

    try {
      // Get the live connection
      const liveConn = await storage.getConnection(mig.liveConnectionId);
      if (!liveConn) {
        return res.status(404).json({ message: 'Live connection not found' });
      }

      console.log('[Rollback] Attempting rollback of migration:', id);
      console.log('[Rollback] Original SQL:', mig.sql);

      // Generate reverse SQL (simplified - only handles common cases)
      const reverseSQL = generateReverseSQL(mig.sql);
      console.log('[Rollback] Reverse SQL:', reverseSQL);

      if (!reverseSQL) {
        return res.status(400).json({ 
          message: 'Cannot automatically generate rollback SQL for this migration. Manual rollback required.' 
        });
      }

      // Execute rollback
      if (liveConn.type === 'mysql') {
        const mysql = await import('mysql2/promise');
        const connection = await mysql.createConnection({
          host: liveConn.host,
          port: parseInt(liveConn.port || '3306', 10),
          user: liveConn.username,
          password: liveConn.password,
          database: liveConn.database,
          multipleStatements: true,
        } as any);

        try {
          await connection.beginTransaction();
          
          const statements = reverseSQL.split(';').filter((s: string) => s.trim());
          for (const statement of statements) {
            if (statement.trim()) {
              console.log('[Rollback] Executing:', statement.trim().substring(0, 80));
              await connection.query(statement);
            }
          }
          
          await connection.commit();
          await connection.end();
          
          // Update migration status
          (mig as any).status = 'rolled_back';
          (mig as any).rolledBackAt = new Date().toISOString();
          
          console.log('[Rollback] Successfully rolled back migration');
          res.json({ ok: true, message: 'Migration rolled back successfully' });
        } catch (error: any) {
          await connection.rollback();
          await connection.end();
          console.error('[Rollback] Failed:', error.message);
          return res.status(500).json({ 
            ok: false, 
            error: 'Rollback failed: ' + error.message 
          });
        }
      } else if (liveConn.type === 'postgresql') {
        const pg = await import('pg');
        const Client = (pg as any).Client || (pg as any).default?.Client;
        const client = new Client({
          host: liveConn.host,
          port: parseInt(liveConn.port || '5432', 10),
          user: liveConn.username,
          password: liveConn.password,
          database: liveConn.database,
        });

        try {
          await client.connect();
          await client.query('BEGIN');
          await client.query(reverseSQL);
          await client.query('COMMIT');
          await client.end();
          
          (mig as any).status = 'rolled_back';
          (mig as any).rolledBackAt = new Date().toISOString();
          
          res.json({ ok: true, message: 'Migration rolled back successfully' });
        } catch (error: any) {
          await client.query('ROLLBACK');
          await client.end();
          console.error('[Rollback] PostgreSQL failed:', error.message);
          return res.status(500).json({ 
            ok: false, 
            error: 'Rollback failed: ' + error.message 
          });
        }
      }
    } catch (e: any) {
      console.error('[Rollback] Error:', e);
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  // Helper function to generate reverse SQL
  function generateReverseSQL(originalSQL: string): string | null {
    const lines = originalSQL.split('\n').map(l => l.trim()).filter(l => l);
    const reverseStatements: string[] = [];

    for (const line of lines) {
      const upper = line.toUpperCase();
      
      // Handle ALTER TABLE ADD COLUMN
      if (upper.includes('ALTER TABLE') && upper.includes('ADD COLUMN')) {
        const match = line.match(/ALTER TABLE\s+(\w+)\s+ADD COLUMN\s+(\w+)/i);
        if (match) {
          const [, tableName, columnName] = match;
          reverseStatements.push(`ALTER TABLE ${tableName} DROP COLUMN ${columnName};`);
          continue;
        }
      }
      
      // Handle CREATE TABLE
      if (upper.startsWith('CREATE TABLE')) {
        const match = line.match(/CREATE TABLE\s+(\w+)/i);
        if (match) {
          const tableName = match[1];
          reverseStatements.push(`DROP TABLE IF EXISTS ${tableName};`);
          continue;
        }
      }
      
      // Handle CREATE INDEX
      if (upper.includes('CREATE') && upper.includes('INDEX')) {
        const match = line.match(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+(\w+)/i);
        if (match) {
          const indexName = match[1];
          reverseStatements.push(`DROP INDEX IF EXISTS ${indexName};`);
          continue;
        }
      }
      
      // Handle ALTER TABLE ADD CONSTRAINT (foreign keys)
      if (upper.includes('ALTER TABLE') && upper.includes('ADD CONSTRAINT')) {
        const match = line.match(/ALTER TABLE\s+(\w+)\s+ADD CONSTRAINT\s+(\w+)/i);
        if (match) {
          const [, tableName, constraintName] = match;
          reverseStatements.push(`ALTER TABLE ${tableName} DROP CONSTRAINT ${constraintName};`);
          continue;
        }
      }
    }

    return reverseStatements.length > 0 ? reverseStatements.reverse().join('\n') : null;
  }

  // Data transfer endpoint
  app.post(`${routerBase}/transfer`, async (req, res) => {
    try {
      const { localConnectionId, liveConnectionId, tables } = req.body;

      if (!tables || tables.length === 0) {
        return res.status(400).json({ message: 'No tables selected for transfer' });
      }

      const localConn = await storage.getConnection(localConnectionId);
      const liveConn = await storage.getConnection(liveConnectionId);

      if (!localConn || !liveConn) {
        return res.status(404).json({ message: 'Connection not found' });
      }

      console.log('[Transfer] Starting data transfer...');
      console.log('[Transfer] From:', localConn.host, '/', localConn.database);
      console.log('[Transfer] To:', liveConn.host, '/', liveConn.database);
      console.log('[Transfer] Tables:', tables);

      let transferredRows = 0;
      const results: any[] = [];

      if (localConn.type === 'mysql' && liveConn.type === 'mysql') {
        const mysql = await import('mysql2/promise');
        
        const localConnection = await mysql.createConnection({
          host: localConn.host,
          port: parseInt(localConn.port || '3306', 10),
          user: localConn.username,
          password: localConn.password,
          database: localConn.database,
        } as any);

        const liveConnection = await mysql.createConnection({
          host: liveConn.host,
          port: parseInt(liveConn.port || '3306', 10),
          user: liveConn.username,
          password: liveConn.password,
          database: liveConn.database,
        } as any);

        try {
          for (const tableName of tables) {
            console.log(`[Transfer] Processing table: ${tableName}`);
            
            // Get data from local
            const [rows]: any = await localConnection.query(`SELECT * FROM ${tableName}`);
            
            if (rows.length === 0) {
              console.log(`[Transfer] No data in table ${tableName}`);
              results.push({ table: tableName, rows: 0, status: 'skipped' });
              continue;
            }

            // Clear live table (WARNING: destructive)
            await liveConnection.query(`TRUNCATE TABLE ${tableName}`);
            console.log(`[Transfer] Cleared ${tableName} on live database`);

            // Insert data into live
            const columns = Object.keys(rows[0]);
            const placeholders = columns.map(() => '?').join(', ');
            const columnNames = columns.join(', ');
            
            let inserted = 0;
            for (const row of rows) {
              const values = columns.map(col => row[col]);
              await liveConnection.query(
                `INSERT INTO ${tableName} (${columnNames}) VALUES (${placeholders})`,
                values
              );
              inserted++;
            }

            transferredRows += inserted;
            results.push({ table: tableName, rows: inserted, status: 'success' });
            console.log(`[Transfer] Transferred ${inserted} rows to ${tableName}`);
          }

          await localConnection.end();
          await liveConnection.end();

          res.json({ 
            ok: true, 
            transferredRows, 
            results,
            message: `Successfully transferred ${transferredRows} rows across ${tables.length} tables`
          });
        } catch (transferError: any) {
          await localConnection.end();
          await liveConnection.end();
          console.error('[Transfer] Error:', transferError.message);
          return res.status(500).json({ 
            ok: false, 
            error: transferError.message,
            results
          });
        }
      } else if (localConn.type === 'postgresql' && liveConn.type === 'postgresql') {
        // PostgreSQL implementation
        const pg = await import('pg');
        const Client = (pg as any).Client || (pg as any).default?.Client;
        
        const localClient = new Client({
          host: localConn.host,
          port: parseInt(localConn.port || '5432', 10),
          user: localConn.username,
          password: localConn.password,
          database: localConn.database,
        });

        const liveClient = new Client({
          host: liveConn.host,
          port: parseInt(liveConn.port || '5432', 10),
          user: liveConn.username,
          password: liveConn.password,
          database: liveConn.database,
        });

        try {
          await localClient.connect();
          await liveClient.connect();

          for (const tableName of tables) {
            console.log(`[Transfer] Processing table: ${tableName}`);
            
            const localResult = await localClient.query(`SELECT * FROM ${tableName}`);
            const rows = localResult.rows;

            if (rows.length === 0) {
              results.push({ table: tableName, rows: 0, status: 'skipped' });
              continue;
            }

            await liveClient.query(`TRUNCATE TABLE ${tableName} CASCADE`);
            
            const columns = Object.keys(rows[0]);
            const columnNames = columns.join(', ');
            
            let inserted = 0;
            for (const row of rows) {
              const values = columns.map(col => row[col]);
              const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
              await liveClient.query(
                `INSERT INTO ${tableName} (${columnNames}) VALUES (${placeholders})`,
                values
              );
              inserted++;
            }

            transferredRows += inserted;
            results.push({ table: tableName, rows: inserted, status: 'success' });
          }

          await localClient.end();
          await liveClient.end();

          res.json({ 
            ok: true, 
            transferredRows, 
            results,
            message: `Successfully transferred ${transferredRows} rows across ${tables.length} tables`
          });
        } catch (transferError: any) {
          await localClient.end();
          await liveClient.end();
          console.error('[Transfer] PostgreSQL error:', transferError.message);
          return res.status(500).json({ 
            ok: false, 
            error: transferError.message,
            results
          });
        }
      } else {
        return res.status(400).json({ 
          message: 'Cannot transfer between different database types' 
        });
      }
    } catch (e: any) {
      console.error('[Transfer] Error:', e);
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
