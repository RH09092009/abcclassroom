import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Users, BookOpen, DollarSign, CreditCard, Award, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Feedback';
import { formatMoney, formatDate } from '@/utils/helpers';

export function AdminReports() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalCourses: 0,
    publishedCourses: 0,
    totalRevenue: 0,
    approvedPayments: 0,
    pendingPayments: 0,
    rejectedPayments: 0,
    totalEnrollments: 0,
    certificates: 0,
    mentors: 0,
    openTickets: 0,
  });
  const [monthlyRevenue, setMonthlyRevenue] = useState<{ month: string; revenue: number }[]>([]);
  const [topCourses, setTopCourses] = useState<{ title: string; count: number; revenue: number }[]>([]);
  const [recentEnrollments, setRecentEnrollments] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [students, courses, pubCourses, mentors, pending, approved, rejected, enrollments, certs, tickets, recentEnr] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('courses').select('id', { count: 'exact', head: true }),
        supabase.from('courses').select('id', { count: 'exact', head: true }).eq('published', true).eq('archived', false),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'mentor'),
        supabase.from('payment_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('payment_requests').select('id, amount, created_at').eq('status', 'approved'),
        supabase.from('payment_requests').select('id', { count: 'exact', head: true }).eq('status', 'rejected'),
        supabase.from('enrollments').select('id', { count: 'exact', head: true }),
        supabase.from('certificates').select('id', { count: 'exact', head: true }),
        supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('enrollments').select('*, course:courses(*), profile:profiles(*)').order('enrolled_at', { ascending: false }).limit(10),
      ]);

      const revenue = (approved.data || []).reduce((sum, p) => sum + Number(p.amount), 0);

      // Monthly revenue (last 6 months)
      const now = new Date();
      const months: { month: string; revenue: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthName = d.toLocaleString('en-US', { month: 'short' });
        const monthRev = (approved.data || []).filter((p) => {
          const pd = new Date(p.created_at);
          return pd.getMonth() === d.getMonth() && pd.getFullYear() === d.getFullYear();
        }).reduce((sum, p) => sum + Number(p.amount), 0);
        months.push({ month: monthName, revenue: monthRev });
      }
      setMonthlyRevenue(months);

      // Top courses by enrollment
      const courseMap: Record<string, { count: number; revenue: number }> = {};
      (recentEnr.data || []).forEach((e: any) => {
        if (e.course) {
          if (!courseMap[e.course.id]) courseMap[e.course.id] = { count: 0, revenue: 0 };
          courseMap[e.course.id].count++;
        }
      });
      const topIds = Object.entries(courseMap).sort((a, b) => b[1].count - a[1].count).slice(0, 5);
      const topData = await Promise.all(topIds.map(async ([id, data]) => {
        const { data: course } = await supabase.from('courses').select('title, price').eq('id', id).maybeSingle();
        return { title: course?.title || 'Unknown', count: data.count, revenue: data.count * Number(course?.price || 0) };
      }));
      setTopCourses(topData);

      setStats({
        totalStudents: students.count ?? 0,
        totalCourses: courses.count ?? 0,
        publishedCourses: pubCourses.count ?? 0,
        totalRevenue: revenue,
        approvedPayments: approved.data?.length ?? 0,
        pendingPayments: pending.count ?? 0,
        rejectedPayments: rejected.count ?? 0,
        totalEnrollments: enrollments.count ?? 0,
        certificates: certs.count ?? 0,
        mentors: mentors.count ?? 0,
        openTickets: tickets.count ?? 0,
      });
      setRecentEnrollments(recentEnr.data ?? []);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  const maxRevenue = Math.max(...monthlyRevenue.map((m) => m.revenue), 1);

  const statCards = [
    { icon: Users, label: 'Total Students', value: stats.totalStudents, color: 'bg-primary-100 text-primary-600' },
    { icon: BookOpen, label: 'Published Courses', value: stats.publishedCourses, color: 'bg-accent-100 text-accent-600' },
    { icon: DollarSign, label: 'Total Revenue', value: formatMoney(stats.totalRevenue), color: 'bg-success-100 text-success-600' },
    { icon: CreditCard, label: 'Approved Payments', value: stats.approvedPayments, color: 'bg-success-100 text-success-600' },
    { icon: TrendingUp, label: 'Total Enrollments', value: stats.totalEnrollments, color: 'bg-primary-100 text-primary-600' },
    { icon: Award, label: 'Certificates Issued', value: stats.certificates, color: 'bg-accent-100 text-accent-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Reports & Analytics</h1>
        <p className="text-sm text-ink-500 mt-1">Platform performance and insights</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.color} mb-3`}>
              <s.icon className="h-5 w-5" />
            </div>
            <p className="font-display text-2xl font-extrabold text-ink-900">{s.value}</p>
            <p className="text-xs text-ink-500">{s.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly revenue chart */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900 mb-4">Revenue (Last 6 Months)</h2>
          <div className="flex items-end justify-between gap-2 h-48">
            {monthlyRevenue.map((m) => (
              <div key={m.month} className="flex flex-col items-center gap-2 flex-1">
                <div className="w-full flex items-end justify-center h-full">
                  <div
                    className="w-full max-w-[50px] bg-gradient-to-t from-primary-600 to-primary-400 rounded-t-lg transition-all hover:from-primary-700 hover:to-primary-500 relative group"
                    style={{ height: `${(m.revenue / maxRevenue) * 100}%`, minHeight: '4px' }}
                  >
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-bold text-ink-900 whitespace-nowrap">
                      {formatMoney(m.revenue)}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-ink-500">{m.month}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Top courses */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900 mb-4">Top Courses by Enrollment</h2>
          {topCourses.length === 0 ? (
            <p className="text-sm text-ink-500 py-8 text-center">No enrollment data yet.</p>
          ) : (
            <div className="space-y-3">
              {topCourses.map((c, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl bg-ink-50 p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white text-xs font-bold shrink-0">{i + 1}</div>
                    <p className="text-sm font-semibold text-ink-900 truncate">{c.title}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge variant="primary">{c.count} enrolled</Badge>
                    <span className="text-sm font-semibold text-ink-700">{formatMoney(c.revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent enrollments */}
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-ink-900 mb-4">Recent Enrollments</h2>
        {recentEnrollments.length === 0 ? (
          <p className="text-sm text-ink-500 py-8 text-center">No enrollments yet.</p>
        ) : (
          <div className="space-y-2">
            {recentEnrollments.map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-lg bg-ink-50 p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700 text-xs font-bold shrink-0">
                    {(e.profile?.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900 truncate">{e.profile?.name || 'Unknown'}</p>
                    <p className="text-xs text-ink-500 truncate">{e.course?.title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-ink-400">{formatDate(e.enrolled_at)}</span>
                  <Badge variant={e.status === 'active' ? 'success' : 'error'}>{e.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Additional stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Pending Payments', value: stats.pendingPayments, color: 'text-warning-600' },
          { label: 'Rejected Payments', value: stats.rejectedPayments, color: 'text-error-600' },
          { label: 'Total Mentors', value: stats.mentors, color: 'text-primary-600' },
          { label: 'Open Tickets', value: stats.openTickets, color: 'text-warning-600' },
        ].map((s) => (
          <Card key={s.label} className="p-4 text-center">
            <p className={`font-display text-2xl font-extrabold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-ink-500 mt-1">{s.label}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
