import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ArrowRight, Play, Star, Users, BookOpen, Award, Shield, Clock, Zap,
  CheckCircle2, ChevronDown, Phone, Mail, MapPin, GraduationCap, Video, FileText, Bell, TrendingUp,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Course } from '@/types';
import { formatMoney } from '@/utils/helpers';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Feedback';

const heroImg = 'https://images.pexels.com/photos/7776433/pexels-photo-7776433.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

const testimonialsData = [
  { name: 'Tariq Ahmed', role: 'HSC Student', img: 'https://images.pexels.com/photos/5308640/pexels-photo-5308640.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', text: 'ABC CLASSROOM changed how I study. The recorded classes are crystal clear and I can rewind anytime. Best platform in Bangladesh.' },
  { name: 'Nusrat Jahan', role: 'Admission Candidate', img: 'https://images.pexels.com/photos/35721587/pexels-photo-35721587.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', text: 'The mentors are excellent. PDF notes and assignments helped me stay on track. The enrollment process was super smooth with bKash.' },
  { name: 'Rakib Hasan', role: 'University Student', img: 'https://images.pexels.com/photos/6942776/pexels-photo-6942776.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', text: 'I got my invoice instantly after approval and could download all course materials. The support team responds quickly too.' },
  { name: 'Sadia Islam', role: 'Job Seeker', img: 'https://images.pexels.com/photos/37273005/pexels-photo-37273005.png?auto=compress&cs=tinysrgb&h=200&w=200', text: 'The certificates helped my CV stand out. Affordable pricing and professional quality. Highly recommended for Bangladeshi students.' },
];

const features = [
  { icon: Video, title: 'Recorded Classes', desc: 'Watch HD video lectures anytime, anywhere. Pause, rewind, and replay as much as you need.' },
  { icon: FileText, title: 'PDF Notes & Assignments', desc: 'Download comprehensive study notes and practice with structured assignments for every course.' },
  { icon: Award, title: 'Certificates', desc: 'Earn verified certificates upon course completion to showcase your achievements.' },
  { icon: Bell, title: 'Real-time Notifications', desc: 'Stay updated with instant alerts when new classes, notes, or announcements are posted.' },
  { icon: Shield, title: 'Secure Payments', desc: 'Pay via bKash, Nagad, or Rocket. Your transactions are protected and tracked with invoices.' },
  { icon: Users, title: 'Expert Mentors', desc: 'Learn from experienced mentors who upload quality content and provide dedicated support.' },
];

const faqs = [
  { q: 'How do I enroll in a course?', a: 'Browse the course catalog, click on any course, then click "Enroll Now". Choose your payment method (bKash, Nagad, or Rocket), send the course fee to the displayed number, and submit your transaction ID. The admin will verify your payment and grant you access.' },
  { q: 'What payment methods are supported?', a: 'We support bKash (01711267592), Nagad (01711267592), and Rocket (01947830090). You can also call our helpline at 01983663673 for assistance.' },
  { q: 'How do I get my invoice?', a: 'Once your payment is approved, a professional invoice is automatically generated. You can download it as a PDF from your dashboard under "Payment History".' },
  { q: 'Can I access course materials after enrollment?', a: 'Yes! After enrollment is approved, you get full access to all recorded videos, PDF notes, assignments, and announcements for that course.' },
  { q: 'How do I report a problem?', a: 'Go to your student dashboard and open the "Support" section. You can submit a problem with a title, category, message, and optional screenshot. The admin team will respond promptly.' },
  { q: 'Do I get a certificate?', a: 'Yes, upon completing a course you receive a verified certificate that you can download and share on your CV or professional profiles.' },
];

const stats = [
  { icon: Users, label: 'Active Students', value: '2,500+' },
  { icon: BookOpen, label: 'Courses', value: '120+' },
  { icon: Award, label: 'Certificates Issued', value: '5,800+' },
  { icon: Star, label: 'Student Rating', value: '4.9/5' },
];

