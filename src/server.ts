import cron from 'node-cron';
import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { processAutoReminders } from './controllers/notificationController.js';

const startServer = async () => {
  await connectDB();

  // Daily rent reminder cron job at 9:00 AM IST
  cron.schedule(
    '0 9 * * *',
    async () => {
      try {
        const result = await processAutoReminders();
        console.log(
          `[Cron] Auto reminders sent: ${result.sentCount} (checked ${result.checked} due entries)`
        );
      } catch (err) {
        console.error('[Cron] Auto reminder failed:', err);
      }
    },
    { timezone: 'Asia/Kolkata' }
  );

  app.listen(env.PORT, () => {
    console.log(`🚀 [Rentro Backend] running on http://localhost:${env.PORT}`);
  });
};

startServer();
