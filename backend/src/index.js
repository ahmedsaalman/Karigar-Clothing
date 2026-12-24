require('dotenv').config();
const app = require('./app');
const db = require('./config/db');
const loadEnv = require('./config/env');

const env = loadEnv();
const DAY = 24 * 60 * 60 * 1000;

const deleteOldEvents = () =>
  db.query("delete from events where created_at < now() - interval '400 days'")
    .catch((error) => console.error('Could not delete old visits:', error.message));

const start = async () => {
  try {
    await db.connectDB();
  } catch (error) {
    console.error(`❌ PostgreSQL connection error: ${error.message}`);
    if (/@db\.[^/]+\.supabase\.co/.test(env.databaseUrl)) {
      console.error('This is Supabase\'s direct address, which many hosts cannot reach. Use the "Session pooler" address instead.');
    }
    process.exit(1);
  }
  deleteOldEvents();
  setInterval(deleteOldEvents, DAY).unref();

  app.listen(env.port, () => {
    console.log(`Libas Studio API running on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
  });
};

start();
