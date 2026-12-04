import { useEffect, useState, useRef } from 'react';
import { Video, FileText, BookOpen, Upload, Trash2, Plus, X, Loader2, Bell, Megaphone } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Course, CourseVideo, PdfNote, Assignment, Announcement } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatDate } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

type ContentType = 'video' | 'pdf' | 'assignment' | 'announcement';

export function AdminContent() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [videos, setVideos] = useState<CourseVideo[]>([]);
  const [pdfs, setPdfs] = useState<PdfNote[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ContentType>('video');
  const [modalOpen, setModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('courses').select('*').eq('archived', false).order('title');
      setCourses(data as Course[] ?? []);
      if (data && data.length > 0) setSelectedCourse(data[0].id);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!selectedCourse) return;
    loadContent();
  }, [selectedCourse]);

  const loadContent = async () => {
    const [v, p, a, ann] = await Promise.all([
      supabase.from('course_videos').select('*').eq('course_id', selectedCourse).order('order_no', { ascending: true }),
      supabase.from('pdf_notes').select('*').eq('course_id', selectedCourse).order('created_at', { ascending: false }),
      supabase.from('assignments').select('*').eq('course_id', selectedCourse).order('created_at', { ascending: false }),
      supabase.from('announcements').select('*').eq('course_id', selectedCourse).order('created_at', { ascending: false }),
    ]);
    setVideos(v.data as CourseVideo[] ?? []);
    setPdfs(p.data as PdfNote[] ?? []);
    setAssignments(a.data as Assignment[] ?? []);
    setAnnouncements(ann.data as Announcement[] ?? []);
  };

  const handleFile = (f: File) => {
    if (tab === 'video' && !f.type.startsWith('video/')) { toast('Please upload a video file', 'error'); return; }
    if (tab === 'pdf' && f.type !== 'application/pdf') { toast('Please upload a PDF file', 'error'); return; }
    if (tab === 'assignment' && !f.type.startsWith('application/') && !f.type.startsWith('image/')) { toast('Please upload a valid file', 'error'); return; }
    if (f.size > 200 * 1024 * 1024) { toast('File must be under 200MB', 'error'); return; }
    setFile(f);
  };

  const handleUpload = async () => {
    if (!selectedCourse) return;
    if (!title.trim()) { toast('Title is required', 'error'); return; }
    if (tab !== 'announcement' && !file) { toast('Please select a file', 'error'); return; }

    setUploading(true);
    setUploadProgress(0);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let storagePath: string | null = null;

      if (file) {
        const bucket = tab === 'video' ? 'course-videos' : tab === 'pdf' ? 'course-notes' : 'assignments';
        const ext = file.name.split('.').pop();
        const path = `${selectedCourse}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
        const { error: upErr } = await supabase.storage.from(bucket).upload(path, file);
        if (upErr) throw upErr;
        storagePath = path;
      }

      if (tab === 'video') {
        const { error } = await supabase.from('course_videos').insert({
          course_id: selectedCourse, title: title.trim(), storage_path: storagePath,
          duration: duration.trim(), order_no: videos.length, uploaded_by: user?.id,
        });
        if (error) throw error;
        await notifyEnrolled('New Video Uploaded', `"${title}" has been added to your course.`);
      } else if (tab === 'pdf') {
        const { error } = await supabase.from('pdf_notes').insert({
          course_id: selectedCourse, title: title.trim(), storage_path: storagePath, uploaded_by: user?.id,
        });
        if (error) throw error;
        await notifyEnrolled('New PDF Notes Available', `"${title}" has been added to your course.`);
      } else if (tab === 'assignment') {
        const { error } = await supabase.from('assignments').insert({
          course_id: selectedCourse, title: title.trim(), description: description.trim(),
          storage_path: storagePath, due_date: dueDate || null, uploaded_by: user?.id,
        });
        if (error) throw error;
        await notifyEnrolled('New Assignment Posted', `"${title}" has been posted. ${dueDate ? `Due: ${formatDate(dueDate)}` : ''}`);
      } else if (tab === 'announcement') {
        const { error } = await supabase.from('announcements').insert({
          course_id: selectedCourse, title: title.trim(), description: description.trim(), created_by: user?.id,
        });
        if (error) throw error;
        await notifyEnrolled('New Announcement', `"${title}" — ${description.trim()}`);
      }

      toast('Content uploaded successfully', 'success');
      setModalOpen(false);
      resetForm();
      loadContent();
    } catch (err: any) {
      toast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const notifyEnrolled = async (title: string, message: string) => {
    const { data: enrolled } = await supabase.from('enrollments').select('student_id').eq('course_id', selectedCourse).eq('status', 'active');
    if (enrolled && enrolled.length > 0) {
      const notifs = enrolled.map((e) => ({ user_id: e.student_id, title, message, type: 'info', read: false }));
      await supabase.from('notifications').insert(notifs);
    }
  };

  const resetForm = () => {
    setTitle(''); setDescription(''); setDuration(''); setDueDate(''); setFile(null);
  };

  const handleDelete = async (type: ContentType, id: string, storagePath?: string, bucket?: string) => {
    if (!confirm('Delete this content?')) return;
    if (storagePath && bucket) {
      await supabase.storage.from(bucket).remove([storagePath]);
    }
    const table = type === 'video' ? 'course_videos' : type === 'pdf' ? 'pdf_notes' : type === 'assignment' ? 'assignments' : 'announcements';
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Content deleted', 'success');
    loadContent();
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  const tabs: { key: ContentType; label: string; icon: any; count: number }[] = [
    { key: 'video', label: 'Videos', icon: Video, count: videos.length },
    { key: 'pdf', label: 'PDF Notes', icon: FileText, count: pdfs.length },
    { key: 'assignment', label: 'Assignments', icon: BookOpen, count: assignments.length },
    { key: 'announcement', label: 'Announcements', icon: Megaphone, count: announcements.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Content Management</h1>
          <p className="text-sm text-ink-500 mt-1">Upload videos, PDFs, assignments, and announcements</p>
        </div>
        <Button onClick={() => { resetForm(); setModalOpen(true); }} disabled={!selectedCourse}>
          <Plus className="h-4 w-4" /> Add Content
        </Button>
      </div>

      <Select label="Select Course" value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}>
        {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
      </Select>

      {selectedCourse && (
        <>
          <div className="flex gap-1 overflow-x-auto scrollbar-hide border-b border-ink-200">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 rounded-t-xl px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                  tab === t.key ? 'border-b-2 border-primary-600 text-primary-600 bg-white' : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
                <Badge variant={tab === t.key ? 'primary' : 'neutral'}>{t.count}</Badge>
              </button>
            ))}
          </div>

          {/* Content lists */}
          <div className="space-y-3">
            {tab === 'video' && (videos.length === 0 ? <EmptyState icon={<Video className="h-8 w-8" />} title="No videos uploaded" description="Upload your first recorded class video." /> :
              videos.map((v) => (
                <Card key={v.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-600 shrink-0"><Video className="h-5 w-5" /></div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-ink-900 truncate">{v.title}</p>
                      <p className="text-xs text-ink-500">{v.duration || 'No duration'} • {formatDate(v.created_at)}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDelete('video', v.id, v.storage_path, 'course-videos')} className="p-2 text-error-500 hover:bg-error-50 rounded-lg">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              ))
            )}
            {tab === 'pdf' && (pdfs.length === 0 ? <EmptyState icon={<FileText className="h-8 w-8" />} title="No PDFs uploaded" /> :
              pdfs.map((p) => (
                <Card key={p.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-error-100 text-error-600 shrink-0"><FileText className="h-5 w-5" /></div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-ink-900 truncate">{p.title}</p>
                      <p className="text-xs text-ink-500">{formatDate(p.created_at)}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDelete('pdf', p.id, p.storage_path, 'course-notes')} className="p-2 text-error-500 hover:bg-error-50 rounded-lg">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              ))
            )}
            {tab === 'assignment' && (assignments.length === 0 ? <EmptyState icon={<BookOpen className="h-8 w-8" />} title="No assignments posted" /> :
              assignments.map((a) => (
                <Card key={a.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-600 shrink-0"><BookOpen className="h-5 w-5" /></div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-ink-900 truncate">{a.title}</p>
                      <p className="text-xs text-ink-500">{a.due_date ? `Due: ${formatDate(a.due_date)}` : 'No due date'} • {formatDate(a.created_at)}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDelete('assignment', a.id, a.storage_path || undefined, a.storage_path ? 'assignments' : undefined)} className="p-2 text-error-500 hover:bg-error-50 rounded-lg">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              ))
            )}
            {tab === 'announcement' && (announcements.length === 0 ? <EmptyState icon={<Megaphone className="h-8 w-8" />} title="No announcements" /> :
              announcements.map((a) => (
                <Card key={a.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-600 shrink-0"><Megaphone className="h-5 w-5" /></div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-ink-900 truncate">{a.title}</p>
                      <p className="text-xs text-ink-500 line-clamp-1">{a.description}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDelete('announcement', a.id)} className="p-2 text-error-500 hover:bg-error-50 rounded-lg">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              ))
            )}
          </div>
        </>
      )}

      {/* Upload modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Add ${tab === 'video' ? 'Video' : tab === 'pdf' ? 'PDF Notes' : tab === 'assignment' ? 'Assignment' : 'Announcement'}`} size="md">
        <div className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Content title..." />

          {tab === 'video' && (
            <Input label="Duration (optional)" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="e.g. 45:30" />
          )}

          {(tab === 'assignment' || tab === 'announcement') && (
            <Textarea label={tab === 'announcement' ? 'Description' : 'Description (optional)'} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          )}

          {tab === 'assignment' && (
            <Input label="Due Date (optional)" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          )}

          {tab !== 'announcement' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-700">File {tab === 'assignment' && <span className="text-ink-400 font-normal">(optional)</span>}</label>
              {file ? (
                <div className="flex items-center justify-between rounded-xl bg-ink-50 p-3">
                  <span className="text-sm font-medium text-ink-700 truncate">{file.name}</span>
                  <button onClick={() => setFile(null)} className="text-error-500"><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <label className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 py-8 text-ink-400 hover:border-primary-300 hover:bg-primary-50/30">
                  <Upload className="h-6 w-6" />
                  <span className="text-sm font-medium">Click to upload {tab === 'video' ? 'a video' : tab === 'pdf' ? 'a PDF' : 'a file'}</span>
                  <span className="text-xs">{tab === 'video' ? 'MP4, WebM up to 200MB' : 'Up to 200MB'}</span>
                  <input ref={fileRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} accept={tab === 'video' ? 'video/*' : tab === 'pdf' ? 'application/pdf' : '*/*'} />
                </label>
              )}
              {uploading && (
                <div className="mt-2">
                  <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
                    <div className="h-full bg-primary-600 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                  <p className="text-xs text-ink-500 mt-1 text-center">{uploadProgress}% uploaded</p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleUpload} loading={uploading} className="flex-1">
              <Upload className="h-4 w-4" /> Upload
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
