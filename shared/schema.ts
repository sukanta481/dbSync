import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const connections = pgTable("connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(),
  host: text("host").notNull(),
  port: text("port").notNull(),
  database: text("database").notNull(),
  username: text("username").notNull(),
  password: text("password").notNull(),
  isLocal: boolean("is_local").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const migrations = pgTable("migrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  localConnectionId: text("local_connection_id").notNull(),
  liveConnectionId: text("live_connection_id").notNull(),
  sql: text("sql").notNull(),
  affectedTables: jsonb("affected_tables").notNull(),
  status: text("status").notNull(),
  error: text("error"),
  executedAt: timestamp("executed_at").defaultNow(),
});

export const insertConnectionSchema = createInsertSchema(connections).omit({
  id: true,
  createdAt: true,
});

export const insertMigrationSchema = createInsertSchema(migrations).omit({
  id: true,
  executedAt: true,
});

export type InsertConnection = z.infer<typeof insertConnectionSchema>;
export type Connection = typeof connections.$inferSelect;
export type InsertMigration = z.infer<typeof insertMigrationSchema>;
export type Migration = typeof migrations.$inferSelect;
