import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Enrollment } from '@/types';
import { Card } from '@/components/ui/Card';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';

export function MyCoursesPage() {
  const { profile } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data } = await supabase
        .from('enrollments')
        .select('*, course:courses(*)')
        .eq('student_id', profile.id)
        .eq('status', 'active')
        .order('enrolled_at', { ascending: false });
      setEnrollments(data as Enrollment[] ?? []);
      setLoading(false);
    })();
  }, [profile]);

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">My Courses</h1>
        <p className="text-sm text-ink-500 mt-1">All your enrolled courses in one place</p>
      </div>

      {enrollments.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8" />}
          title="No courses enrolled yet"
          description="Browse our catalog and enroll in your first course to start learning."
          action={<Link to="/courses" className="btn-primary">Browse Courses <ArrowRight className="h-4 w-4" /></Link>}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {enrollments.map((enr) => enr.course && (
            <Link key={enr.id} to={`/dashboard/learn/${enr.course_id}`}>
              <Card hover className="overflow-hidden h-full flex flex-col">
                <div className="h-40 bg-ink-100 overflow-hidden relative">
                  {enr.course.poster ? (
                    <img src={enr.course.poster} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary-100 to-primary-200">
                      <GraduationCap className="h-10 w-10 text-primary-400" />
                    </div>
                  )}
                  <Badge className="absolute top-3 right-3 bg-white/90 text-ink-700">{enr.progress}% complete</Badge>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-ink-400 mb-1">{enr.course.category}</p>
                  <h3 className="font-display font-bold text-ink-900 line-clamp-2">{enr.course.title}</h3>
                  <p className="text-xs text-ink-500 mt-1">{enr.course.instructor || 'ABC Mentor'}</p>
                  <div className="mt-3">
                    <div className="h-1.5 rounded-full bg-ink-100 overflow-hidden">
                      <div className="h-full bg-primary-500 rounded-full" style={{ width: `${enr.progress}%` }} />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs text-ink-500">Enrolled {new Date(enr.enrolled_at).toLocaleDateString()}</span>
                    <span className="text-sm font-semibold text-primary-600 flex items-center gap-1">
                      Continue <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
