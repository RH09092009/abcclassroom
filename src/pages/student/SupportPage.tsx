import { useEffect, useState } from 'react';
import { LifeBuoy, Plus, MessageSquare, Send, Upload, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { SupportTicket } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatDateTime, getSignedUrl } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

const categories = ['General', 'Payment Issue', 'Course Access', 'Technical Problem', 'Content Issue', 'Other'];

export function SupportPage() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('support_tickets')
      .select('*')
      .eq('student_id', profile.id)
      .order('created_at', { ascending: false });
    setTickets(data as SupportTicket[] ?? []);
    setLoading(false);
  };

  useEffect(() => { loadTickets(); }, [profile]);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) { toast('Please upload an image', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { toast('Image must be under 5MB', 'error'); return; }
    setScreenshot(file);
    setScreenshotPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!profile) return;
    if (!title.trim() || !message.trim()) { toast('Please fill in all fields', 'error'); return; }
    setSubmitting(true);
    try {
      let screenshotPath: string | null = null;
      if (screenshot) {
        const ext = screenshot.name.split('.').pop();
        const path = `${profile.id}/ticket_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('payment-screenshots').upload(path, screenshot);
        if (upErr) throw upErr;
        screenshotPath = path;
      }

      const { error } = await supabase.from('support_tickets').insert({
        student_id: profile.id,
        title: title.trim(),
        category,
        message: message.trim(),
        screenshot_path: screenshotPath,
        status: 'open',
      });
      if (error) throw error;

      toast('Support ticket submitted!', 'success');
      setModalOpen(false);
      setTitle(''); setCategory('General'); setMessage(''); setScreenshot(null); setScreenshotPreview(null);
      loadTickets();
    } catch (err: any) {
      toast(err.message || 'Failed to submit ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Support</h1>
          <p className="text-sm text-ink-500 mt-1">Submit your problems and get help from our team</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" /> New Ticket
        </Button>
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy className="h-8 w-8" />}
          title="No support tickets"
          description="If you have any problems, create a ticket and our team will help you."
          action={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> New Ticket</Button>}
        />
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => (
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
                      <span className="text-xs text-ink-400">{formatDateTime(t.created_at)}</span>
                    </div>
                  </div>
                </div>
                <Badge variant={t.status === 'open' ? 'warning' : t.status === 'answered' ? 'primary' : 'success'}>
                  {t.status}
                </Badge>
              </div>
              <p className="mt-3 text-sm text-ink-600">{t.message}</p>
              {t.screenshot_path && (
                <button onClick={async () => { const url = await getSignedUrl('payment-screenshots', t.screenshot_path!); if (url) window.open(url, '_blank'); }} className="mt-3 text-xs font-semibold text-primary-600">
                  View attached screenshot
                </button>
              )}
              {t.admin_reply && (
                <div className="mt-4 rounded-xl bg-primary-50 p-4 ring-1 ring-primary-100">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="h-4 w-4 text-primary-600" />
                    <p className="text-xs font-bold text-primary-700 uppercase tracking-wide">Admin Reply</p>
                  </div>
                  <p className="text-sm text-ink-700">{t.admin_reply}</p>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Support Ticket" size="md">
        <div className="space-y-4">
          <Input label="Title" placeholder="Brief summary of your problem" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Textarea label="Message" placeholder="Describe your problem in detail..." rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-700">Screenshot <span className="text-ink-400 font-normal">(optional)</span></label>
            {screenshotPreview ? (
              <div className="relative rounded-xl overflow-hidden ring-1 ring-ink-200">
                <img src={screenshotPreview} alt="" className="w-full max-h-40 object-cover" />
                <button onClick={() => { setScreenshot(null); setScreenshotPreview(null); }} className="absolute top-2 right-2 rounded-lg bg-ink-950/60 p-1.5 text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 py-6 text-ink-400 hover:border-primary-300 hover:bg-primary-50/30 transition-colors">
                <Upload className="h-6 w-6" />
                <span className="text-sm font-medium">Click to upload</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
              </label>
            )}
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleSubmit} loading={submitting} className="flex-1">
              <Send className="h-4 w-4" /> Submit
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
