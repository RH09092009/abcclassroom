import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, CreditCard, TrendingUp, DollarSign, Clock, ArrowRight, Award } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Feedback';
import { formatMoney, formatDate, timeAgo } from '@/utils/helpers';

export function AdminDashboard() {
  const [stats, setStats] = useState({
    students: 0,
    courses: 0,
    publishedCourses: 0,
    pendingPayments: 0,
    totalRevenue: 0,
    approvedPayments: 0,
    todayEnrollments: 0,
    openTickets: 0,
  });
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [topCourses, setTopCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [students, courses, pubCourses, pending, approved, tickets, recentPays, topEnrollments] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('courses').select('id', { count: 'exact', head: true }),
        supabase.from('courses').select('id', { count: 'exact', head: true }).eq('published', true).eq('archived', false),
        supabase.from('payment_requests').select('id, amount', { count: 'exact' }).eq('status', 'pending'),
        supabase.from('payment_requests').select('id, amount').eq('status', 'approved'),
        supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('payment_requests').select('*, course:courses(*), profile:profiles(*)').order('created_at', { ascending: false }).limit(5),
        supabase.from('enrollments').select('course:courses(*)').gte('enrolled_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      ]);

      const revenue = (approved.data || []).reduce((sum, p) => sum + Number(p.amount), 0);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const todayCount = (recentPays.data || []).filter((p) => new Date(p.created_at) >= today).length;

      const courseCountMap: Record<string, number> = {};
      (topEnrollments.data || []).forEach((e: any) => {
        if (e.course) courseCountMap[e.course.id] = (courseCountMap[e.course.id] || 0) + 1;
      });
      const topCourseIds = Object.entries(courseCountMap).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const topCoursesData = await Promise.all(
        topCourseIds.map(async ([id, count]) => {
          const { data } = await supabase.from('courses').select('*').eq('id', id).maybeSingle();
          return { course: data, count };
        })
      );
      setTopCourses(topCoursesData.filter((t) => t.course));

      setStats({
        students: students.count ?? 0,
        courses: courses.count ?? 0,
        publishedCourses: pubCourses.count ?? 0,
        pendingPayments: pending.count ?? 0,
        totalRevenue: revenue,
        approvedPayments: approved.data?.length ?? 0,
        todayEnrollments: todayCount,
        openTickets: tickets.count ?? 0,
      });
      setRecentPayments(recentPays.data ?? []);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  const statCards = [
    { icon: Users, label: 'Total Students', value: stats.students, color: 'bg-primary-100 text-primary-600', link: '/admin/students' },
    { icon: BookOpen, label: 'Published Courses', value: stats.publishedCourses, color: 'bg-accent-100 text-accent-600', link: '/admin/courses' },
    { icon: DollarSign, label: 'Total Revenue', value: formatMoney(stats.totalRevenue), color: 'bg-success-100 text-success-600', link: '/admin/payments' },
    { icon: Clock, label: 'Pending Requests', value: stats.pendingPayments, color: 'bg-warning-100 text-warning-600', link: '/admin/payments' },
    { icon: CreditCard, label: 'Approved Payments', value: stats.approvedPayments, color: 'bg-primary-100 text-primary-600', link: '/admin/payments' },
    { icon: TrendingUp, label: 'Today\'s Enrollments', value: stats.todayEnrollments, color: 'bg-success-100 text-success-600', link: '/admin/students' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Admin Dashboard</h1>
        <p className="text-sm text-ink-500 mt-1">Overview of your platform performance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((s) => (
          <Link key={s.label} to={s.link}>
            <Card hover className="p-5">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.color} mb-3`}>
                <s.icon className="h-5 w-5" />
              </div>
              <p className="font-display text-2xl font-extrabold text-ink-900">{s.value}</p>
              <p className="text-xs text-ink-500">{s.label}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent payment requests */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-ink-900">Recent Enrollment Requests</h2>
            <Link to="/admin/payments" className="text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {recentPayments.length === 0 ? (
            <p className="text-sm text-ink-500 py-8 text-center">No enrollment requests yet.</p>
          ) : (
            <div className="space-y-3">
              {recentPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-ink-50 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900 truncate">{p.student_name}</p>
                    <p className="text-xs text-ink-500 truncate">{p.course?.title}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-ink-900">{formatMoney(p.amount)}</span>
                    <Badge variant={p.status === 'approved' ? 'success' : p.status === 'rejected' ? 'error' : 'warning'}>
                      {p.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Top courses */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-ink-900">Top Enrolled Courses</h2>
            <Link to="/admin/courses" className="text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {topCourses.length === 0 ? (
            <p className="text-sm text-ink-500 py-8 text-center">No enrollments yet.</p>
          ) : (
            <div className="space-y-3">
              {topCourses.map(({ course, count }: any) => (
                <div key={course.id} className="flex items-center justify-between rounded-xl bg-ink-50 p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {course.poster ? <img src={course.poster} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" /> :
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-600 shrink-0"><BookOpen className="h-5 w-5" /></div>}
                    <p className="text-sm font-semibold text-ink-900 truncate">{course.title}</p>
                  </div>
                  <Badge variant="primary">{count} enrolled</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
