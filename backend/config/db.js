const mongoose = require('mongoose');

/**
 * Establishes a connection to MongoDB Atlas using Mongoose.
 * Skips connection if MONGODB_URI is not configured so local health checks
 * can still be verified during initial setup.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || mongoUri === 'your_mongodb_connection_string') {
    console.warn('MONGODB_URI is not configured. Skipping MongoDB connection.');
    return null;
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
