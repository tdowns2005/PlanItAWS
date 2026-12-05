import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
const connection = await mysql.createConnection({ host: process.env.MYSQL_HOST || '127.0.0.1', port: Number(process.env.MYSQL_PORT || 3306), user: process.env.MYSQL_USER || 'root', password: process.env.MYSQL_PASSWORD || '', multipleStatements: true });
const schema = await readFile(new URL('../schema.sql', import.meta.url), 'utf8');
await connection.query(schema);
const [columns] = await connection.query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='projects' AND COLUMN_NAME='project_type'");
if (!columns.length) await connection.query("ALTER TABLE projects ADD COLUMN project_type ENUM('private','organizational','shared') NOT NULL DEFAULT 'private' AFTER description");
await connection.end(); console.log('Fall Cloud MySQL schema is ready.');
