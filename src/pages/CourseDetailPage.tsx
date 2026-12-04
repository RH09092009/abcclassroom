import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  GraduationCap, Clock, Users, BookOpen, Video, FileText, Award, ArrowLeft,
  ArrowRight, CheckCircle2, Star, Globe, Tag, AlertCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Course, PaymentMethod } from '@/types';
import { formatMoney } from '@/utils/helpers';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { EnrollmentModal } from '@/components/EnrollmentModal';
import { toast } from '@/components/ui/Toast';

export function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [hasPending, setHasPending] = useState(false);
  const [videoCount, setVideoCount] = useState(0);
  const [pdfCount, setPdfCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('courses')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (!data) { setLoading(false); return; }
      setCourse(data as Course);

      const [pm, vids, pdfs, assigns] = await Promise.all([
        supabase.from('payment_methods').select('*').eq('active', true),
        supabase.from('course_videos').select('id', { count: 'exact', head: true }).eq('course_id', data.id),
        supabase.from('pdf_notes').select('id', { count: 'exact', head: true }).eq('course_id', data.id),
        supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('course_id', data.id),
      ]);
      setPaymentMethods(pm.data as PaymentMethod[] ?? []);
      setVideoCount(vids.count ?? 0);
      setPdfCount(pdfs.count ?? 0);
      setAssignmentCount(assigns.count ?? 0);

      if (user) {
        const [enr, pend] = await Promise.all([
          supabase.from('enrollments').select('id').eq('student_id', user.id).eq('course_id', data.id).maybeSingle(),
          supabase.from('payment_requests').select('id').eq('student_id', user.id).eq('course_id', data.id).eq('status', 'pending').maybeSingle(),
        ]);
        setEnrolled(!!enr.data);
        setHasPending(!!pend.data);
      }
      setLoading(false);
    })();
  }, [slug, user]);

  if (loading) return <div className="flex justify-center py-32"><Spinner size={32} /></div>;
  if (!course) return <EmptyState icon={<GraduationCap className="h-8 w-8" />} title="Course not found" description="The course you're looking for doesn't exist or has been removed." action={<Button onClick={() => navigate('/courses')}>Browse Courses</Button>} />;

  const finalPrice = course.price - course.discount;

  const handleEnrollClick = () => {
    if (!user) {
      toast('Please sign in to enroll', 'info');
      navigate('/login', { state: { from: { pathname: `/courses/${course.slug}` } } });
      return;
    }
    setEnrollOpen(true);
  };

  return (
    <div className="min-h-screen bg-ink-50">
      {/* Hero */}
      <div className="bg-gradient-to-br from-ink-900 to-primary-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-light opacity-5" />
        {course.banner && (
          <div className="absolute inset-0 opacity-20">
            <img src={course.banner} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm text-primary-200 hover:text-white mb-6">
            <ArrowLeft className="h-4 w-4" /> Back to Courses
          </Link>
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <Badge className="bg-white/15 text-white">{course.category}</Badge>
                {course.featured && <Badge className="bg-accent-500 text-white"><Star className="h-3 w-3" /> Featured</Badge>}
              </div>
              <h1 className="font-display text-3xl lg:text-4xl font-extrabold text-balance">{course.title}</h1>
              <p className="mt-3 text-ink-300 leading-relaxed max-w-2xl">{course.description}</p>
              <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
                {course.instructor && (
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15"><GraduationCap className="h-4 w-4" /></div>
                    <span>{course.instructor}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary-300" /> {course.duration || 'Self-paced'}</div>
                <div className="flex items-center gap-1.5"><Globe className="h-4 w-4 text-primary-300" /> {course.language}</div>
                <div className="flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-primary-300" /> {course.total_classes || videoCount} Classes</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <h2 className="font-display text-xl font-bold text-ink-900 mb-3">Course Overview</h2>
              <p className="text-ink-600 leading-relaxed">{course.description}</p>
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-xl font-bold text-ink-900 mb-4">What's Included</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { icon: Video, label: 'Recorded Classes', count: videoCount },
                  { icon: FileText, label: 'PDF Notes', count: pdfCount },
                  { icon: BookOpen, label: 'Assignments', count: assignmentCount },
                  { icon: Award, label: 'Certificate', count: 'Yes' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3 rounded-xl bg-ink-50 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-600">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{item.label}</p>
                      <p className="text-xs text-ink-500">{item.count} {typeof item.count === 'number' && item.count === 0 ? '(coming soon)' : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-xl font-bold text-ink-900 mb-4">Payment Methods</h2>
              <div className="space-y-3">
                {paymentMethods.map((pm) => (
                  <div key={pm.id} className="flex items-center justify-between rounded-xl bg-ink-50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-700 font-bold text-sm">
                        {pm.label.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-ink-900">{pm.label}</p>
                        <p className="text-xs text-ink-500">Send money to</p>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-ink-900">{pm.phone}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-xl bg-accent-50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-700">
                      <Tag className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-ink-900">Helpline</p>
                  </div>
                  <span className="font-mono font-bold text-ink-900">01983663673</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-20">
              {course.poster && (
                <div className="mb-4 rounded-xl overflow-hidden -mt-6 -mx-6 h-40">
                  <img src={course.poster} alt={course.title} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="mb-4">
                {course.discount > 0 ? (
                  <>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-extrabold text-primary-600">{formatMoney(finalPrice)}</span>
                      <span className="text-lg text-ink-400 line-through">{formatMoney(course.price)}</span>
                    </div>
                    <Badge variant="success" className="mt-2">Save {formatMoney(course.discount)}</Badge>
                  </>
                ) : (
                  <span className="font-display text-3xl font-extrabold text-primary-600">{course.price === 0 ? 'Free' : formatMoney(course.price)}</span>
                )}
              </div>

              {enrolled ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 rounded-xl bg-success-50 p-3 ring-1 ring-success-200">
                    <CheckCircle2 className="h-5 w-5 text-success-500" />
                    <p className="text-sm font-semibold text-success-700">You're enrolled!</p>
                  </div>
                  <Button className="w-full" onClick={() => navigate(`/dashboard/learn/${course.id}`)}>
                    Go to Course <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              ) : hasPending ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 rounded-xl bg-warning-50 p-3 ring-1 ring-warning-200">
                    <AlertCircle className="h-5 w-5 text-warning-500" />
                    <p className="text-sm font-semibold text-warning-700">Payment pending approval</p>
                  </div>
                  <Button variant="secondary" className="w-full" onClick={() => navigate('/dashboard/payments')}>
                    View Payment Status
                  </Button>
                </div>
              ) : (
                <Button className="w-full" size="lg" onClick={handleEnrollClick}>
                  Enroll Now <ArrowRight className="h-4 w-4" />
                </Button>
              )}

              <div className="mt-5 pt-5 border-t border-ink-100 space-y-2.5">
                {[
                  'Full lifetime access',
                  'Access on mobile and desktop',
                  'Certificate of completion',
                  'Downloadable PDF notes',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-success-500 shrink-0" />
                    <span className="text-sm text-ink-600">{item}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {course && (
        <EnrollmentModal
          open={enrollOpen}
          onClose={() => setEnrollOpen(false)}
          course={course}
          paymentMethods={paymentMethods}
          studentName={profile?.name || ''}
          studentId={user?.id || ''}
        />
      )}
    </div>
  );
}
