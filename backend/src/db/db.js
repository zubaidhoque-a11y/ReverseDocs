const mongoose = require('mongoose');
const env = require('../config/env');

let connectionPromise;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose.connect(env.mongoUri)
    .then((connection) => {
      console.log(`MongoDB connected: ${connection.connection.host}`);
      return connection;
    })
    .catch(() => {
      console.error('MongoDB connection failed. Check the URI, network access, and database credentials.');
      throw new Error('MongoDB connection failed.');
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
};

module.exports = connectDB;
