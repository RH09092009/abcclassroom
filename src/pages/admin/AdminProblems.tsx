import { useEffect, useState } from 'react';
import { LifeBuoy, Search, Check, X, Send, MessageSquare, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { SupportTicket } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatDateTime, getSignedUrl } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

export function AdminProblems() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'open' | 'answered' | 'closed'>('all');
  const [replying, setReplying] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const load = async () => {
    const { data } = await supabase
      .from('support_tickets')
      .select('*, profile:profiles(*)')
      .order('created_at', { ascending: false });
    setTickets(data as SupportTicket[] ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleReply = async (ticket: SupportTicket) => {
    if (!replyText.trim()) { toast('Please enter a reply', 'error'); return; }
    setActionLoading(true);
    try {
      const { error } = await supabase.from('support_tickets').update({
        admin_reply: replyText.trim(),
        status: 'answered',
        updated_at: new Date().toISOString(),
      }).eq('id', ticket.id);
      if (error) throw error;

      await supabase.from('notifications').insert({
        user_id: ticket.student_id,
        title: 'Support Reply',
        message: `Your ticket "${ticket.title}" has been answered. Check your support page.`,
        type: 'info',
        read: false,
      });

      toast('Reply sent', 'success');
      setReplying(null); setReplyText('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleClose = async (ticket: SupportTicket) => {
    const { error } = await supabase.from('support_tickets').update({ status: 'closed', updated_at: new Date().toISOString() }).eq('id', ticket.id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Ticket closed', 'success');
    load();
  };

  const filtered = tickets.filter((t) => {
    if (filter !== 'all' && t.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.message.toLowerCase().includes(q) || (t.profile?.name || '').toLowerCase().includes(q);
    }
    return true;
  });

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Problems</h1>
        <p className="text-sm text-ink-500 mt-1">Student support tickets and problems</p>
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {(['all', 'open', 'answered', 'closed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              filter === f ? 'bg-primary-600 text-white' : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <Input placeholder="Search tickets..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="h-4 w-4" />} />

      {filtered.length === 0 ? (
        <EmptyState icon={<LifeBuoy className="h-8 w-8" />} title="No support tickets" description="Student problems will appear here." />
      ) : (
        <div className="space-y-4">
          {filtered.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${
                    t.status === 'open' ? 'bg-warning-100 text-warning-600' :
                    t.status === 'answered' ? 'bg-primary-100 text-primary-600' :
                    'bg-success-100 text-success-600'
                  }`}>
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-900">{t.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="neutral">{t.category}</Badge>
                      <span className="text-xs text-ink-400">{t.profile?.name || 'Unknown'}</span>
                      <span className="text-xs text-ink-400">• {formatDateTime(t.created_at)}</span>
                    </div>
                  </div>
                </div>
                <Badge variant={t.status === 'open' ? 'warning' : t.status === 'answered' ? 'primary' : 'success'}>{t.status}</Badge>
              </div>

              <p className="mt-3 text-sm text-ink-600">{t.message}</p>

              {t.screenshot_path && (
                <button onClick={async () => { const url = await getSignedUrl('payment-screenshots', t.screenshot_path!); if (url) window.open(url, '_blank'); }} className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700">
                  <ImageIcon className="h-4 w-4" /> View screenshot
                </button>
              )}

              {t.admin_reply && (
                <div className="mt-3 rounded-xl bg-primary-50 p-3 ring-1 ring-primary-100">
                  <p className="text-xs font-bold text-primary-700 uppercase mb-1">Admin Reply</p>
                  <p className="text-sm text-ink-700">{t.admin_reply}</p>
                </div>
              )}

              {t.status !== 'closed' && (
                <div className="mt-4 pt-4 border-t border-ink-100">
                  {replying === t.id ? (
                    <div className="space-y-2">
                      <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={2} placeholder="Type your reply..." />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleReply(t)} loading={actionLoading}>
                          <Send className="h-4 w-4" /> Send Reply
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => { setReplying(null); setReplyText(''); }}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setReplying(t.id)}>
                        <Send className="h-4 w-4" /> Reply
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleClose(t)}>
                        <Check className="h-4 w-4" /> Close Ticket
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
