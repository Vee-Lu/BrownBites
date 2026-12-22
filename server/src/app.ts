import cors from 'cors'
import express from 'express'
import { healthRouter } from './routes/health.routes'
import diningLocationRoutes from './routes/diningLocationRoutes'
import menuRoutes from './routes/menuRoutes'
import foodRoutes from './routes/foodRoutes'
import { currentUser } from './middleware/currentUser'
import { notFound } from './middleware/notFound'
import { errorHandler } from './middleware/errorHandler'

const app = express()

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  }),
)
app.use(express.json())
// Order matters: Express runs middleware top to bottom.
app.use(currentUser) // before the routes, so handlers can read req.userId

app.use('/api/v1', healthRouter)
app.use('/api/v1/dining-locations', diningLocationRoutes)
app.use('/api/v1/dining-locations', menuRoutes);
app.use('/api/v1/menus', foodRoutes);

app.use(notFound)     // after all routes: only reached when none matched
app.use(errorHandler) // last: the four-argument error handler

export default app
