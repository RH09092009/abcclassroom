import { useEffect, useState } from 'react';
import { CreditCard, Check, X, Eye, Search, Phone, Hash, Calendar, User as UserIcon, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { PaymentRequest } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatMoney, formatDateTime, generateInvoiceNumber, getSignedUrl } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

export function AdminPayments() {
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PaymentRequest | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [rejectModal, setRejectModal] = useState(false);

  const load = async () => {
    const { data } = await supabase
      .from('payment_requests')
      .select('*, course:courses(*), profile:profiles(*)')
      .order('created_at', { ascending: false });
    setPayments(data as PaymentRequest[] ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (p: PaymentRequest) => {
    setActionLoading(true);
    try {
      // Check if already enrolled
      const { data: existing } = await supabase.from('enrollments').select('id').eq('student_id', p.student_id).eq('course_id', p.course_id).maybeSingle();
      if (existing) {
        toast('Student is already enrolled in this course', 'warning');
        setActionLoading(false);
        return;
      }

      // Create enrollment
      const { error: enrErr } = await supabase.from('enrollments').insert({
        student_id: p.student_id,
        course_id: p.course_id,
        payment_request_id: p.id,
        status: 'active',
        progress: 0,
      });
      if (enrErr) throw enrErr;

      // Create invoice
      const { error: invErr } = await supabase.from('invoices').insert({
        invoice_number: generateInvoiceNumber(),
        student_id: p.student_id,
        course_id: p.course_id,
        payment_request_id: p.id,
        amount: p.amount,
      });
      if (invErr) throw invErr;

      // Update payment status
      const { error: payErr } = await supabase.from('payment_requests').update({ status: 'approved' }).eq('id', p.id);
      if (payErr) throw payErr;

      // Notify student
      await supabase.from('notifications').insert({
        user_id: p.student_id,
        title: 'Enrollment Approved!',
        message: `Your enrollment for "${p.course?.title}" has been approved. You can now access all course materials.`,
        type: 'success',
        read: false,
      });

      toast('Payment approved — student enrolled and notified', 'success');
      setSelected(null);
      load();
    } catch (err: any) {
      toast(err.message || 'Failed to approve', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      const { error } = await supabase.from('payment_requests').update({ status: 'rejected', admin_note: rejectNote }).eq('id', selected.id);
      if (error) throw error;

      await supabase.from('notifications').insert({
        user_id: selected.student_id,
        title: 'Payment Rejected',
        message: `Your payment for "${selected.course?.title}" was rejected.${rejectNote ? ` Note: ${rejectNote}` : ''}`,
        type: 'error',
        read: false,
      });

      toast('Payment rejected — student notified', 'success');
      setRejectModal(false); setRejectNote(''); setSelected(null);
      load();
    } catch (err: any) {
      toast(err.message || 'Failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = payments.filter((p) => {
    if (filter !== 'all' && p.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return p.student_name.toLowerCase().includes(q) || p.transaction_id.toLowerCase().includes(q) || p.sender_phone.includes(search);
    }
    return true;
  });

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  const counts = {
    all: payments.length,
    pending: payments.filter((p) => p.status === 'pending').length,
    approved: payments.filter((p) => p.status === 'approved').length,
    rejected: payments.filter((p) => p.status === 'rejected').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Enrollment Requests</h1>
        <p className="text-sm text-ink-500 mt-1">Review and approve student payment requests</p>
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              filter === f ? 'bg-primary-600 text-white' : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
            <Badge variant={filter === f ? 'neutral' : 'primary'} className={filter === f ? 'bg-white/20 text-white' : ''}>{counts[f]}</Badge>
          </button>
        ))}
      </div>

      <Input placeholder="Search by student name, transaction ID, or phone..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="h-4 w-4" />} />

      {filtered.length === 0 ? (
        <EmptyState icon={<CreditCard className="h-8 w-8" />} title="No enrollment requests" description="Payment requests from students will appear here." />
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 ${
                    p.status === 'approved' ? 'bg-success-100 text-success-600' :
                    p.status === 'rejected' ? 'bg-error-100 text-error-600' :
                    'bg-warning-100 text-warning-600'
                  }`}>
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-900">{p.student_name}</p>
                    <p className="text-sm text-ink-500 truncate">{p.course?.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-ink-500">
                      <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {p.transaction_id}</span>
                      <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {p.sender_phone}</span>
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDateTime(p.created_at)}</span>
                      <span className="font-semibold text-ink-700">{formatMoney(p.amount)}</span>
                      <Badge variant="neutral">{p.payment_method}</Badge>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={p.status === 'approved' ? 'success' : p.status === 'rejected' ? 'error' : 'warning'}>
                    {p.status}
                  </Badge>
                  <Button size="sm" variant="secondary" onClick={() => setSelected(p)}>
                    <Eye className="h-4 w-4" /> Details
                  </Button>
                  {p.status === 'pending' && (
                    <>
                      <Button size="sm" onClick={() => handleApprove(p)} loading={actionLoading}>
                        <Check className="h-4 w-4" /> Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => { setSelected(p); setRejectModal(true); }}>
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
              {p.status === 'rejected' && p.admin_note && (
                <div className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-xs text-error-700">Rejection note: {p.admin_note}</div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Detail modal */}
      {selected && !rejectModal && (
        <Modal open={!!selected} onClose={() => setSelected(null)} title="Payment Request Details" size="md">
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-ink-50 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-bold">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-ink-900">{selected.student_name}</p>
                <p className="text-sm text-ink-500">{selected.profile?.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-ink-50 p-3">
                <p className="text-xs text-ink-400">Course</p>
                <p className="font-semibold text-ink-900">{selected.course?.title}</p>
              </div>
              <div className="rounded-lg bg-ink-50 p-3">
                <p className="text-xs text-ink-400">Amount</p>
                <p className="font-semibold text-ink-900">{formatMoney(selected.amount)}</p>
              </div>
              <div className="rounded-lg bg-ink-50 p-3">
                <p className="text-xs text-ink-400">Payment Method</p>
                <p className="font-semibold text-ink-900 capitalize">{selected.payment_method}</p>
              </div>
              <div className="rounded-lg bg-ink-50 p-3">
                <p className="text-xs text-ink-400">Sender Phone</p>
                <p className="font-semibold text-ink-900">{selected.sender_phone}</p>
              </div>
              <div className="rounded-lg bg-ink-50 p-3 col-span-2">
                <p className="text-xs text-ink-400">Transaction ID</p>
                <p className="font-mono font-bold text-ink-900">{selected.transaction_id}</p>
              </div>
              <div className="rounded-lg bg-ink-50 p-3 col-span-2">
                <p className="text-xs text-ink-400">Date</p>
                <p className="font-semibold text-ink-900">{formatDateTime(selected.created_at)}</p>
              </div>
            </div>
            {selected.screenshot_path && (
              <div>
                <p className="text-sm font-medium text-ink-700 mb-2">Payment Screenshot</p>
                <button
                  onClick={async () => { const url = await getSignedUrl('payment-screenshots', selected.screenshot_path!); if (url) window.open(url, '_blank'); }}
                  className="flex items-center gap-2 text-sm font-semibold text-primary-600 hover:text-primary-700"
                >
                  <ImageIcon className="h-4 w-4" /> View screenshot
                </button>
              </div>
            )}
            {selected.status === 'pending' && (
              <div className="flex gap-3 pt-2">
                <Button variant="danger" onClick={() => setRejectModal(true)} className="flex-1">
                  <X className="h-4 w-4" /> Reject
                </Button>
                <Button onClick={() => handleApprove(selected)} loading={actionLoading} className="flex-1">
                  <Check className="h-4 w-4" /> Approve & Enroll
                </Button>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Reject modal */}
      {rejectModal && (
        <Modal open={rejectModal} onClose={() => { setRejectModal(false); setRejectNote(''); }} title="Reject Payment Request" size="sm">
          <div className="space-y-4">
            <p className="text-sm text-ink-600">Are you sure you want to reject this payment request from <span className="font-semibold">{selected?.student_name}</span>?</p>
            <Textarea label="Rejection note (optional)" value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} rows={3} placeholder="Reason for rejection..." />
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => { setRejectModal(false); setRejectNote(''); }} className="flex-1">Cancel</Button>
              <Button variant="danger" onClick={handleReject} loading={actionLoading} className="flex-1">Confirm Reject</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
