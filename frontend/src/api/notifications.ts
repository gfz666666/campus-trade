import client from './client';

export async function getNotifications(unreadOnly = false) {
  const res = await client.get('/notifications', { params: { unread_only: unreadOnly } });
  return res.data;
}

export async function getUnreadCount() {
  const res = await client.get('/notifications/unread-count');
  return res.data;
}

export async function markRead(notifId?: string) {
  const res = await client.post('/notifications/read', null, { params: { notif_id: notifId } });
  return res.data;
}
