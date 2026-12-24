require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const loadEnv = require('./config/env');

const env = loadEnv();

connectDB();

app.listen(env.port, () => {
  console.log(`Aam Admii API running on http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
});
