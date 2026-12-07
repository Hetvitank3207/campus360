const cors = require('cors')
const express = require('express')
const mongoose = require('mongoose')
const { eventBus } = require('./events/eventBus')
const { errorHandler, notFound } = require('./middleware/errorHandler')
const { createRateLimiter, securityHeaders } = require('./middleware/security')
const authRoutes = require('./routes/authRoutes')
const bookingRoutes = require('./routes/bookingRoutes')
const complaintRoutes = require('./routes/complaintRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const resourceRoutes = require('./routes/resourceRoutes')
const userRoutes = require('./routes/userRoutes')
const { appCache } = require('./utils/cache')

const app = express()

app.disable('x-powered-by')
app.use(securityHeaders)
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting']
  res.json({
    success: true,
    service: 'Campus360 API',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    cache: appCache.stats(),
    asyncEvents: eventBus.getMetrics(),
    timestamp: new Date().toISOString(),
  })
})

const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 60 })

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/complaints', complaintRoutes)
app.use('/api/resources', resourceRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/users', userRoutes)
app.use('/api/notifications', notificationRoutes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
