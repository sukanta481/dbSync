import { type InsertConnection, type Connection, type InsertMigration, type Migration } from "@shared/schema";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

const DATA_DIR = path.resolve(import.meta.dirname, "data");
const CONNECTIONS_FILE = path.join(DATA_DIR, "connections.json");
const MIGRATIONS_FILE = path.join(DATA_DIR, "migrations.json");

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // connection related
  listConnections(): Promise<Connection[]>;
  createConnection(conn: InsertConnection): Promise<Connection>;
  getConnection(id: string): Promise<Connection | undefined>;
  updateConnection(id: string, data: Partial<Connection>): Promise<Connection | undefined>;
  deleteConnection(id: string): Promise<boolean>;

  // migration related
  listMigrations(): Promise<Migration[]>;
  createMigration(mig: InsertMigration): Promise<Migration>;
  getMigration(id: string): Promise<Migration | undefined>;
}

export class MemStorage implements IStorage {
  private connections: Map<string, Connection>;
  
  private migrations: Map<string, Migration>;

  constructor() {
    this.connections = new Map();
    this.migrations = new Map();
    // ensure data dir exists
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      if (fs.existsSync(CONNECTIONS_FILE)) {
        const raw = fs.readFileSync(CONNECTIONS_FILE, "utf8");
        const arr = JSON.parse(raw) as any[];
        for (const a of arr) this.connections.set(a.id, a as any);
      }
      if (fs.existsSync(MIGRATIONS_FILE)) {
        const raw = fs.readFileSync(MIGRATIONS_FILE, "utf8");
        const arr = JSON.parse(raw) as any[];
        for (const a of arr) this.migrations.set(a.id, a as any);
      }
    } catch (e) {
      // ignore on parse errors, start fresh
      console.warn("storage: failed to load persisted data", (e as Error).message);
    }
  }

  // connections
  async listConnections(): Promise<Connection[]> {
    return Array.from(this.connections.values());
  }

  private async flushConnections() {
    try {
      const arr = Array.from(this.connections.values());
      fs.writeFileSync(CONNECTIONS_FILE, JSON.stringify(arr, null, 2), "utf8");
    } catch (e) {
      console.warn("storage: failed to flush connections", (e as Error).message);
    }
  }

  async createConnection(insertConn: InsertConnection): Promise<Connection> {
    const id = randomUUID();
    const conn: any = { ...insertConn, id, createdAt: new Date().toISOString() };
    this.connections.set(id, conn);
    await this.flushConnections();
    return conn as Connection;
  }

  async getConnection(id: string): Promise<Connection | undefined> {
    return this.connections.get(id);
  }

  async updateConnection(id: string, data: Partial<Connection>): Promise<Connection | undefined> {
    const cur = this.connections.get(id);
    if (!cur) return undefined;
    const next = { ...cur, ...data };
    this.connections.set(id, next as any);
    await this.flushConnections();
    return next as Connection;
  }

  async deleteConnection(id: string): Promise<boolean> {
    const exists = this.connections.has(id);
    if (exists) {
      this.connections.delete(id);
      await this.flushConnections();
    }
    return exists;
  }

  // migrations
  async listMigrations(): Promise<Migration[]> {
    // return newest first (use executedAt for sorting if present)
    return Array.from(this.migrations.values()).sort((a, b) => {
      const ta = (a as any).executedAt ? new Date((a as any).executedAt).toISOString() : '';
      const tb = (b as any).executedAt ? new Date((b as any).executedAt).toISOString() : '';
      return tb.localeCompare(ta);
    });
  }

  private async flushMigrations() {
    try {
      const arr = Array.from(this.migrations.values());
      fs.writeFileSync(MIGRATIONS_FILE, JSON.stringify(arr, null, 2), "utf8");
    } catch (e) {
      console.warn("storage: failed to flush migrations", (e as Error).message);
    }
  }

  async createMigration(insertMig: InsertMigration): Promise<Migration> {
    const id = randomUUID();
    const mig: any = { ...insertMig, id, executedAt: new Date().toISOString(), status: (insertMig as any).status || 'success' } as any;
    this.migrations.set(id, mig);
    await this.flushMigrations();
    return mig as Migration;
  }

  async getMigration(id: string): Promise<Migration | undefined> {
    return this.migrations.get(id);
  }
}

export const storage = new MemStorage();
