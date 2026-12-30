const dotenv = require('dotenv');

dotenv.config();

const portValue = process.env.PORT || '5001';
const port = Number(portValue);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const nodeEnv = process.env.NODE_ENV || 'development';
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri || mongoUri === 'your_mongodb_connection_string') {
  throw new Error('MONGODB_URI must be configured.');
}

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('replace_with_')) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters.');
}

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
try {
  new URL(clientUrl);
} catch {
  throw new Error('CLIENT_URL must be a valid URL.');
}

module.exports = Object.freeze({
  port,
  nodeEnv,
  mongoUri,
  jwtSecret,
  groqApiKey: process.env.GROQ_API_KEY,
  clientUrl,
});