export function HomePage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('courses')
        .select('*')
        .eq('published', true)
        .eq('archived', false)
        .order('created_at', { ascending: false })
        .limit(6);
      setCourses(data as Course[] ?? []);
      setLoading(false);
    })();
  }, []);

  const featured = courses.filter((c) => c.featured).slice(0, 3);
  const latest = courses.slice(0, 3);
  const displayCourses = featured.length >= 3 ? featured : latest;

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0 bg-grid-light opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50/40 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="animate-slide-up">
              <Badge variant="primary" className="mb-5 px-3 py-1.5">
                <Zap className="h-3.5 w-3.5" /> Bangladesh's Premier EdTech Platform
              </Badge>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-ink-900 text-balance leading-[1.1]">
                Learn from the <span className="text-primary-600">best mentors</span>, advance your future
              </h1>
              <p className="mt-5 text-lg text-ink-600 max-w-xl leading-relaxed">
                Access expert-led courses, recorded classes, PDF notes, and assignments. Enroll securely with bKash, Nagad, or Rocket. Get certified and grow your career.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/courses" className="btn-primary !px-6 !py-3 !text-base">
                  Explore Courses <ArrowRight className="h-5 w-5" />
                </Link>
                <Link to="/signup" className="btn-secondary !px-6 !py-3 !text-base">
                  <Play className="h-4 w-4" /> Start Learning Free
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {stats.map((s) => (
                  <div key={s.label}>
                    <div className="flex items-center gap-2 text-primary-600 mb-1">
                      <s.icon className="h-4 w-4" />
                    </div>
                    <p className="font-display text-2xl font-extrabold text-ink-900">{s.value}</p>
                    <p className="text-xs text-ink-500">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative animate-fade-in">
              <div className="absolute -inset-4 bg-gradient-to-tr from-primary-200/30 to-accent-200/30 rounded-3xl blur-2xl" />
              <div className="relative rounded-3xl overflow-hidden shadow-float ring-1 ring-ink-200/50">
                <img src={heroImg} alt="Student learning online" className="w-full h-[420px] object-cover" />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-ink-950/80 to-transparent p-6">
                  <div className="glass rounded-xl p-4 flex items-center gap-3 animate-float">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-500 text-white">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink-900">Enrollment Approved</p>
                      <p className="text-xs text-ink-500">Access granted instantly</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Courses */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <div>
              <Badge variant="accent" className="mb-3"><TrendingUp className="h-3.5 w-3.5" /> Trending Now</Badge>
              <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-ink-900">Latest & Popular Courses</h2>
              <p className="mt-2 text-ink-500">Handpicked courses to accelerate your learning journey</p>
            </div>
            <Link to="/courses" className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Spinner size={32} /></div>
          ) : displayCourses.length === 0 ? (
            <div className="text-center py-20">
              <GraduationCap className="h-12 w-12 text-ink-300 mx-auto mb-3" />
              <p className="text-ink-500">Courses are being prepared. Check back soon!</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 lg:py-20 bg-ink-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="primary" className="mb-3"><Award className="h-3.5 w-3.5" /> Why Choose Us</Badge>
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-ink-900">Why ABC CLASSROOM?</h2>
            <p className="mt-2 text-ink-500">Everything you need for a complete learning experience</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <Card key={f.title} hover className="p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-600 mb-4">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-ink-900 mb-2">{f.title}</h3>
                <p className="text-sm text-ink-500 leading-relaxed">{f.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-16 lg:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="relative">
              <div className="rounded-3xl overflow-hidden shadow-float ring-1 ring-ink-200/50">
                <img src="https://images.pexels.com/photos/8055848/pexels-photo-8055848.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Online learning" className="w-full h-[400px] object-cover" />
              </div>
              <div className="absolute -top-4 -right-4 glass rounded-2xl p-5 shadow-float animate-float">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-500 text-white">
                    <Clock className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold text-ink-900">24/7</p>
                    <p className="text-xs text-ink-500">Access Anytime</p>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <Badge variant="accent" className="mb-3"><GraduationCap className="h-3.5 w-3.5" /> About Us</Badge>
              <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-ink-900 text-balance">A platform built for Bangladeshi students</h2>
              <p className="mt-4 text-ink-600 leading-relaxed">
                ABC CLASSROOM is dedicated to making quality education accessible to everyone. We connect students with expert mentors through an easy-to-use online platform.
              </p>
              <p className="mt-3 text-ink-600 leading-relaxed">
                From recorded video lectures to downloadable PDF notes, structured assignments, and verified certificates — we provide a complete learning ecosystem. Our secure payment system supports bKash, Nagad, and Rocket, making enrollment effortless.
              </p>
              <div className="mt-6 space-y-3">
                {['Expert mentors and quality content', 'Secure local payment methods', 'Instant access after approval', 'Professional certificates'].map((item) => (
                  <div key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-success-500 shrink-0" />
                    <span className="text-sm font-medium text-ink-700">{item}</span>
                  </div>
                ))}
              </div>
              <Link to="/signup" className="btn-primary mt-8">Join Now <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 lg:py-20 bg-ink-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="success" className="mb-3"><Star className="h-3.5 w-3.5" /> Testimonials</Badge>
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-ink-900">What our students say</h2>
            <p className="mt-2 text-ink-500">Real stories from learners who advanced their careers with us</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {testimonialsData.map((t) => (
              <Card key={t.name} className="p-6">
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-accent-400 text-accent-400" />)}
                </div>
                <p className="text-sm text-ink-600 leading-relaxed mb-4">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <img src={t.img} alt={t.name} className="h-10 w-10 rounded-full object-cover ring-2 ring-white" />
                  <div>
                    <p className="text-sm font-bold text-ink-900">{t.name}</p>
                    <p className="text-xs text-ink-500">{t.role}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 lg:py-20 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="primary" className="mb-3"><ChevronDown className="h-3.5 w-3.5" /> FAQ</Badge>
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-ink-900">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((f, i) => (
              <Card key={i} className="overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between p-5 text-left"
                >
                  <span className="font-semibold text-ink-900">{f.q}</span>
                  <ChevronDown className={`h-5 w-5 text-ink-400 transition-transform shrink-0 ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-sm text-ink-600 leading-relaxed animate-fade-in">{f.a}</div>
                )}
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-16 lg:py-20 bg-ink-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <Badge variant="accent" className="mb-3"><Phone className="h-3.5 w-3.5" /> Get in Touch</Badge>
              <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-ink-900">Have questions? We're here to help.</h2>
              <p className="mt-3 text-ink-600 leading-relaxed">
                Reach out to our helpline for any enrollment or course-related questions. Our team is ready to assist you.
              </p>
              <div className="mt-6 space-y-4">
                <a href="tel:01983663673" className="flex items-center gap-4 group">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-600 group-hover:bg-primary-600 group-hover:text-white transition-colors">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-ink-500">Helpline</p>
                    <p className="font-display text-lg font-bold text-ink-900">01983663673</p>
                  </div>
                </a>
                <a href="mailto:support@abcclassroom.com" className="flex items-center gap-4 group">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-600 group-hover:bg-accent-600 group-hover:text-white transition-colors">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-ink-500">Email</p>
                    <p className="font-display text-lg font-bold text-ink-900">support@abcclassroom.com</p>
                  </div>
                </a>
              </div>
            </div>
            <Card className="p-8 bg-gradient-to-br from-primary-600 to-primary-800 text-white border-0">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-display text-xl font-extrabold">Ready to start?</p>
                  <p className="text-sm text-primary-100">Join thousands of students today</p>
                </div>
              </div>
              <p className="text-primary-100 text-sm leading-relaxed mb-6">
                Create your free account and browse our catalog. Enroll with secure local payment methods and start learning immediately after approval.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/signup" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-primary-700 hover:bg-primary-50 transition-colors">
                  Create Account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/courses" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/20 transition-colors">
                  Browse Courses
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

export function CourseCard({ course }: { course: Course }) {
  const finalPrice = course.price - course.discount;
  return (
    <Link to={`/courses/${course.slug}`} className="group">
      <Card hover className="overflow-hidden h-full flex flex-col">
        <div className="relative h-48 overflow-hidden bg-ink-100">
          {course.poster ? (
            <img src={course.poster} alt={course.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary-100 to-primary-200">
              <GraduationCap className="h-12 w-12 text-primary-400" />
            </div>
          )}
          {course.featured && (
            <Badge variant="accent" className="absolute top-3 left-3 shadow-sm">
              <Star className="h-3 w-3" /> Featured
            </Badge>
          )}
        </div>
        <div className="p-5 flex-1 flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="neutral">{course.category}</Badge>
            <span className="text-xs text-ink-400 flex items-center gap-1"><Clock className="h-3 w-3" /> {course.duration || 'Self-paced'}</span>
          </div>
          <h3 className="font-display text-lg font-bold text-ink-900 line-clamp-2 group-hover:text-primary-600 transition-colors">{course.title}</h3>
          <p className="mt-1.5 text-sm text-ink-500 line-clamp-2 flex-1">{course.description}</p>
          <div className="mt-4 flex items-center justify-between">
            <div>
              {course.discount > 0 ? (
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl font-extrabold text-primary-600">{formatMoney(finalPrice)}</span>
                  <span className="text-xs text-ink-400 line-through">{formatMoney(course.price)}</span>
                </div>
              ) : (
                <span className="font-display text-xl font-extrabold text-primary-600">{course.price === 0 ? 'Free' : formatMoney(course.price)}</span>
              )}
            </div>
            <span className="text-sm font-semibold text-primary-600 group-hover:gap-2 flex items-center gap-1 transition-all">
              Enroll <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
