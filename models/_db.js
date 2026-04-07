// models/_db.js
import Datastore from "nedb-promises";
import path from "path";
import { fileURLToPath } from "url";
import { promises as fs } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isTest = process.env.NODE_ENV === 'test';

// In test mode use in-memory datastores to avoid parallel file-lock conflicts
const dbDir = path.join(__dirname, "../db");

export const usersDb = Datastore.create(isTest ? {} : { filename: path.join(dbDir, "users.db"), autoload: true });
export const coursesDb = Datastore.create(isTest ? {} : { filename: path.join(dbDir, "courses.db"), autoload: true });
export const sessionsDb = Datastore.create(isTest ? {} : { filename: path.join(dbDir, "sessions.db"), autoload: true });
export const bookingsDb = Datastore.create(isTest ? {} : { filename: path.join(dbDir, "bookings.db"), autoload: true });

// Call this once at startup (server + seed)
export async function initDb() {
  if (!isTest) await fs.mkdir(dbDir, { recursive: true });
  await usersDb.ensureIndex({ fieldName: "email", unique: true });
  await sessionsDb.ensureIndex({ fieldName: "courseId" });
  await bookingsDb.ensureIndex({ fieldName: 'userId' });
}
