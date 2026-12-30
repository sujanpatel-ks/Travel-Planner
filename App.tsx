import React, { useState, useEffect } from 'react';
import { Header, Footer } from './components/Layout';
import { SearchForm, ResultCard } from './components/SearchComponents';
import { BookingFlow } from './components/BookingFlow';
import { Dashboard } from './components/Dashboard';
import { DocumentAnalyzer } from './components/DocumentAnalyzer';
import { api } from './services/api';
import { SearchParams, TransportOption, Booking, User, SavedSearch } from './types';
import { HashRouter, Routes, Route, Link } from 'react-router-dom';
import { Loader2, CheckCircle2, FileText, ArrowRight } from 'lucide-react';

const HomePage = ({ user }: { user: User | null }) => {
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<TransportOption[]>([]);
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [selectedOption, setSelectedOption] = useState<TransportOption | null>(null);
  const [currentSearchParams, setCurrentSearchParams] = useState<SearchParams | null>(null);
  const [bookingComplete, setBookingComplete] = useState<Booking | null>(null);

  const handleSearch = async (params: SearchParams) => {
    setIsSearching(true);
    setSearchPerformed(true);
    setCurrentSearchParams(params);
    setBookingComplete(null);
    setResults([]);
    
    // Save search if user is logged in
    if (user) {
        api.saveSearch(user.id, {
            ...params,
            id: Date.now().toString(),
            lastChecked: new Date().toISOString()
        });
    }

    try {
      const data = await api.search(params.type, params.from, params.to, params.date);
      setResults(data);
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleBookingComplete = (booking: Booking) => {
    setSelectedOption(null);
    setBookingComplete(booking);
    if (user) {
        api.createBooking(user.id, booking);
    }
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Hero Section */}
      <div className="relative h-[600px] w-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-dark via-primary to-black opacity-80 z-0"></div>
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?ixlib=rb-4.0.3&auto=format&fit=crop&w=2021&q=80')] bg-cover bg-center mix-blend-overlay z-0"></div>
        
        <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4 pb-20">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 animate-fade-in tracking-tight">
            Discover <span className="text-accent">Amazing</span> Destinations
          </h1>
          <p className="text-xl text-gray-200 max-w-2xl mb-12 animate-slide-up animation-delay-200">
            Compare and book flights, trains, and buses seamlessly. Your journey begins here.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <SearchForm onSearch={handleSearch} isLoading={isSearching} />

        {/* Success Message */}
        {bookingComplete && (
            <div className="mt-12 bg-green-500/10 border border-green-500/20 rounded-2xl p-8 text-center animate-fade-in">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 size={32} className="text-white"/>
                </div>
                <h2 className="text-3xl font-bold text-white mb-2">Booking Confirmed!</h2>
                <p className="text-gray-300 mb-6">Your booking ID is <span className="text-white font-mono font-bold">{bookingComplete.id}</span>. A confirmation email has been sent.</p>
                <button onClick={() => setBookingComplete(null)} className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg">Book Another Trip</button>
            </div>
        )}

        {/* Loading / Results */}
        {isSearching && (
          <div className="mt-20 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-gray-400">Finding the best options for you...</p>
          </div>
        )}

        {!isSearching && searchPerformed && !bookingComplete && (
          <div className="mt-16 animate-slide-up">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              Available Options <span className="text-sm font-normal text-gray-500 bg-white/5 px-3 py-1 rounded-full">{results.length} found</span>
            </h2>
            
            {/* Recommendations */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
               <div className="bg-gradient-to-br from-green-500/20 to-transparent border border-green-500/30 p-4 rounded-xl">
                  <div className="text-green-400 text-xs font-bold uppercase tracking-wider mb-1">Cheapest</div>
                  <div className="font-bold text-white">₹{Math.min(...results.map(r => r.price))}</div>
               </div>
               <div className="bg-gradient-to-br from-blue-500/20 to-transparent border border-blue-500/30 p-4 rounded-xl">
                  <div className="text-blue-400 text-xs font-bold uppercase tracking-wider mb-1">Fastest</div>
                  <div className="font-bold text-white">4h 30m</div>
               </div>
               <div className="bg-gradient-to-br from-purple-500/20 to-transparent border border-purple-500/30 p-4 rounded-xl">
                  <div className="text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">Top Rated</div>
                  <div className="font-bold text-white">4.8/5.0</div>
               </div>
            </div>

            <div className="space-y-4">
              {results.map(option => (
                <ResultCard 
                  key={option.id} 
                  option={option} 
                  onBook={(opt) => setSelectedOption(opt)} 
                />
              ))}
            </div>
          </div>
        )}

        {/* Stats Section (Only show if no search) */}
        {!searchPerformed && (
           <>
             <div className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-8">
                {[
                  { label: 'Customers', value: '50K+' },
                  { label: 'Travelers', value: '1M+' },
                  { label: 'Destinations', value: '5K+' },
                  { label: 'Support', value: '24/7' },
                ].map((stat, i) => (
                  <div key={i} className="text-center p-6 bg-white/5 rounded-2xl border border-white/5 hover:border-primary/30 transition-colors">
                     <div className="text-3xl md:text-4xl font-bold text-white mb-2">{stat.value}</div>
                     <div className="text-sm text-gray-400 uppercase tracking-wide">{stat.label}</div>
                  </div>
                ))}
             </div>

             {/* Document Analyzer Callout */}
             <div className="mt-16 bg-gradient-to-br from-dark-card via-dark-card to-primary/15 border border-white/10 rounded-2xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
               <div className="flex items-start gap-4">
                 <div className="w-12 h-12 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
                   <FileText className="w-6 h-6 text-primary-light" />
                 </div>
                 <div>
                   <h2 className="text-xl font-bold text-white mb-1">Analyze Travel Documents & Files</h2>
                   <p className="text-sm text-gray-400 max-w-xl">
                     Upload PDF tickets, Word itineraries, Excel expense sheets, or PowerPoint trip decks to summarize key points, extract structured data, and ask grounded questions.
                   </p>
                 </div>
               </div>
               <Link
                 to="/documents"
                 className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-primary/25 shrink-0"
               >
                 Open Doc Analyzer
                 <ArrowRight size={16} />
               </Link>
             </div>
           </>
        )}
      </div>

      {/* Booking Modal */}
      {selectedOption && currentSearchParams && (
        <BookingFlow 
          option={selectedOption}
          initialPassengers={currentSearchParams.passengers}
          currentUser={user}
          onCancel={() => setSelectedOption(null)}
          onComplete={handleBookingComplete}
        />
      )}
    </>
  );
};

const App = () => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Load user from storage or simple mock check
    const stored = api.getUser();
    if (stored) setUser(stored);
  }, []);

  const handleLogin = () => {
    const u = api.login('demo@voyagex.com');
    setUser(u);
  };

  const handleLogout = () => {
    localStorage.removeItem('voyagex_user');
    setUser(null);
  };

  return (
    <HashRouter>
      <div className="min-h-screen bg-dark-bg text-white selection:bg-primary selection:text-white">
        <Header user={user} onLogout={handleLogout} />
        
        <Routes>
          <Route path="/" element={<HomePage user={user} />} />
          <Route path="/documents" element={<DocumentAnalyzer />} />
          <Route path="/dashboard" element={user ? (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                  <h1 className="text-3xl font-bold text-white mb-8">My Account</h1>
                  <Dashboard user={user} />
              </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
               <h2 className="text-2xl font-bold mb-4">Please Sign In</h2>
               <button onClick={handleLogin} className="px-6 py-2 bg-primary text-white rounded-lg">Sign In Demo User</button>
            </div>
          )} />
          <Route path="/login" element={
            <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
              <div className="w-full max-w-md bg-dark-card border border-white/10 rounded-2xl p-8 text-center">
                 <h2 className="text-2xl font-bold mb-6">Welcome Back</h2>
                 <p className="text-gray-400 mb-8">Sign in to access your bookings and saved searches.</p>
                 <button onClick={() => { handleLogin(); window.history.back(); }} className="w-full py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold transition-all shadow-lg shadow-primary/20">
                   Sign In as Demo User
                 </button>
              </div>
            </div>
          } />
        </Routes>

        <Footer />
      </div>
    </HashRouter>
  );
};

export default App;
