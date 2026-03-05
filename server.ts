import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load env
dotenv.config();

// Global Error Handling
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
  // Keep the process alive or restart gracefully
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION:', reason);
});

// Import routes
import authRoutes from './server/routes/auth.js';
import contactsRoutes from './server/routes/contacts.js';
import leadsRoutes from './server/routes/leads.js';
import campaignsRoutes from './server/routes/campaigns.js';
import chatbotsRoutes from './server/routes/chatbots.js';
import whatsappRoutes from './server/routes/whatsapp.js';
import adminRoutes from './server/routes/admin.js';
import walletRoutes from './server/routes/wallet.js';
import { initSocket } from './server/socket.js';
import { WhatsAppManager } from './server/whatsapp/WhatsAppManager.js';
import './server/seed.js';

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  // Init socket.io
  initSocket(io);
  
  // Auto-start WhatsApp sessions
  WhatsAppManager.getInstance().autoStartSessions();

  app.use(cors());
  app.use(express.json());

  // Health check (before API routes)
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // API Routes (must come BEFORE Vite middleware)
  app.use('/api/auth', authRoutes);
  app.use('/api/contacts', contactsRoutes);
  app.use('/api/leads', leadsRoutes);
  app.use('/api/campaigns', campaignsRoutes);
  app.use('/api/chatbots', chatbotsRoutes);
  app.use('/api/whatsapp', whatsappRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/wallet', walletRoutes);

  // Serve media files
  app.use('/media', express.static(path.join(process.cwd(), 'data', 'media')));

  // Vite middleware for development (must come AFTER API routes)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
