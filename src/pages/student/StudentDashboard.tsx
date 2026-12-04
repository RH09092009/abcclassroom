import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CreditCard, Bell, LifeBuoy, ArrowRight, TrendingUp, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Enrollment, PaymentRequest, Notification } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatMoney, formatDate, timeAgo } from '@/utils/helpers';
import { CourseCard } from '@/pages/HomePage';

export function StudentDashboard() {
  const { profile } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const [enr, pays, notifs] = await Promise.all([
        supabase.from('enrollments').select('*, course:courses(*)').eq('student_id', profile.id).eq('status', 'active').order('enrolled_at', { ascending: false }),
        supabase.from('payment_requests').select('*, course:courses(*)').eq('student_id', profile.id).order('created_at', { ascending: false }).limit(5),
        supabase.from('notifications').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(5),
      ]);
      setEnrollments(enr.data as Enrollment[] ?? []);
      setPayments(pays.data as PaymentRequest[] ?? []);
      setNotifications(notifs.data as Notification[] ?? []);
      setLoading(false);
    })();
  }, [profile]);

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  const pendingPayments = payments.filter((p) => p.status === 'pending').length;
  const recentCourses = enrollments.slice(0, 3);

  const stats = [
    { icon: BookOpen, label: 'Enrolled Courses', value: enrollments.length, color: 'bg-primary-100 text-primary-600' },
    { icon: CreditCard, label: 'Pending Payments', value: pendingPayments, color: 'bg-warning-100 text-warning-600' },
    { icon: CheckCircle2, label: 'Approved Payments', value: payments.filter((p) => p.status === 'approved').length, color: 'bg-success-100 text-success-600' },
    { icon: Bell, label: 'Notifications', value: notifications.filter((n) => !n.read).length, color: 'bg-accent-100 text-accent-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Welcome back, {profile?.name?.split(' ')[0] || 'Student'}!</h1>
        <p className="text-sm text-ink-500 mt-1">Continue your learning journey from where you left off.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.color} mb-3`}>
              <s.icon className="h-5 w-5" />
            </div>
            <p className="font-display text-2xl font-extrabold text-ink-900">{s.value}</p>
            <p className="text-xs text-ink-500">{s.label}</p>
          </Card>
        ))}
      </div>

      {/* My Courses */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-ink-900">Continue Learning</h2>
          <Link to="/dashboard/courses" className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {recentCourses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-8 w-8" />}
            title="No courses yet"
            description="Browse our catalog and enroll in your first course to start learning."
            action={<Link to="/courses" className="btn-primary">Browse Courses</Link>}
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentCourses.map((enr) => enr.course && (
              <Link key={enr.id} to={`/dashboard/learn/${enr.course_id}`}>
                <Card hover className="overflow-hidden h-full">
                  <div className="h-32 bg-ink-100 overflow-hidden">
                    {enr.course.poster ? (
                      <img src={enr.course.poster} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-primary-100"><BookOpen className="h-8 w-8 text-primary-400" /></div>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="font-semibold text-sm text-ink-900 line-clamp-1">{enr.course.title}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-ink-500">Progress: {enr.progress}%</span>
                      <ArrowRight className="h-4 w-4 text-primary-600" />
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-ink-100 overflow-hidden">
                      <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${enr.progress}%` }} />
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Payments */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-ink-900">Recent Payments</h2>
            <Link to="/dashboard/payments" className="text-sm font-semibold text-primary-600 hover:text-primary-700">View All</Link>
          </div>
          {payments.length === 0 ? (
            <p className="text-sm text-ink-500 py-8 text-center">No payment history yet.</p>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-ink-50 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900 truncate">{p.course?.title}</p>
                    <p className="text-xs text-ink-500">{formatDate(p.created_at)} • {formatMoney(p.amount)}</p>
                  </div>
                  <Badge variant={p.status === 'approved' ? 'success' : p.status === 'rejected' ? 'error' : 'warning'}>
                    {p.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Notifications */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-ink-900">Recent Notifications</h2>
            <Link to="/dashboard/notifications" className="text-sm font-semibold text-primary-600 hover:text-primary-700">View All</Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-ink-500 py-8 text-center">No notifications yet.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className={`flex items-start gap-3 rounded-xl p-3 ${n.read ? 'bg-ink-50' : 'bg-primary-50 ring-1 ring-primary-100'}`}>
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${n.read ? 'bg-ink-200 text-ink-500' : 'bg-primary-600 text-white'}`}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900">{n.title}</p>
                    <p className="text-xs text-ink-500 line-clamp-2">{n.message}</p>
                    <p className="text-xs text-ink-400 mt-0.5">{timeAgo(n.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
