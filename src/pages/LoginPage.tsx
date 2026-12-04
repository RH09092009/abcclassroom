import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Mail, KeyRound, ArrowRight, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { validateEmail } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from = (location.state as any)?.from?.pathname || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailErr = validateEmail(email);
    if (emailErr) { setError(emailErr); return; }
    if (!passcode) { setError('Please enter your passcode'); return; }

    setLoading(true);
    const { error: signInErr, role } = await signIn(email, passcode);
    setLoading(false);

    if (signInErr) {
      setError(signInErr);
      return;
    }

    toast('Welcome back!', 'success');

    if (role === 'admin') navigate('/admin', { replace: true });
    else if (role === 'mentor') navigate('/mentor', { replace: true });
    else if (from) navigate(from, { replace: true });
    else navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left visual panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-light opacity-10" />
        <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-primary-400/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-accent-400/20 blur-3xl" />
        <div className="relative flex flex-col justify-between p-12 text-white">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-extrabold">ABC CLASSROOM</span>
          </Link>
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-tight text-balance">
              Welcome back to your learning journey
            </h1>
            <p className="mt-4 text-primary-100 text-lg leading-relaxed max-w-md">
              Sign in to access your courses, recorded classes, notes, and assignments.
            </p>
            <div className="mt-8 flex items-center gap-6">
              {[
                { icon: '2,500+', label: 'Students' },
                { icon: '120+', label: 'Courses' },
                { icon: '4.9★', label: 'Rating' },
              ].map((s) => (
                <div key={s.label}>
                  <p className="font-display text-2xl font-extrabold">{s.icon}</p>
                  <p className="text-xs text-primary-200">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-primary-200">© {new Date().getFullYear()} ABC CLASSROOM</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-ink-50">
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
            <h2 className="font-display text-2xl font-extrabold text-ink-900">Sign In</h2>
            <p className="mt-1.5 text-sm text-ink-500">Enter your email and passcode to continue</p>

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-error-50 px-4 py-3 ring-1 ring-error-200 animate-fade-in">
                <AlertCircle className="h-5 w-5 text-error-500 shrink-0 mt-0.5" />
                <p className="text-sm text-error-700">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail className="h-4 w-4" />}
                autoComplete="email"
              />
              <div className="relative">
                <Input
                  label="Passcode"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Enter your passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  icon={<KeyRound className="h-4 w-4" />}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <Button type="submit" className="w-full" size="lg" loading={loading}>
                Sign In <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-500">
              Don't have an account?{' '}
              <Link to="/signup" className="font-semibold text-primary-600 hover:text-primary-700">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
