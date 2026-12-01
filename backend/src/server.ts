import { app, bookingsService } from './app.js'
import { startCompleteBookingsJob } from './jobs/completeBookingsJob.js'

const port = Number(process.env.PORT ?? 3000)

startCompleteBookingsJob(bookingsService)

app.listen(port, () => {
  console.log(`http://localhost:${port}`)
})
