import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

/** Not DATABASE_URL, because the tests delete everything in this database. */
export const databaseUrl = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/screenbolt_test';

/** Makes a new database from the migrations, so that a broken migration fails here too. */
export default async function setup() {
  const url = new URL(databaseUrl);
  const name = url.pathname.slice(1);
  if (!['localhost', '127.0.0.1'].includes(url.hostname) || !name.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must be a local database with a name that ends in _test');
  }

  url.pathname = '/postgres';
  const server = postgres(url.toString(), { max: 1, onnotice: () => {} });
  await server`drop database if exists ${server(name)} with (force)`;
  await server`create database ${server(name)}`;
  await server.end();

  const client = postgres(databaseUrl, { max: 1, onnotice: () => {} });
  await migrate(drizzle(client), { migrationsFolder: './drizzle' });
  await client.end();
}
