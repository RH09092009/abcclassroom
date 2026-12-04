import { useEffect, useState } from 'react';
import { GraduationCap, Plus, Mail, Phone, BookOpen, X, Send, Trash2, Link2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, Course, CourseMentor } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { getInitials, validateEmail, validatePasscode, validatePhone } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

export function AdminMentors() {
  const [mentors, setMentors] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Record<string, CourseMentor[]>>({});
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [assignModal, setAssignModal] = useState<Profile | null>(null);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', passcode: '', course_ids: [] as string[] });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [m, c, cm] = await Promise.all([
      supabase.from('profiles').select('*').eq('role', 'mentor').order('created_at', { ascending: false }),
      supabase.from('courses').select('*').order('title'),
      supabase.from('course_mentors').select('*, course:courses(*)'),
    ]);
    setMentors(m.data as Profile[] ?? []);
    setCourses(c.data as Course[] ?? []);
    const map: Record<string, CourseMentor[]> = {};
    (cm.data as CourseMentor[] ?? []).forEach((cm) => {
      if (!map[cm.mentor_id]) map[cm.mentor_id] = [];
      map[cm.mentor_id].push(cm);
    });
    setAssignments(map);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    const newErrors: Record<string, string | null> = {
      name: formData.name.trim().length < 2 ? 'Name is required' : null,
      email: validateEmail(formData.email),
      phone: formData.phone ? validatePhone(formData.phone) : null,
      passcode: validatePasscode(formData.passcode),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setSaving(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-mentor`;
      const headers = {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      };
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email: formData.email,
          passcode: formData.passcode,
          name: formData.name,
          phone: formData.phone,
          course_ids: formData.course_ids,
        }),
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to create mentor');
      }
      toast('Mentor account created', 'success');
      setModalOpen(false);
      setFormData({ name: '', email: '', phone: '', passcode: '', course_ids: [] });
      load();
    } catch (err: any) {
      toast(err.message || 'Failed to create mentor', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAssign = async () => {
    if (!assignModal || !selectedCourse) return;
    const { error } = await supabase.from('course_mentors').insert({ mentor_id: assignModal.id, course_id: selectedCourse });
    if (error) { toast(error.message, 'error'); return; }
    toast('Course assigned to mentor', 'success');
    setAssignModal(null); setSelectedCourse('');
    load();
  };

  const handleUnassign = async (id: string) => {
    const { error } = await supabase.from('course_mentors').delete().eq('id', id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Course unassigned', 'success');
    load();
  };

  const toggleCourseSelection = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      course_ids: prev.course_ids.includes(id) ? prev.course_ids.filter((c) => c !== id) : [...prev.course_ids, id],
    }));
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Mentors</h1>
          <p className="text-sm text-ink-500 mt-1">{mentors.length} mentors</p>
        </div>
        <Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Mentor</Button>
      </div>

      {mentors.length === 0 ? (
        <EmptyState icon={<GraduationCap className="h-8 w-8" />} title="No mentors yet" description="Create mentor accounts so they can upload videos, PDFs, and assignments." action={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Mentor</Button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {mentors.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-bold shrink-0">
                  {m.avatar ? <img src={m.avatar} alt="" className="h-12 w-12 rounded-full object-cover" /> : getInitials(m.name || 'M')}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-ink-900 truncate">{m.name}</p>
                  <p className="text-xs text-ink-500 truncate">{m.email}</p>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-ink-500 mb-3">
                <div className="flex items-center gap-2"><Phone className="h-3 w-3" /> {m.phone || 'No phone'}</div>
              </div>
              <div className="border-t border-ink-100 pt-3">
                <p className="text-xs font-bold text-ink-500 uppercase mb-2">Assigned Courses</p>
                {assignments[m.id]?.length ? (
                  <div className="space-y-1.5">
                    {assignments[m.id].map((cm) => (
                      <div key={cm.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-2.5 py-1.5">
                        <span className="text-xs font-medium text-ink-700 truncate">{cm.course?.title}</span>
                        <button onClick={() => handleUnassign(cm.id)} className="text-error-400 hover:text-error-600 shrink-0">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-400">No courses assigned</p>
                )}
                <button onClick={() => setAssignModal(m)} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-primary-600 hover:bg-primary-50">
                  <Link2 className="h-3.5 w-3.5" /> Assign Course
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create mentor modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Mentor Account" size="md">
        <div className="space-y-4">
          <Input label="Mentor Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} error={errors.name} />
          <Input label="Email Address" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} error={errors.email} icon={<Mail className="h-4 w-4" />} />
          <Input label="Phone Number" placeholder="01XXXXXXXXX" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} error={errors.phone} icon={<Phone className="h-4 w-4" />} maxLength={11} />
          <Input label="5-Digit Passcode" type="text" placeholder="e.g. 12345" value={formData.passcode} onChange={(e) => setFormData({ ...formData, passcode: e.target.value.replace(/\D/g, '').slice(0, 5) })} error={errors.passcode} maxLength={5} inputMode="numeric" />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-700">Assign Courses <span className="text-ink-400 font-normal">(optional)</span></label>
            <div className="max-h-40 overflow-y-auto rounded-xl ring-1 ring-ink-200 p-2 space-y-1">
              {courses.length === 0 ? <p className="text-sm text-ink-400 p-2">No courses available</p> :
                courses.map((c) => (
                  <label key={c.id} className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-ink-50 cursor-pointer">
                    <input type="checkbox" checked={formData.course_ids.includes(c.id)} onChange={() => toggleCourseSelection(c.id)} className="h-4 w-4 rounded text-primary-600" />
                    <span className="text-sm text-ink-700">{c.title}</span>
                  </label>
                ))
              }
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleCreate} loading={saving} className="flex-1">
              <Send className="h-4 w-4" /> Create Mentor
            </Button>
          </div>
        </div>
      </Modal>

      {/* Assign course modal */}
      {assignModal && (
        <Modal open={!!assignModal} onClose={() => { setAssignModal(null); setSelectedCourse(''); }} title={`Assign Course to ${assignModal.name}`} size="sm">
          <div className="space-y-4">
            <Select label="Select Course" value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}>
              <option value="">Choose a course...</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
            <Button onClick={handleAssign} disabled={!selectedCourse} className="w-full">
              <Link2 className="h-4 w-4" /> Assign Course
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
