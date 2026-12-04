import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, CheckCircle2, AlertCircle, Phone, Hash, Image as ImageIcon, Loader2, ArrowRight } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { supabase } from '@/lib/supabase';
import { formatMoney } from '@/utils/helpers';
import type { Course, PaymentMethod } from '@/types';
import { toast } from '@/components/ui/Toast';

interface Props {
  open: boolean;
  onClose: () => void;
  course: Course;
  paymentMethods: PaymentMethod[];
  studentName: string;
  studentId: string;
}

export function EnrollmentModal({ open, onClose, course, paymentMethods, studentName, studentId }: Props) {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [method, setMethod] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalPrice = course.price - course.discount;

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) { setError('Please upload an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5MB'); return; }
    setScreenshot(file);
    setScreenshotPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleSubmit = async () => {
    setError(null);
    if (!method) { setError('Please select a payment method'); return; }
    if (!senderPhone) { setError('Please enter your sender phone number'); return; }
    if (!transactionId) { setError('Please enter the transaction ID'); return; }

    setLoading(true);
    try {
      let screenshotPath: string | null = null;
      if (screenshot) {
        const ext = screenshot.name.split('.').pop();
        const path = `${studentId}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('payment-screenshots').upload(path, screenshot);
        if (upErr) throw new Error('Failed to upload screenshot');
        screenshotPath = path;
      }

      const { error: insErr } = await supabase.from('payment_requests').insert({
        student_id: studentId,
        course_id: course.id,
        payment_method: method,
        sender_phone: senderPhone,
        student_name: studentName,
        transaction_id: transactionId,
        screenshot_path: screenshotPath,
        amount: finalPrice,
        status: 'pending',
      });

      if (insErr) throw insErr;

      toast('Payment submitted! Admin will review and approve shortly.', 'success');
      onClose();
      navigate('/dashboard/payments');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const selectedMethod = paymentMethods.find((pm) => pm.method === method);

  return (
    <Modal open={open} onClose={onClose} title="Enroll in Course" size="lg">
      <div className="space-y-5">
        {/* Course summary */}
        <div className="flex items-center gap-4 rounded-xl bg-primary-50 p-4 ring-1 ring-primary-100">
          {course.poster && <img src={course.poster} alt="" className="h-16 w-16 rounded-lg object-cover" />}
          <div className="flex-1">
            <p className="font-semibold text-ink-900">{course.title}</p>
            <p className="text-sm text-ink-500">{course.duration || 'Self-paced'} • {course.language}</p>
          </div>
          <div className="text-right">
            <p className="font-display text-xl font-extrabold text-primary-600">{formatMoney(finalPrice)}</p>
            {course.discount > 0 && <p className="text-xs text-ink-400 line-through">{formatMoney(course.price)}</p>}
          </div>
        </div>

        {/* Payment instructions */}
        <div className="rounded-xl bg-ink-50 p-4">
          <h4 className="text-sm font-bold text-ink-900 mb-2">How to pay:</h4>
          <ol className="text-sm text-ink-600 space-y-1.5 list-decimal list-inside">
            <li>Select your payment method below</li>
            <li>Send <span className="font-semibold text-primary-600">{formatMoney(finalPrice)}</span> to the displayed number</li>
            <li>Enter your sender phone number and transaction ID</li>
            <li>Optionally upload a screenshot of the transaction</li>
            <li>Submit and wait for admin approval</li>
          </ol>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-error-50 px-4 py-3 ring-1 ring-error-200">
            <AlertCircle className="h-5 w-5 text-error-500 shrink-0 mt-0.5" />
            <p className="text-sm text-error-700">{error}</p>
          </div>
        )}

        {/* Payment method selection */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-ink-700">Payment Method</label>
          <div className="grid grid-cols-3 gap-2.5">
            {paymentMethods.map((pm) => (
              <button
                key={pm.id}
                onClick={() => setMethod(pm.method)}
                className={`rounded-xl p-3 text-center ring-1 transition-all ${
                  method === pm.method
                    ? 'bg-primary-600 text-white ring-primary-600'
                    : 'bg-white ring-ink-200 hover:ring-primary-300 text-ink-700'
                }`}
              >
                <p className="text-sm font-bold">{pm.label}</p>
              </button>
            ))}
          </div>
        </div>

        {selectedMethod && (
          <div className="flex items-center justify-between rounded-xl bg-primary-50 p-4 ring-1 ring-primary-100 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-white">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-ink-500">Send money to this {selectedMethod.label} number</p>
                <p className="font-mono font-bold text-lg text-ink-900">{selectedMethod.phone}</p>
              </div>
            </div>
          </div>
        )}

        {/* Form fields */}
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Your Sender Phone Number"
            placeholder="01XXXXXXXXX"
            value={senderPhone}
            onChange={(e) => setSenderPhone(e.target.value)}
            icon={<Phone className="h-4 w-4" />}
            maxLength={11}
          />
          <Input
            label="Transaction ID"
            placeholder="e.g. ABC123XYZ"
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
            icon={<Hash className="h-4 w-4" />}
          />
        </div>

        {/* Screenshot upload */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-ink-700">Payment Screenshot <span className="text-ink-400 font-normal">(optional)</span></label>
          {screenshotPreview ? (
            <div className="relative rounded-xl overflow-hidden ring-1 ring-ink-200">
              <img src={screenshotPreview} alt="Screenshot" className="w-full max-h-48 object-cover" />
              <button
                onClick={() => { setScreenshot(null); setScreenshotPreview(null); }}
                className="absolute top-2 right-2 rounded-lg bg-ink-950/60 p-1.5 text-white hover:bg-ink-950/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 py-6 text-ink-400 hover:border-primary-300 hover:bg-primary-50/30 transition-colors"
            >
              <ImageIcon className="h-6 w-6" />
              <span className="text-sm font-medium">Click to upload screenshot</span>
              <span className="text-xs text-ink-400">PNG, JPG up to 5MB</span>
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>

        <div className="flex items-center gap-2.5 rounded-xl bg-success-50 p-3 ring-1 ring-success-200">
          <CheckCircle2 className="h-4 w-4 text-success-500 shrink-0" />
          <p className="text-xs text-success-700">After approval, you'll get instant access to all course materials and a downloadable invoice.</p>
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={handleSubmit} loading={loading} className="flex-1">
            Submit Payment <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
