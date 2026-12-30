import React, { useState, useEffect } from 'react';
import { User, Booking, SavedSearch } from '../types';
import { api } from '../services/api';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Ticket, Bookmark, User as UserIcon, Calendar, Clock, MapPin, Download, FileText } from 'lucide-react';

interface BookingCardProps {
  booking: Booking;
}

const BookingCard: React.FC<BookingCardProps> = ({ booking }) => (
  <div className="bg-dark-card border border-white/5 rounded-xl p-6 mb-4 hover:border-white/20 transition-all">
     <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
           <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-primary-light">
              <Ticket size={20} />
           </div>
           <div>
             <p className="font-bold text-white text-lg">{booking.option.operator}</p>
             <p className="text-xs text-gray-400">Booking ID: {booking.id}</p>
           </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${booking.status === 'upcoming' ? 'bg-green-500/10 text-green-500' : 'bg-gray-500/10 text-gray-500'}`}>
          {booking.status.toUpperCase()}
        </span>
     </div>
     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
       <div className="space-y-1">
         <div className="text-xs text-gray-500 flex items-center gap-1"><Calendar size={12}/> Date</div>
         <div className="text-sm text-white font-medium">{new Date(booking.travelDate).toLocaleDateString()}</div>
       </div>
       <div className="space-y-1">
          <div className="text-xs text-gray-500 flex items-center gap-1"><Clock size={12}/> Duration</div>
          <div className="text-sm text-white font-medium">{booking.option.duration}</div>
       </div>
       <div className="space-y-1">
          <div className="text-xs text-gray-500 flex items-center gap-1"><MapPin size={12}/> Seats</div>
          <div className="text-sm text-white font-medium">{booking.passengers.map(p => p.seatNumber).join(', ')}</div>
       </div>
     </div>
     <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center">
        <span className="font-bold text-primary-light">₹{booking.totalAmount}</span>
        <button className="text-xs text-gray-300 hover:text-white flex items-center gap-1">
          <Download size={14}/> Download Ticket
        </button>
     </div>
  </div>
);

interface DashboardProps {
  user: User;
}

export const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'saved' | 'profile'>('overview');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  useEffect(() => {
    setBookings(api.getBookings(user.id));
    setSavedSearches(api.getSavedSearches(user.id));
  }, [user.id, activeTab]);

  const upcomingBookings = bookings.filter(b => b.status === 'upcoming');
  const totalSpent = bookings.reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="flex flex-col md:flex-row min-h-[600px] gap-8">
      {/* Sidebar */}
      <div className="w-full md:w-64 space-y-2">
        <div className="p-6 bg-gradient-to-br from-primary-dark to-dark-card rounded-2xl mb-6 text-center border border-white/10">
           <div className="w-20 h-20 bg-white/10 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl font-bold text-white">
             {user.name.charAt(0)}
           </div>
           <h3 className="font-bold text-white">{user.name}</h3>
           <p className="text-xs text-gray-300">{user.email}</p>
        </div>
        
        {[
          { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'bookings', label: 'My Bookings', icon: Ticket },
          { id: 'saved', label: 'Saved Searches', icon: Bookmark },
          { id: 'profile', label: 'Profile Settings', icon: UserIcon },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === item.id 
                  ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={18} />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          )
        })}

        <Link
          to="/documents"
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-gray-300 hover:bg-primary/15 hover:text-white border border-white/5 mt-2"
        >
          <FileText size={18} className="text-primary-light" />
          <span className="font-medium text-sm">Analyze Trip Docs</span>
        </Link>
      </div>

      {/* Content Area */}
      <div className="flex-1">
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-dark-card p-6 rounded-2xl border border-white/5">
                   <p className="text-gray-400 text-sm mb-1">Upcoming Trips</p>
                   <p className="text-3xl font-bold text-white">{upcomingBookings.length}</p>
                </div>
                <div className="bg-dark-card p-6 rounded-2xl border border-white/5">
                   <p className="text-gray-400 text-sm mb-1">Total Bookings</p>
                   <p className="text-3xl font-bold text-white">{bookings.length}</p>
                </div>
                <div className="bg-dark-card p-6 rounded-2xl border border-white/5">
                   <p className="text-gray-400 text-sm mb-1">Total Spent</p>
                   <p className="text-3xl font-bold text-accent">₹{totalSpent.toLocaleString()}</p>
                </div>
             </div>
             
             <div>
               <h3 className="text-xl font-bold text-white mb-4">Upcoming Trips</h3>
               {upcomingBookings.length > 0 ? (
                 upcomingBookings.map(b => <BookingCard key={b.id} booking={b} />)
               ) : (
                 <div className="p-8 text-center bg-white/5 rounded-xl border border-white/5 border-dashed">
                   <p className="text-gray-400">No upcoming trips scheduled.</p>
                 </div>
               )}
             </div>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="animate-fade-in">
            <h3 className="text-xl font-bold text-white mb-6">Booking History</h3>
            {bookings.length > 0 ? (
              bookings.map(b => <BookingCard key={b.id} booking={b} />)
            ) : (
              <p className="text-gray-400">No booking history found.</p>
            )}
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="animate-fade-in">
             <h3 className="text-xl font-bold text-white mb-6">Saved Searches</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {savedSearches.length > 0 ? savedSearches.map(s => (
                 <div key={s.id} className="bg-dark-card p-6 rounded-xl border border-white/5 hover:border-primary/50 transition-all group relative">
                    <button 
                      onClick={() => api.removeSavedSearch(user.id, s.id)} 
                      className="absolute top-4 right-4 text-gray-600 hover:text-red-500"
                    >×</button>
                    <div className="flex items-center gap-2 mb-2">
                       <span className="uppercase text-xs font-bold text-primary-light bg-primary/10 px-2 py-1 rounded">{s.type}</span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-white text-lg">
                       <span>{s.from}</span>
                       <span className="text-gray-500">→</span>
                       <span>{s.to}</span>
                    </div>
                    <div className="mt-4 flex justify-between items-center">
                       <span className="text-xs text-gray-500">Checked: {new Date(s.lastChecked).toLocaleDateString()}</span>
                       <button className="text-sm text-primary hover:text-white transition-colors">Search Again</button>
                    </div>
                 </div>
               )) : <p className="text-gray-400 col-span-2">No saved searches yet.</p>}
             </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="animate-fade-in max-w-lg">
             <h3 className="text-xl font-bold text-white mb-6">Profile Settings</h3>
             <div className="space-y-4">
                <div>
                   <label className="block text-xs text-gray-400 mb-1">Full Name</label>
                   <input type="text" value={user.name} disabled className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-gray-300 cursor-not-allowed"/>
                </div>
                <div>
                   <label className="block text-xs text-gray-400 mb-1">Email Address</label>
                   <input type="email" value={user.email} disabled className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-gray-300 cursor-not-allowed"/>
                </div>
                <div>
                   <label className="block text-xs text-gray-400 mb-1">Phone Number</label>
                   <input type="tel" value={user.phone} className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-primary focus:outline-none"/>
                </div>
                <button className="px-6 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg font-medium transition-colors">Save Changes</button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};