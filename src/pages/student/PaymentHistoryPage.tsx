import { useEffect, useState } from 'react';
import { CreditCard, Download, FileText, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { PaymentRequest, Invoice } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatMoney, formatDateTime } from '@/utils/helpers';
import { generateInvoicePDF } from '@/utils/pdf';
import { toast } from '@/components/ui/Toast';

export function PaymentHistoryPage() {
  const { profile } = useAuth();
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const [pays, invs] = await Promise.all([
        supabase.from('payment_requests').select('*, course:courses(*)').eq('student_id', profile.id).order('created_at', { ascending: false }),
        supabase.from('invoices').select('*, course:courses(*)').eq('student_id', profile.id).order('created_at', { ascending: false }),
      ]);
      setPayments(pays.data as PaymentRequest[] ?? []);
      setInvoices(invs.data as Invoice[] ?? []);
      setLoading(false);
    })();
  }, [profile]);

  const handleDownloadInvoice = (invoice: Invoice) => {
    if (!invoice.course || !profile) return;
    generateInvoicePDF({
      invoiceNumber: invoice.invoice_number,
      studentName: profile.name,
      studentEmail: profile.email,
      courseTitle: invoice.course.title,
      amount: invoice.amount,
      date: invoice.created_at,
    });
    toast('Invoice downloaded', 'success');
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Payment History</h1>
        <p className="text-sm text-ink-500 mt-1">Track your payment requests and download invoices</p>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-8 w-8" />}
          title="No payments yet"
          description="Your payment history will appear here once you enroll in a course."
        />
      ) : (
        <div className="space-y-4">
          {payments.map((p) => {
            const invoice = invoices.find((i) => i.payment_request_id === p.id);
            return (
              <Card key={p.id} className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 ${
                      p.status === 'approved' ? 'bg-success-100 text-success-600' :
                      p.status === 'rejected' ? 'bg-error-100 text-error-600' :
                      'bg-warning-100 text-warning-600'
                    }`}>
                      {p.status === 'approved' ? <CheckCircle2 className="h-5 w-5" /> :
                       p.status === 'rejected' ? <XCircle className="h-5 w-5" /> :
                       <Clock className="h-5 w-5" />}
                    </div>
                    <div>
                      <p className="font-semibold text-ink-900">{p.course?.title || 'Course'}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-500">
                        <span>{formatDateTime(p.created_at)}</span>
                        <span className="flex items-center gap-1"><CreditCard className="h-3 w-3" /> {p.payment_method}</span>
                        <span>TxID: {p.transaction_id}</span>
                        <span className="font-semibold text-ink-700">{formatMoney(p.amount)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                    <Badge variant={p.status === 'approved' ? 'success' : p.status === 'rejected' ? 'error' : 'warning'}>
                      {p.status}
                    </Badge>
                    {invoice && p.status === 'approved' && (
                      <button
                        onClick={() => handleDownloadInvoice(invoice)}
                        className="flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700"
                      >
                        <Download className="h-4 w-4" /> Invoice PDF
                      </button>
                    )}
                  </div>
                </div>
                {p.status === 'rejected' && p.admin_note && (
                  <div className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-xs text-error-700">
                    Note: {p.admin_note}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
