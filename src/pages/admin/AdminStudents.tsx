import { useEffect, useState } from 'react';
import { Search, Users, Mail, Phone, Calendar, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, Enrollment } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatDate, getInitials, cn } from '@/utils/helpers';

export function AdminStudents() {
  const [students, setStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Profile | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('created_at', { ascending: false });
      setStudents(data as Profile[] ?? []);
      setLoading(false);
    })();
  }, []);

  const loadEnrollments = async (studentId: string) => {
    const { data } = await supabase
      .from('enrollments')
      .select('*, course:courses(*)')
      .eq('student_id', studentId)
      .order('enrolled_at', { ascending: false });
    setEnrollments(data as Enrollment[] ?? []);
  };

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase()) ||
    s.phone.includes(search)
  );

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Students</h1>
        <p className="text-sm text-ink-500 mt-1">{students.length} registered students</p>
      </div>

      <Input placeholder="Search by name, email, or phone..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="h-4 w-4" />} />

      {filtered.length === 0 ? (
        <EmptyState icon={<Users className="h-8 w-8" />} title="No students found" description={search ? "Try a different search" : "Students will appear here after they register."} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <Card key={s.id} hover className="p-5 cursor-pointer" >
              <div className="flex items-center gap-3 mb-3" onClick={() => { setSelected(s); loadEnrollments(s.id); }}>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-bold shrink-0">
                  {s.avatar ? <img src={s.avatar} alt="" className="h-12 w-12 rounded-full object-cover" /> : getInitials(s.name || 'U')}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-ink-900 truncate">{s.name || 'Unnamed'}</p>
                  <p className="text-xs text-ink-500 truncate">{s.email}</p>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-ink-500">
                <div className="flex items-center gap-2"><Phone className="h-3 w-3" /> {s.phone || 'No phone'}</div>
                <div className="flex items-center gap-2"><Calendar className="h-3 w-3" /> Joined {formatDate(s.created_at)}</div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Student detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm" />
          <Card className="relative w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-scale-in" >
            <div className="flex items-center gap-4 mb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-bold text-xl shrink-0">
                {selected.avatar ? <img src={selected.avatar} alt="" className="h-16 w-16 rounded-full object-cover" /> : getInitials(selected.name || 'U')}
              </div>
              <div>
                <p className="font-display text-lg font-bold text-ink-900">{selected.name}</p>
                <p className="text-sm text-ink-500">{selected.email}</p>
                <Badge variant="primary" className="mt-1 capitalize">{selected.role}</Badge>
              </div>
            </div>
            <div className="space-y-2 text-sm border-t border-ink-100 pt-4">
              <div className="flex items-center gap-2 text-ink-600"><Phone className="h-4 w-4 text-ink-400" /> {selected.phone || 'No phone'}</div>
              <div className="flex items-center gap-2 text-ink-600"><Mail className="h-4 w-4 text-ink-400" /> {selected.email}</div>
              <div className="flex items-center gap-2 text-ink-600"><Calendar className="h-4 w-4 text-ink-400" /> Joined {formatDate(selected.created_at)}</div>
            </div>
            <div className="mt-4 border-t border-ink-100 pt-4">
              <h3 className="font-semibold text-ink-900 mb-2">Enrolled Courses ({enrollments.length})</h3>
              {enrollments.length === 0 ? (
                <p className="text-sm text-ink-500">No enrollments yet.</p>
              ) : (
                <div className="space-y-2">
                  {enrollments.map((enr) => (
                    <div key={enr.id} className="flex items-center justify-between rounded-lg bg-ink-50 p-2.5">
                      <span className="text-sm font-medium text-ink-900 truncate">{enr.course?.title}</span>
                      <Badge variant={enr.status === 'active' ? 'success' : 'error'}>{enr.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setSelected(null)} className="mt-4 btn-secondary w-full">Close</button>
          </Card>
        </div>
      )}
    </div>
  );
}
