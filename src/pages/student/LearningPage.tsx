import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Video, FileText, BookOpen, Award, Bell, Play, Download,
  Calendar, GraduationCap, CheckCircle2, Lock,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Course, CourseVideo, PdfNote, Assignment, Announcement, Certificate } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { getSignedUrl, formatDate } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

type Tab = 'videos' | 'notes' | 'assignments' | 'announcements' | 'certificate';

export function LearningPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [videos, setVideos] = useState<CourseVideo[]>([]);
  const [notes, setNotes] = useState<PdfNote[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('videos');
  const [activeVideo, setActiveVideo] = useState<CourseVideo | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId || !profile) return;
    (async () => {
      const [c, enr] = await Promise.all([
        supabase.from('courses').select('*').eq('id', courseId).maybeSingle(),
        supabase.from('enrollments').select('id, progress').eq('student_id', profile.id).eq('course_id', courseId).eq('status', 'active').maybeSingle(),
      ]);
      setCourse(c.data as Course | null);
      setEnrolled(!!enr.data);

      if (enr.data) {
        const [v, n, a, ann, cert] = await Promise.all([
          supabase.from('course_videos').select('*').eq('course_id', courseId).order('order_no', { ascending: true }),
          supabase.from('pdf_notes').select('*').eq('course_id', courseId).order('created_at', { ascending: false }),
          supabase.from('assignments').select('*').eq('course_id', courseId).order('created_at', { ascending: false }),
          supabase.from('announcements').select('*').eq('course_id', courseId).order('created_at', { ascending: false }),
          supabase.from('certificates').select('*').eq('student_id', profile.id).eq('course_id', courseId).maybeSingle(),
        ]);
        setVideos(v.data as CourseVideo[] ?? []);
        setNotes(n.data as PdfNote[] ?? []);
        setAssignments(a.data as Assignment[] ?? []);
        setAnnouncements(ann.data as Announcement[] ?? []);
        setCertificate(cert.data as Certificate | null);
        if (v.data && v.data.length > 0) setActiveVideo(v.data[0] as CourseVideo);
      }
      setLoading(false);
    })();
  }, [courseId, profile]);

  useEffect(() => {
    if (activeVideo) {
      (async () => {
        const url = await getSignedUrl('course-videos', activeVideo.storage_path);
        setVideoUrl(url);
      })();
    }
  }, [activeVideo]);

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;
  if (!course) return <EmptyState icon={<GraduationCap className="h-8 w-8" />} title="Course not found" />;
  if (!enrolled) return (
    <EmptyState
      icon={<Lock className="h-8 w-8" />}
      title="Access denied"
      description="You need to be enrolled in this course to access its content."
      action={<Link to={`/courses/${course.slug}`} className="btn-primary">View Course</Link>}
    />
  );

  const tabs: { key: Tab; label: string; icon: any; count: number }[] = [
    { key: 'videos', label: 'Recorded Classes', icon: Video, count: videos.length },
    { key: 'notes', label: 'PDF Notes', icon: FileText, count: notes.length },
    { key: 'assignments', label: 'Assignments', icon: BookOpen, count: assignments.length },
    { key: 'announcements', label: 'Announcements', icon: Bell, count: announcements.length },
    { key: 'certificate', label: 'Certificate', icon: Award, count: certificate ? 1 : 0 },
  ];

  const handleOpenPdf = async (path: string) => {
    const url = await getSignedUrl('course-notes', path);
    if (url) window.open(url, '_blank');
    else toast('Failed to open PDF', 'error');
  };

  const handleOpenAssignment = async (path: string) => {
    const url = await getSignedUrl('assignments', path);
    if (url) window.open(url, '_blank');
    else toast('Failed to open file', 'error');
  };

  return (
    <div className="space-y-6">
      <Link to="/dashboard/courses" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-4 w-4" /> Back to My Courses
      </Link>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main content */}
        <div className="flex-1 min-w-0 space-y-4">
          {tab === 'videos' && (
            <>
              {activeVideo && videoUrl ? (
                <Card className="overflow-hidden">
                  <video
                    key={videoUrl}
                    controls
                    className="w-full bg-black aspect-video"
                    src={videoUrl}
                  />
                  <div className="p-4">
                    <h3 className="font-display font-bold text-ink-900">{activeVideo.title}</h3>
                    {activeVideo.duration && <p className="text-sm text-ink-500 mt-0.5">{activeVideo.duration}</p>}
                  </div>
                </Card>
              ) : videos.length === 0 ? (
                <EmptyState icon={<Video className="h-8 w-8" />} title="No videos uploaded yet" description="Your mentor hasn't uploaded any recorded classes for this course yet. Check back soon!" />
              ) : (
                <Card className="p-6"><Spinner /></Card>
              )}
            </>
          )}

          {tab === 'notes' && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold text-ink-900 mb-4">PDF Notes</h2>
              {notes.length === 0 ? (
                <EmptyState icon={<FileText className="h-8 w-8" />} title="No notes uploaded yet" description="PDF notes will appear here once uploaded by your mentor." />
              ) : (
                <div className="space-y-3">
                  {notes.map((note) => (
                    <div key={note.id} className="flex items-center justify-between rounded-xl bg-ink-50 p-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-error-100 text-error-600 shrink-0">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-ink-900 truncate">{note.title}</p>
                          <p className="text-xs text-ink-500">{formatDate(note.created_at)}</p>
                        </div>
                      </div>
                      <button onClick={() => handleOpenPdf(note.storage_path)} className="flex items-center gap-1.5 rounded-lg bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-600 hover:bg-primary-100 transition-colors">
                        <Download className="h-4 w-4" /> View
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'assignments' && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold text-ink-900 mb-4">Assignments</h2>
              {assignments.length === 0 ? (
                <EmptyState icon={<BookOpen className="h-8 w-8" />} title="No assignments yet" description="Assignments will appear here once uploaded by your mentor." />
              ) : (
                <div className="space-y-3">
                  {assignments.map((a) => (
                    <div key={a.id} className="rounded-xl bg-ink-50 p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-ink-900">{a.title}</p>
                          {a.description && <p className="text-sm text-ink-500 mt-1">{a.description}</p>}
                          {a.due_date && (
                            <p className="text-xs text-warning-600 mt-2 flex items-center gap-1">
                              <Calendar className="h-3 w-3" /> Due: {formatDate(a.due_date)}
                            </p>
                          )}
                        </div>
                        {a.storage_path && (
                          <button onClick={() => a.storage_path && handleOpenAssignment(a.storage_path)} className="flex items-center gap-1.5 rounded-lg bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-600 hover:bg-primary-100 shrink-0">
                            <Download className="h-4 w-4" /> Download
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'announcements' && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold text-ink-900 mb-4">Announcements</h2>
              {announcements.length === 0 ? (
                <EmptyState icon={<Bell className="h-8 w-8" />} title="No announcements" description="Course announcements will appear here." />
              ) : (
                <div className="space-y-3">
                  {announcements.map((ann) => (
                    <div key={ann.id} className="rounded-xl bg-primary-50 p-4 ring-1 ring-primary-100">
                      <p className="font-semibold text-sm text-ink-900">{ann.title}</p>
                      <p className="text-sm text-ink-600 mt-1">{ann.description}</p>
                      <p className="text-xs text-ink-400 mt-2">{formatDate(ann.created_at)}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'certificate' && (
            <Card className="p-8">
              {certificate ? (
                <div className="text-center">
                  <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-success-100 text-success-600 mb-4">
                    <Award className="h-8 w-8" />
                  </div>
                  <h2 className="font-display text-xl font-extrabold text-ink-900">Certificate of Completion</h2>
                  <p className="text-sm text-ink-500 mt-2">Congratulations on completing this course!</p>
                  <div className="mt-6 rounded-xl bg-ink-50 p-6 text-left max-w-md mx-auto">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-ink-500">Student</span><span className="font-semibold text-ink-900">{profile?.name}</span></div>
                      <div className="flex justify-between"><span className="text-ink-500">Course</span><span className="font-semibold text-ink-900">{course.title}</span></div>
                      <div className="flex justify-between"><span className="text-ink-500">Issued</span><span className="font-semibold text-ink-900">{formatDate(certificate.issued_at)}</span></div>
                    </div>
                  </div>
                  {certificate.certificate_url && (
                    <a href={certificate.certificate_url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
                      <Download className="h-4 w-4" /> Download Certificate
                    </a>
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={<Award className="h-8 w-8" />}
                  title="No certificate yet"
                  description="Complete the course to receive your certificate of completion."
                />
              )}
            </Card>
          )}
        </div>

        {/* Sidebar — course info + video list */}
        <div className="lg:w-80 space-y-4 shrink-0">
          <Card className="p-5">
            {course.poster && <img src={course.poster} alt="" className="w-full h-32 rounded-xl object-cover mb-3" />}
            <h3 className="font-display font-bold text-ink-900">{course.title}</h3>
            <p className="text-xs text-ink-500 mt-1">{course.instructor || 'ABC Mentor'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="neutral">{course.category}</Badge>
              <Badge variant="primary">{course.duration || 'Self-paced'}</Badge>
            </div>
          </Card>

          {tab === 'videos' && videos.length > 0 && (
            <Card className="p-3">
              <p className="text-xs font-bold text-ink-500 uppercase tracking-wide px-2 py-2">Class List ({videos.length})</p>
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {videos.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setActiveVideo(v)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      activeVideo?.id === v.id ? 'bg-primary-50 text-primary-700' : 'hover:bg-ink-50 text-ink-700'
                    }`}
                  >
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                      activeVideo?.id === v.id ? 'bg-primary-600 text-white' : 'bg-ink-100 text-ink-500'
                    }`}>
                      <Play className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{v.title}</p>
                      {v.duration && <p className="text-xs text-ink-400">{v.duration}</p>}
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Tab navigation */}
      <div className="border-b border-ink-200 -mb-6">
        <div className="flex gap-1 overflow-x-auto scrollbar-hide">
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
              {t.count > 0 && <Badge variant={tab === t.key ? 'primary' : 'neutral'} className="ml-1">{t.count}</Badge>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
