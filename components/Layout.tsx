import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plane, User as UserIcon, LogOut, Menu, X, FileText } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  user: User | null;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const location = useLocation();

  return (
    <nav className="sticky top-0 z-50 bg-dark-bg/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2 group">
            <div className="w-8 h-8 bg-gradient-to-tr from-primary to-primary-light rounded-lg flex items-center justify-center transform group-hover:rotate-12 transition-transform">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">VoyageX</span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className={`text-sm font-medium transition-colors ${location.pathname === '/' ? 'text-primary-light' : 'text-gray-300 hover:text-white'}`}>Home</Link>
            <Link to="/documents" className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${location.pathname === '/documents' ? 'text-primary-light' : 'text-gray-300 hover:text-white'}`}>
              <FileText size={15} />
              Trip Docs
            </Link>
            <Link to="/about" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">About</Link>
            <Link to="/support" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">Support</Link>
            
            {user ? (
              <div className="flex items-center space-x-4 ml-4">
                <Link to="/dashboard" className="flex items-center space-x-2 text-sm font-medium text-white bg-white/10 px-4 py-2 rounded-full hover:bg-white/20 transition-all">
                  <UserIcon size={16} />
                  <span>{user.name.split(' ')[0]}</span>
                </Link>
                <button onClick={onLogout} className="text-gray-400 hover:text-white">
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="px-5 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-full transition-colors shadow-lg shadow-primary/30">
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
             <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-white p-2">
               {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
             </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-dark-card border-t border-white/10 animate-slide-up">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
             <Link to="/" onClick={() => setIsMenuOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/10">Home</Link>
             <Link to="/documents" onClick={() => setIsMenuOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/10">Trip Docs</Link>
             {user && <Link to="/dashboard" onClick={() => setIsMenuOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/10">My Account</Link>}
             {user ? (
               <button onClick={() => { setIsMenuOpen(false); onLogout(); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-white/10">Sign Out</button>
             ) : (
               <Link to="/login" onClick={() => setIsMenuOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-white/10">Sign In</Link>
             )}
          </div>
        </div>
      )}
    </nav>
  );
};

export const Footer = () => (
  <footer className="bg-dark-card border-t border-white/10 pt-12 pb-8 mt-20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white">VoyageX</span>
          </div>
          <p className="text-gray-400 text-sm">Experience the world with the most comprehensive travel booking platform. Flights, trains, buses - all in one place.</p>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-4">Company</h3>
          <ul className="space-y-2 text-gray-400 text-sm">
            <li><a href="#" className="hover:text-primary-light">About Us</a></li>
            <li><a href="#" className="hover:text-primary-light">Careers</a></li>
            <li><a href="#" className="hover:text-primary-light">Blog</a></li>
          </ul>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-4">Support</h3>
          <ul className="space-y-2 text-gray-400 text-sm">
            <li><a href="#" className="hover:text-primary-light">Help Center</a></li>
            <li><a href="#" className="hover:text-primary-light">Terms of Service</a></li>
            <li><a href="#" className="hover:text-primary-light">Privacy Policy</a></li>
          </ul>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-4">Contact</h3>
          <div className="space-y-2 text-gray-400 text-sm">
            <p>support@voyagex.com</p>
            <p>+1 (888) 123-4567</p>
            <div className="flex space-x-4 mt-4">
              {/* Social placeholders */}
              <div className="w-8 h-8 bg-white/10 rounded-full hover:bg-primary transition-colors cursor-pointer"></div>
              <div className="w-8 h-8 bg-white/10 rounded-full hover:bg-primary transition-colors cursor-pointer"></div>
              <div className="w-8 h-8 bg-white/10 rounded-full hover:bg-primary transition-colors cursor-pointer"></div>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 mt-12 pt-8 text-center text-gray-500 text-sm">
        © 2024 VoyageX Inc. All rights reserved.
      </div>
    </div>
  </footer>
);
