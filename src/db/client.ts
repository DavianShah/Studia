import * as SQLite from 'expo-sqlite';
import { createContext, useContext } from 'react';
import { migrationsAbove, LATEST_SCHEMA_VERSION } from './migrations';
import { devError } from '../utils/devLog';

export const DATABASE_NAME = 'campus_companion.db';

/**
 * Structural database surface used by query modules. Decouples them from the
 * concrete expo-sqlite class so the same code runs against node:sqlite in
 * integration tests.
 */
export interface DatabaseLike {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: SQLite.SQLiteVariadicBindParams): Promise<unknown>;
  getFirstAsync<T>(source: string, ...params: SQLite.SQLiteVariadicBindParams): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SQLite.SQLiteVariadicBindParams): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export type Database = DatabaseLike;

/**
 * Open the database, enable WAL + foreign keys, and run pending migrations.
 * Safe on every app start: migrations are versioned and never re-run.
 */
export async function openDatabase(): Promise<Database> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);

  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < LATEST_SCHEMA_VERSION) {
    await db.withTransactionAsync(async () => {
      for (const statement of migrationsAbove(currentVersion).flatMap((m) => m.statements)) {
        await db.execAsync(statement);
      }
      await db.execAsync(`PRAGMA user_version = ${LATEST_SCHEMA_VERSION};`);
    });
    // PRAGMA user_version may run outside the transaction on some platforms;
    // re-assert it after the transaction to be safe.
    const after = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
    if ((after?.user_version ?? 0) !== LATEST_SCHEMA_VERSION) {
      await db.execAsync(`PRAGMA user_version = ${LATEST_SCHEMA_VERSION};`);
    }
  }

  return db;
}

const DatabaseContext = createContext<Database | null>(null);

export const DatabaseProvider = DatabaseContext.Provider;

export function useDatabase(): Database {
  const db = useContext(DatabaseContext);
  if (!db) {
    devError('useDatabase called before database initialization');
    throw new Error('Database is not initialized yet');
  }
  return db;
}
