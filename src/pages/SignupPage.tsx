import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, KeyRound, User, Phone, ArrowRight, Eye, EyeOff, AlertCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { validateEmail, validatePhone, validatePasscode } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

export function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const newErrors: Record<string, string | null> = {
      name: name.trim().length < 2 ? 'Please enter your full name' : null,
      email: validateEmail(email),
      phone: validatePhone(phone),
      passcode: validatePasscode(passcode),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setLoading(true);
    const { error } = await signUp({ email, passcode, name, phone });
    setLoading(false);

    if (error) {
      setServerError(error);
      return;
    }

    toast('Account created! Welcome to ABC CLASSROOM.', 'success');
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <div className="flex-1 flex items-center justify-center p-6 bg-ink-50 order-2 lg:order-1">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 text-center">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-display text-xl font-extrabold text-ink-900">ABC CLASSROOM</span>
            </Link>
          </div>

          <div className="animate-slide-up">
            <h2 className="font-display text-2xl font-extrabold text-ink-900">Create Your Account</h2>
            <p className="mt-1.5 text-sm text-ink-500">Join thousands of students learning with ABC CLASSROOM</p>

            {serverError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-error-50 px-4 py-3 ring-1 ring-error-200 animate-fade-in">
                <AlertCircle className="h-5 w-5 text-error-500 shrink-0 mt-0.5" />
                <p className="text-sm text-error-700">{serverError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Full Name"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                icon={<User className="h-4 w-4" />}
                error={errors.name}
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail className="h-4 w-4" />}
                error={errors.email}
              />
              <Input
                label="Phone Number"
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                icon={<Phone className="h-4 w-4" />}
                error={errors.phone}
                maxLength={11}
              />
              <div className="relative">
                <Input
                  label="5-Digit Passcode"
                  type={showPass ? 'text' : 'password'}
                  placeholder="e.g. 12345"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  icon={<KeyRound className="h-4 w-4" />}
                  error={errors.passcode}
                  maxLength={5}
                  inputMode="numeric"
                  pattern="\d{5}"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-primary-50 px-4 py-3 ring-1 ring-primary-100">
                <ShieldCheck className="h-4 w-4 text-primary-500 shrink-0 mt-0.5" />
                <p className="text-xs text-primary-700">Your passcode is a 5-digit number that secures your account. Keep it safe — you'll use it to sign in.</p>
              </div>

              <Button type="submit" className="w-full" size="lg" loading={loading}>
                Create Account <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-500">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 relative overflow-hidden order-1 lg:order-2">
        <div className="absolute inset-0 bg-grid-light opacity-10" />
        <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-accent-400/20 blur-3xl" />
        <div className="relative flex flex-col justify-between p-12 text-white">
          <Link to="/" className="flex items-center gap-2.5 self-end">
            <span className="font-display text-lg font-extrabold">ABC CLASSROOM</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
              <GraduationCap className="h-5 w-5" />
            </div>
          </Link>
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-tight text-balance">
              Start your learning journey today
            </h1>
            <p className="mt-4 text-primary-100 text-lg leading-relaxed max-w-md">
              Create a free account, browse courses, and enroll with secure local payment methods. Get instant access after approval.
            </p>
            <div className="mt-8 space-y-3">
              {['Access 120+ expert-led courses', 'Secure bKash, Nagad & Rocket payments', 'Download PDF notes & watch recorded classes', 'Get verified certificates'].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                    <ArrowRight className="h-3 w-3" />
                  </div>
                  <span className="text-sm text-primary-100">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-primary-200">© {new Date().getFullYear()} ABC CLASSROOM</p>
        </div>
      </div>
    </div>
  );
}
