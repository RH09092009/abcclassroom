import { useEffect, useState } from 'react';
import { BookOpen, Plus, Edit, Trash2, Star, Eye, EyeOff, Archive, Upload, X, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Course } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { formatMoney, slugify, cn } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

const categories = ['General', 'Academic', 'Professional', 'IT & Tech', 'Language', 'Business'];

export function AdminCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    title: '', description: '', price: '0', discount: '0', duration: '', language: 'English',
    total_classes: '0', instructor: '', category: 'General', published: false, featured: false, archived: false,
  });
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadCourses = async () => {
    const { data } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    setCourses(data as Course[] ?? []);
    setLoading(false);
  };

  useEffect(() => { loadCourses(); }, []);

  const openCreate = () => {
    setEditing(null);
    setFormData({ title: '', description: '', price: '0', discount: '0', duration: '', language: 'English', total_classes: '0', instructor: '', category: 'General', published: false, featured: false, archived: false });
    setPosterFile(null); setPosterPreview(null);
    setModalOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setFormData({
      title: c.title, description: c.description, price: String(c.price), discount: String(c.discount),
      duration: c.duration, language: c.language, total_classes: String(c.total_classes), instructor: c.instructor,
      category: c.category, published: c.published, featured: c.featured, archived: c.archived,
    });
    setPosterFile(null); setPosterPreview(c.poster);
    setModalOpen(true);
  };

  const handlePoster = (file: File) => {
    if (!file.type.startsWith('image/')) { toast('Please upload an image', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { toast('Image must be under 5MB', 'error'); return; }
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!formData.title.trim()) { toast('Course title is required', 'error'); return; }
    setSaving(true);
    try {
      let posterUrl = editing?.poster || null;
      if (posterFile) {
        const ext = posterFile.name.split('.').pop();
        const path = `${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('course-posters').upload(path, posterFile);
        if (upErr) throw upErr;
        const { data: pubData } = supabase.storage.from('course-posters').getPublicUrl(path);
        posterUrl = pubData.publicUrl;
      }

      const payload = {
        title: formData.title.trim(),
        slug: editing ? editing.slug : slugify(formData.title),
        description: formData.description.trim(),
        poster: posterUrl,
        price: Number(formData.price) || 0,
        discount: Number(formData.discount) || 0,
        duration: formData.duration.trim(),
        language: formData.language,
        total_classes: Number(formData.total_classes) || 0,
        instructor: formData.instructor.trim(),
        category: formData.category,
        published: formData.published,
        featured: formData.featured,
        archived: formData.archived,
      };

      if (editing) {
        const { error } = await supabase.from('courses').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast('Course updated', 'success');
      } else {
        const { error } = await supabase.from('courses').insert(payload);
        if (error) throw error;
        toast('Course created', 'success');
      }

      setModalOpen(false);
      loadCourses();
    } catch (err: any) {
      toast(err.message || 'Failed to save', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: Course) => {
    if (!confirm(`Delete "${c.title}"? This cannot be undone.`)) return;
    const { error } = await supabase.from('courses').delete().eq('id', c.id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Course deleted', 'success');
    loadCourses();
  };

  const toggleFlag = async (c: Course, flag: 'published' | 'featured' | 'archived') => {
    const { error } = await supabase.from('courses').update({ [flag]: !c[flag] }).eq('id', c.id);
    if (error) { toast(error.message, 'error'); return; }
    loadCourses();
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Courses</h1>
          <p className="text-sm text-ink-500 mt-1">{courses.length} courses total</p>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> Create Course</Button>
      </div>

      {courses.length === 0 ? (
        <EmptyState icon={<BookOpen className="h-8 w-8" />} title="No courses yet" description="Create your first course to get started." action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Create Course</Button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((c) => (
            <Card key={c.id} className="overflow-hidden">
              <div className="h-36 bg-ink-100 overflow-hidden relative">
                {c.poster ? <img src={c.poster} alt="" className="w-full h-full object-cover" /> :
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary-100 to-primary-200"><BookOpen className="h-8 w-8 text-primary-400" /></div>}
                <div className="absolute top-2 right-2 flex gap-1">
                  {c.published && <Badge variant="success" className="bg-white/90">Published</Badge>}
                  {c.featured && <Badge variant="accent" className="bg-white/90"><Star className="h-3 w-3" /></Badge>}
                  {c.archived && <Badge variant="neutral" className="bg-white/90">Archived</Badge>}
                </div>
              </div>
              <div className="p-4">
                <p className="text-xs text-ink-400 mb-1">{c.category}</p>
                <h3 className="font-semibold text-ink-900 line-clamp-1">{c.title}</h3>
                <p className="text-sm text-ink-500 line-clamp-2 mt-1">{c.description}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-display font-bold text-primary-600">{formatMoney(c.price - c.discount)}</span>
                  <span className="text-xs text-ink-400">{c.total_classes} classes</span>
                </div>
                <div className="mt-3 flex items-center gap-1 pt-3 border-t border-ink-100">
                  <button onClick={() => openEdit(c)} className="flex-1 flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold text-ink-600 hover:bg-ink-100">
                    <Edit className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button onClick={() => toggleFlag(c, 'published')} className={cn("flex-1 flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold hover:bg-ink-100", c.published ? 'text-success-600' : 'text-ink-500')}>
                    {c.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {c.published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button onClick={() => toggleFlag(c, 'featured')} className={cn("p-2 rounded-lg hover:bg-ink-100", c.featured ? 'text-accent-500' : 'text-ink-400')}>
                    <Star className={cn("h-3.5 w-3.5", c.featured && 'fill-current')} />
                  </button>
                  <button onClick={() => handleDelete(c)} className="p-2 rounded-lg text-error-500 hover:bg-error-50">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Course' : 'Create Course'} size="lg">
        <div className="space-y-4">
          {/* Poster upload */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-700">Course Poster</label>
            {posterPreview ? (
              <div className="relative rounded-xl overflow-hidden ring-1 ring-ink-200 h-40">
                <img src={posterPreview} alt="" className="w-full h-full object-cover" />
                <button onClick={() => { setPosterFile(null); setPosterPreview(null); }} className="absolute top-2 right-2 rounded-lg bg-ink-950/60 p-1.5 text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 h-40 text-ink-400 hover:border-primary-300 hover:bg-primary-50/30">
                <Upload className="h-6 w-6" />
                <span className="text-sm font-medium">Upload course poster</span>
                <span className="text-xs">PNG, JPG up to 5MB</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handlePoster(e.target.files[0])} />
              </label>
            )}
          </div>

          <Input label="Course Title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="e.g. HSC Physics Complete Course" />
          <Textarea label="Description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={4} placeholder="Course description..." />

          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Price (৳)" type="number" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
            <Input label="Discount (৳)" type="number" value={formData.discount} onChange={(e) => setFormData({ ...formData, discount: e.target.value })} />
            <Input label="Duration" value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} placeholder="e.g. 3 months" />
            <Input label="Total Classes" type="number" value={formData.total_classes} onChange={(e) => setFormData({ ...formData, total_classes: e.target.value })} />
            <Input label="Instructor Name" value={formData.instructor} onChange={(e) => setFormData({ ...formData, instructor: e.target.value })} placeholder="Mentor name" />
            <Select label="Category" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="Language" value={formData.language} onChange={(e) => setFormData({ ...formData, language: e.target.value })}>
              <option>English</option><option>Bangla</option><option>Both</option>
            </Select>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-ink-700">
              <input type="checkbox" checked={formData.published} onChange={(e) => setFormData({ ...formData, published: e.target.checked })} className="h-4 w-4 rounded text-primary-600" />
              Published
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-ink-700">
              <input type="checkbox" checked={formData.featured} onChange={(e) => setFormData({ ...formData, featured: e.target.checked })} className="h-4 w-4 rounded text-primary-600" />
              Featured
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-ink-700">
              <input type="checkbox" checked={formData.archived} onChange={(e) => setFormData({ ...formData, archived: e.target.checked })} className="h-4 w-4 rounded text-primary-600" />
              Archived
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleSave} loading={saving} className="flex-1">
              {editing ? 'Save Changes' : 'Create Course'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
