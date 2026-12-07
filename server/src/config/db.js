const mongoose = require('mongoose')

/**
 * Connects to MongoDB using MONGODB_URI from environment variables.
 * Keeps connection resilient and logs clear status for operators.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in server/.env')
  }

  mongoose.set('strictQuery', true)

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  })

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`)
  return conn
}

module.exports = { connectDB }
