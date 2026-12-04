import { useEffect, useState } from 'react';
import { Bell, Check, Trash2, BellOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Notification } from '@/types';
import { Card } from '@/components/ui/Card';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { timeAgo } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

export function NotificationsPage() {
  const { profile } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false });
    setNotifications(data as Notification[] ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [profile]);

  const markAllRead = async () => {
    if (!profile) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', profile.id).eq('read', false);
    load();
    toast('All notifications marked as read', 'success');
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from('notifications').delete().eq('id', id);
    load();
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Notifications</h1>
          <p className="text-sm text-ink-500 mt-1">{unread} unread notification{unread !== 1 ? 's' : ''}</p>
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700">
            <Check className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon={<BellOff className="h-8 w-8" />} title="No notifications" description="You'll be notified when new classes, notes, or announcements are posted." />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card key={n.id} className={`p-4 ${!n.read ? 'ring-primary-200 bg-primary-50/30' : ''}`}>
              <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${!n.read ? 'bg-primary-600 text-white' : 'bg-ink-100 text-ink-400'}`}>
                  <Bell className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-ink-900">{n.title}</p>
                    <span className="text-xs text-ink-400 shrink-0">{timeAgo(n.created_at)}</span>
                  </div>
                  <p className="text-sm text-ink-600 mt-0.5">{n.message}</p>
                  <div className="mt-2 flex gap-2">
                    {!n.read && (
                      <button onClick={() => markRead(n.id)} className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1">
                        <Check className="h-3 w-3" /> Mark read
                      </button>
                    )}
                    <button onClick={() => remove(n.id)} className="text-xs font-semibold text-error-500 hover:text-error-700 flex items-center gap-1">
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
