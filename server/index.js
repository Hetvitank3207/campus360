require('dotenv').config()
const app = require('./src/app')
const { connectDB } = require('./src/config/db')

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await connectDB()
    const server = app.listen(PORT, () => {
      console.log(`Campus360 API listening on http://localhost:${PORT}`)
    })

    const shutdown = () => {
      console.log('Shutting down Campus360 API...')
      server.close(() => process.exit(0))
    }

    process.on('SIGINT', shutdown)
    process.on('SIGTERM', shutdown)
  } catch (err) {
    console.error('Failed to start server:', err.message)
    console.error(
      'Check MONGODB_URI in server/.env and verify your MongoDB instance is reachable.'
    )
    process.exit(1)
  }
}

startServer()
