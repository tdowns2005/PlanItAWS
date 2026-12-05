# Fall Cloud — AWS / EC2 edition

Fall Cloud is a multi-project team planner with accounts, tasks, calendar events, pipeline stages, a shared whiteboard, file uploads, and project members. This copy replaces Firebase and browser-only state with an Express server, MySQL, cookie sessions, and Socket.IO.

## Local setup

1. Install Node.js 18+ and MySQL 8+.
2. Copy `.env.example` to `.env` and set a long `SESSION_SECRET` plus your MySQL credentials.
3. Run `npm install`.
4. Run `npm run init-db`.
5. Start with `npm start`, then open `http://localhost:8080`.

The first registered account can create projects from the project switcher. Project data is isolated by membership. Projects can be private, shared with selected users, or organizational and shared with a group. The Settings page supports friend requests, organizations, group invitations, and sharing the active project. Files are stored in `uploads/` by default; for production, replace that adapter with S3 for durable multi-instance storage.

## EC2 deployment

Install Node.js on the instance, copy this folder to `/opt/fall-cloud`, create `.env`, run `npm install --omit=dev`, initialize the database, and run `npm start` behind an Nginx reverse proxy. Use Amazon RDS for MySQL and keep it private; allow only ports 22 and 80/443 in the EC2 security group and allow port 3306 only from the EC2 security group. Set `NODE_ENV=production` so session cookies are secure.

For a production AWS architecture, use EC2 + Nginx + RDS MySQL, an S3-backed upload store, and a process manager such as systemd or PM2. The current file adapter still uses `uploads/`; migrate that adapter to S3 before production file storage.
