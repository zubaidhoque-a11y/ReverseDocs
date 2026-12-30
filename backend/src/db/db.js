const mongoose = require('mongoose');
const env = require('../config/env');

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${connection.connection.host}`);
    return connection;
  } catch {
    console.error('MongoDB connection failed. Check the URI, network access, and database credentials.');
    throw new Error('MongoDB connection failed.');
  }
};

module.exports = connectDB;
