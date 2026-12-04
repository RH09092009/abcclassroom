import { Link } from 'react-router-dom';
import { GraduationCap, Mail, Phone, Facebook, Youtube, Twitter, Instagram } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-ink-950 text-ink-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">ABC<span className="text-primary-400"> CLASSROOM</span></span>
            </Link>
            <p className="text-sm text-ink-400 leading-relaxed">
              Premium online learning platform. Learn from expert mentors, advance your skills, and build your future.
            </p>
            <div className="flex gap-3 mt-5">
              {[Facebook, Youtube, Twitter, Instagram].map((Icon, i) => (
                <a key={i} href="#" className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-800 hover:bg-primary-600 transition-colors">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-4">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/courses" className="hover:text-primary-400 transition-colors">All Courses</Link></li>
              <li><Link to="/#about" className="hover:text-primary-400 transition-colors">About Us</Link></li>
              <li><Link to="/#features" className="hover:text-primary-400 transition-colors">Features</Link></li>
              <li><Link to="/#faq" className="hover:text-primary-400 transition-colors">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-4">Support</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/#contact" className="hover:text-primary-400 transition-colors">Contact Us</Link></li>
              <li><Link to="/login" className="hover:text-primary-400 transition-colors">Student Login</Link></li>
              <li><Link to="/signup" className="hover:text-primary-400 transition-colors">Create Account</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-4">Get in Touch</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-primary-400" />
                <a href="tel:01983663673" className="hover:text-primary-400">01983663673</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-primary-400" />
                <a href="mailto:support@abcclassroom.com" className="hover:text-primary-400">support@abcclassroom.com</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-ink-800 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-xs text-ink-500">© {new Date().getFullYear()} ABC CLASSROOM. All rights reserved.</p>
          <p className="text-xs text-ink-500">Built with passion for education.</p>
        </div>
      </div>
    </footer>
  );
}
