import { useEffect, useState, useMemo } from 'react';
import { Search, GraduationCap, SlidersHorizontal, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Course } from '@/types';
import { CourseCard } from './HomePage';
import { Input, Select } from '@/components/ui/Input';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';

const categories = ['All', 'General', 'Academic', 'Professional', 'IT & Tech', 'Language', 'Business'];

export function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('latest');

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('courses')
        .select('*')
        .eq('published', true)
        .eq('archived', false)
        .order('created_at', { ascending: false });
      setCourses(data as Course[] ?? []);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    let result = courses;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((c) =>
        c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q)
      );
    }
    if (category !== 'All') {
      result = result.filter((c) => c.category === category);
    }
    if (sort === 'price-low') result = [...result].sort((a, b) => a.price - b.price);
    else if (sort === 'price-high') result = [...result].sort((a, b) => b.price - a.price);
    else if (sort === 'featured') result = [...result].sort((a, b) => Number(b.featured) - Number(a.featured));
    return result;
  }, [courses, search, category, sort]);

  return (
    <div className="min-h-screen bg-ink-50">
      <div className="bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <Badge className="mb-3 bg-white/15 text-white"><GraduationCap className="h-3.5 w-3.5" /> Course Catalog</Badge>
          <h1 className="font-display text-3xl lg:text-4xl font-extrabold">Explore All Courses</h1>
          <p className="mt-2 text-primary-100">Find the perfect course to advance your skills and career</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-4 mb-8">
          <div className="flex-1">
            <Input
              placeholder="Search courses, instructors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="flex gap-3">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="min-w-[140px]">
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} className="min-w-[140px]">
              <option value="latest">Latest</option>
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </Select>
          </div>
        </div>

        {(search || category !== 'All') && (
          <div className="mb-4 flex items-center gap-2">
            <span className="text-sm text-ink-500">Showing {filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
            <button
              onClick={() => { setSearch(''); setCategory('All'); }}
              className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              <X className="h-3 w-3" /> Clear filters
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size={32} /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-8 w-8" />}
            title="No courses found"
            description="Try adjusting your search or filters to find what you're looking for."
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course) => <CourseCard key={course.id} course={course} />)}
          </div>
        )}
      </div>
    </div>
  );
}
