# Quick Start: Making Migrations Actually Work

This guide will help you make the migration execution actually functional (currently it just creates records but doesn't execute SQL).

## Current Problem

When you click "Execute Migration", the app:
- ✅ Generates SQL correctly
- ✅ Shows preview
- ✅ Creates a migration record
- ❌ **DOES NOT** actually execute SQL on the live database

## Solution: Implement Real Migration Execution

### Step 1: Update the `/api/migrate` endpoint

**File:** `server/routes.ts`

**Current code** (around line 103):
```typescript
app.post(`${routerBase}/migrate`, async (req, res) => {
  try {
    const { localConnectionId, liveConnectionId, sql, affectedTables } = req.body;
    const mig = await storage.createMigration({ 
      localConnectionId, 
      liveConnectionId, 
      sql, 
      affectedTables, 
      status: 'success' 
    } as any);
    res.json(mig);
  } catch (e) {
    res.status(500).json({ message: (e as Error).message });
  }
});
```

**Updated code** (copy this):
```typescript
app.post(`${routerBase}/migrate`, async (req, res) => {
  try {
    const { localConnectionId, liveConnectionId, sql, affectedTables } = req.body;
    
    // Get the live connection details
    const liveConn = await storage.getConnection(liveConnectionId);
    if (!liveConn) {
      return res.status(404).json({ message: 'Live connection not found' });
    }

    console.log('[Migrate] Executing migration on:', liveConn.host);
    console.log('[Migrate] SQL:', sql);

    // Execute the SQL on the live database
    if (liveConn.type === 'mysql') {
      const mysql = await import('mysql2/promise');
      const connection = await mysql.createConnection({
        host: liveConn.host,
        port: parseInt(liveConn.port || '3306', 10),
        user: liveConn.username,
        password: liveConn.password,
        database: liveConn.database,
        multipleStatements: true, // Allow multiple SQL statements
      } as any);

      try {
        // Execute in a transaction
        await connection.beginTransaction();
        
        // Split SQL by semicolons and execute each statement
        const statements = sql.split(';').filter((s: string) => s.trim());
        for (const statement of statements) {
          if (statement.trim()) {
            console.log('[Migrate] Executing:', statement.trim().substring(0, 50) + '...');
            await connection.query(statement);
          }
        }
        
        await connection.commit();
        await connection.end();
        console.log('[Migrate] Migration successful!');
        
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
        // Rollback on error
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
      // PostgreSQL implementation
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
        
        // PostgreSQL can handle multiple statements in one query
        await client.query(sql);
        
        await client.query('COMMIT');
        await client.end();
        console.log('[Migrate] PostgreSQL migration successful!');
        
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
```

### Step 2: Update storage to support getConnection

**File:** `server/storage.ts`

Add this function:

```typescript
async getConnection(id: string): Promise<Connection | null> {
  const conns = await this.listConnections();
  return conns.find(c => c.id === id) || null;
},
```

### Step 3: Update shared schema for error field

**File:** `shared/schema.ts`

Add error field to Migration type:

```typescript
export const migrations = pgTable("migrations", {
  id: text("id").primaryKey(),
  localConnectionId: text("local_connection_id"),
  liveConnectionId: text("live_connection_id"),
  sql: text("sql").notNull(),
  affectedTables: text("affected_tables").notNull(),
  status: text("status").notNull(),
  error: text("error"), // Add this line
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
```

### Step 4: Test it!

1. Save both connections (local and live)
2. Go to Compare page
3. Select connections
4. Click "Compare Schemas"
5. Select tables to migrate
6. Click "Preview Migration"
7. Review SQL
8. Click "Execute Migration"
9. **It should now actually execute!**

## ⚠️ Important Safety Notes

1. **Test on non-production databases first**
2. **Always preview SQL before executing**
3. **Backup your database before migrations**
4. **Watch the server console for errors**
5. **Check that transactions are working**

## Verification

After implementing, check:
- Server logs show "Executing migration on: ..."
- SQL statements are actually executed
- Changes appear in the live database
- Errors are caught and rolled back
- Migration history shows success/failure

## Next Steps

After this works:
1. Add pre-migration database backup
2. Implement proper rollback (reverse SQL generation)
3. Add data transfer functionality
4. Add index/constraint detection

## Troubleshooting

**Error: "multipleStatements not allowed"**
- Solution: Added `multipleStatements: true` to MySQL config

**Error: "Transaction failed"**
- Check SQL syntax
- Verify database permissions
- Check server logs for details

**SQL not executing:**
- Verify connection IDs are correct
- Check that SQL is not empty
- Look for errors in server console

---

Need help implementing this? Let me know!
