import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Firestore } from '@google-cloud/firestore';
import taskRouter, { setFirestoreDb, setMemoryDbMode } from './routes/tasks.js';
import geminiRouter from './routes/gemini.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Express Middlewares
app.use(cors());
app.use(express.json());

// Initialize GCP Firestore with graceful local memory fallback
console.log('Initializing Google Cloud Firestore...');
try {
  const hasLocalCreds = process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_CLOUD_PROJECT;
  const isGcpEnvironment = !!process.env.K_SERVICE; // Set automatically by Cloud Run

  if (!hasLocalCreds && !isGcpEnvironment) {
    throw new Error('No local GCP credentials or project context found.');
  }

  const db = new Firestore();
  setFirestoreDb(db);
  console.log('⚡ Connected to GCP Cloud Firestore successfully.');
} catch (err) {
  console.warn('\n⚠️  Firestore initialization failed. Error:', err.message);
  console.warn('⚡ Fallback: Starting server in MEMORY-STORE mode (Ideal for zero-setup local dev).');
  setMemoryDbMode(true);
}

// API Routes
app.use('/api/tasks', taskRouter);
app.use('/api/gemini', geminiRouter);

// Catch-all simple health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'online', 
    timestamp: new Date(), 
    geminiConfigured: !!process.env.GEMINI_API_KEY 
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`⚡ Server running on http://localhost:${PORT}`);
});
