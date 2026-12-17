import http from 'node:http';
import { networkInterfaces } from 'node:os';
import app from './app.js';
import { config } from './config.js';
import { get } from './db.js';
import './lib/push.js';
import { seed } from './seed.js';
import { createSocketServer } from './socket.js';

// First run: fill the database with sample events
if (!get('SELECT 1 FROM users LIMIT 1')) {
  await seed();
}

const server = http.createServer(app);
createSocketServer(server);

server.listen(config.port, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces())
    .flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => n!.address);

  console.log('\nEventRadar API is running.');
  console.log(`  On this laptop:  http://localhost:${config.port}/v1/health`);
  for (const ip of ips) console.log(`  From your phone: http://${ip}:${config.port}/v1   <- put this in the app's .env`);
  console.log('\nDemo accounts (password: password123): organiser@eventradar.test, student@eventradar.test\n');
});
