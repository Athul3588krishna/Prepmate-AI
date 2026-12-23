import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { env, validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';
import { setupPracticeSockets } from './sockets/practiceSocket.js';

async function startServer() {
  validateEnv();
  await connectDB();
  console.log('[DB] Connected to MongoDB');

  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  setupPracticeSockets(io);

  httpServer.listen(env.port, () => {
    console.log(`[Server] PrepMate AI backend running on port ${env.port} (${env.nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
