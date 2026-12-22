import { Response } from 'express';
import webpush from 'web-push';
import { PushSubscription } from '../models/PushSubscription.js';
import { RentEntry } from '../models/RentEntry.js';
import { Tenant } from '../models/Tenant.js';
import { env } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
}

export const getVapidPublicKey = async (_req: AuthenticatedRequest, res: Response) => {
  if (!env.VAPID_PUBLIC_KEY) {
    return sendError(res, 'Push notifications are not configured on the server.', 503);
  }
  return sendSuccess(res, 'VAPID public key fetched', { publicKey: env.VAPID_PUBLIC_KEY });
};

export const subscribe = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return sendError(res, 'Unauthorized', 401);
    }

    const { endpoint, keys } = req.body;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return sendError(res, 'Invalid push subscription object.', 400);
    }

    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { user: req.user.userId, endpoint, keys },
      { upsert: true, new: true }
    );

    return sendSuccess(res, 'Subscribed to push notifications successfully.', null, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const sendRentReminder = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
      return sendError(res, 'Push notifications are not configured on the server.', 503);
    }

    const { rentEntryId } = req.params;
    const rentEntry = await RentEntry.findById(rentEntryId).populate('tenant');
    if (!rentEntry) {
      return sendError(res, 'Rent entry not found', 404);
    }

    const tenantDoc = rentEntry.tenant as any;
    const tenant = tenantDoc?._id ? tenantDoc : await Tenant.findById(rentEntry.tenant);
    if (!tenant?.user) {
      return sendError(res, 'Tenant user account not found.', 404);
    }

    const subscriptions = await PushSubscription.find({ user: tenant.user });
    if (subscriptions.length === 0) {
      return sendError(res, 'Tenant has not enabled push notifications yet.', 404);
    }

    const dueAmount = rentEntry.totalAmount - (rentEntry.paidAmount || 0);
    const { lang: rawLang, customTitle, customBody } = req.body || {};
    const lang = rawLang === 'gu' ? 'gu' : 'en';
    const payload = JSON.stringify(
      customBody
        ? {
            title: customTitle || 'Rentro Reminder',
            body: customBody,
            url: '/tenant/payments',
          }
        : lang === 'gu'
        ? {
            title: 'ભાડા ચુકવણી રીમાઇન્ડર',
            body: `નમસ્તે ${tenant.name}, ${rentEntry.month} મહિનાનું તમારું ₹${dueAmount} ભાડું બાકી છે. કૃપા કરીને સમયસર ચુકવણી કરો.`,
            url: '/tenant/payments',
          }
        : {
            title: 'Rent Payment Reminder',
            body: `Hi ${tenant.name}, your rent of ₹${dueAmount} for ${rentEntry.month} is pending.`,
            url: '/tenant/payments',
          }
    );

    let sentCount = 0;
    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload
        );
        sentCount++;
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await PushSubscription.findByIdAndDelete(sub._id);
        }
      }
    }

    if (sentCount === 0) {
      return sendError(res, 'Could not deliver notification (expired subscription).', 410);
    }

    return sendSuccess(res, `Push reminder sent to ${sentCount} device(s).`, { sentCount });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const processAutoReminders = async (): Promise<{ checked: number; sentCount: number }> => {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    return { checked: 0, sentCount: 0 };
  }

  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endOfToday = new Date(startOfToday.getTime() + 86400000 - 1);
  const startOfIn3Days = new Date(startOfToday.getTime() + 3 * 86400000);
  const endOfIn3Days = new Date(startOfIn3Days.getTime() + 86400000 - 1);

  const entries = await RentEntry.find({
    status: { $in: ['Pending', 'Partial'] },
    $or: [
      { dueDate: { $gte: startOfToday, $lte: endOfToday } },
      { dueDate: { $gte: startOfIn3Days, $lte: endOfIn3Days } },
    ],
  }).populate('tenant');

  let sentCount = 0;

  for (const entry of entries) {
    const tenant = entry.tenant as any;
    if (!tenant?.user) continue;

    const subscriptions = await PushSubscription.find({ user: tenant.user });
    if (subscriptions.length === 0) continue;

    const isDueToday = entry.dueDate >= startOfToday && entry.dueDate <= endOfToday;
    const dueAmount = entry.totalAmount - (entry.paidAmount || 0);
    const body = isDueToday
      ? `Reminder: Your rent of ₹${dueAmount} for ${entry.month} is due today.`
      : `Hi ${tenant.name}, your rent of ₹${dueAmount} for ${entry.month} is due in 3 days.`;

    const payload = JSON.stringify({
      title: isDueToday ? 'Rent Due Today' : 'Upcoming Rent Reminder',
      body,
      url: '/tenant/payments',
    });

    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload
        );
        sentCount++;
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await PushSubscription.findByIdAndDelete(sub._id);
        }
      }
    }
  }

  return { checked: entries.length, sentCount };
};

export const sendAutoReminders = async (req: AuthenticatedRequest, res: Response) => {
  try {

    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
      return sendError(res, 'Push notifications are not configured on the server.', 503);
    }

    const result = await processAutoReminders();
    return sendSuccess(res, 'Auto reminders processed.', result);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
