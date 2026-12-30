import React, { useState } from 'react';
import { 
  Search, MapPin, Calendar, Users, Plane, Train, Bus, ArrowRight, Clock, DollarSign, Star, AlertCircle, Filter, CheckCircle2,
  Wifi, Zap, Coffee, Tv, Wind, Armchair, Utensils 
} from 'lucide-react';
import { SearchParams, TransportOption, TransportType } from '../types';

// --- Hero Search Form ---

interface SearchFormProps {
  onSearch: (params: SearchParams) => void;
  isLoading: boolean;
}

export const SearchForm: React.FC<SearchFormProps> = ({ onSearch, isLoading }) => {
  const [transportType, setTransportType] = useState<TransportType | 'all'>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState('');
  const [passengers, setPassengers] = useState(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to || !date) return;
    onSearch({ type: transportType, from, to, date, passengers });
  };

  const types = [
    { id: 'all', label: 'All', icon: MapPin },
    { id: 'flight', label: 'Flights', icon: Plane },
    { id: 'train', label: 'Trains', icon: Train },
    { id: 'bus', label: 'Buses', icon: Bus },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto -mt-24 relative z-20 px-4">
      <div className="bg-dark-card/90 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl shadow-black/50 animate-slide-up">
        
        {/* Type Selector */}
        <div className="flex space-x-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
          {types.map((t) => {
            const Icon = t.icon;
            const isActive = transportType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTransportType(t.id as any)}
                className={`flex items-center space-x-2 px-6 py-3 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                  isActive 
                    ? 'bg-primary text-white shadow-lg shadow-primary/25 scale-105' 
                    : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={16} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Fields */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3 relative group">
            <label className="text-xs text-gray-400 ml-4 mb-1 block">From</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-primary transition-colors" size={20} />
              <input 
                type="text" 
                placeholder="City or Airport" 
                className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="md:col-span-3 relative group">
            <label className="text-xs text-gray-400 ml-4 mb-1 block">To</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-primary transition-colors" size={20} />
              <input 
                type="text" 
                placeholder="Destination" 
                className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="md:col-span-2 relative group">
            <label className="text-xs text-gray-400 ml-4 mb-1 block">Date</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-primary transition-colors" size={20} />
              <input 
                type="date" 
                className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all [&::-webkit-calendar-picker-indicator]:invert"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="md:col-span-2 relative group">
            <label className="text-xs text-gray-400 ml-4 mb-1 block">Travelers</label>
            <div className="relative">
              <Users className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-primary transition-colors" size={20} />
              <select 
                className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none"
                value={passengers}
                onChange={(e) => setPassengers(Number(e.target.value))}
              >
                {[1,2,3,4,5,6,7,8].map(n => <option key={n} value={n} className="bg-dark-card">{n} Passenger{n>1?'s':''}</option>)}
              </select>
            </div>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full h-[50px] bg-primary hover:bg-primary-dark text-white font-bold rounded-xl flex items-center justify-center space-x-2 transition-all shadow-lg shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Search</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- Result Card ---

interface ResultCardProps {
  option: TransportOption;
  onBook: (option: TransportOption) => void;
}

export const ResultCard: React.FC<ResultCardProps> = ({ option, onBook }) => {
  const Icon = option.type === 'flight' ? Plane : option.type === 'train' ? Train : Bus;
  const colorClass = option.type === 'flight' ? 'text-blue-400' : option.type === 'train' ? 'text-orange-400' : 'text-emerald-400';

  const getAmenityIcon = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('wifi')) return <Wifi size={14} />;
    if (lower.includes('power') || lower.includes('charging') || lower.includes('light')) return <Zap size={14} />;
    if (lower.includes('meal') || lower.includes('pantry') || lower.includes('dinner') || lower.includes('breakfast')) return <Utensils size={14} />;
    if (lower.includes('water') || lower.includes('coffee') || lower.includes('tea')) return <Coffee size={14} />;
    if (lower.includes('entertainment') || lower.includes('movie') || lower.includes('tv') || lower.includes('screen')) return <Tv size={14} />;
    if (lower.includes('ac') || lower.includes('toilet') || lower.includes('air')) return <Wind size={14} />;
    if (lower.includes('legroom') || lower.includes('recliner') || lower.includes('bedding') || lower.includes('sleeper') || lower.includes('blanket')) return <Armchair size={14} />;
    return <CheckCircle2 size={14} />;
  };

  return (
    <div className="bg-dark-card hover:bg-dark-cardHover border border-white/5 rounded-2xl p-6 transition-all duration-300 group">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        {/* Left: Operator Info */}
        <div className="flex items-center space-x-4">
          <div className={`w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center ${colorClass}`}>
            <Icon size={24} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-white">{option.operator}</h3>
            <div className="flex items-center space-x-2 text-sm text-gray-400">
              <span className="uppercase">{option.type}</span>
              {option.number && (
                <>
                  <span className="w-1 h-1 bg-gray-600 rounded-full" />
                  <span>{option.number}</span>
                </>
              )}
              {option.rating && (
                <>
                  <span className="w-1 h-1 bg-gray-600 rounded-full" />
                  <span className="flex items-center text-accent"><Star size={12} className="fill-current mr-1"/>{option.rating.toFixed(1)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Center: Timing & Duration */}
        <div className="flex items-center justify-center space-x-6 flex-1">
          <div className="text-center">
            <div className="text-xl font-bold text-white">{option.departureTime}</div>
            <div className="text-xs text-gray-500">Departure</div>
          </div>
          <div className="flex flex-col items-center w-24">
            <div className="text-xs text-gray-500 mb-1">{option.duration}</div>
            <div className="w-full h-[2px] bg-white/10 relative">
              <div className="absolute top-1/2 left-0 -translate-y-1/2 w-2 h-2 rounded-full bg-white/20" />
              <div className="absolute top-1/2 right-0 -translate-y-1/2 w-2 h-2 rounded-full bg-white/20" />
            </div>
            <div className="text-[10px] text-gray-500 mt-1">{option.stops !== undefined ? (option.stops === 0 ? 'Non-stop' : `${option.stops} Stop`) : 'Direct'}</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-white">{option.arrivalTime}</div>
            <div className="text-xs text-gray-500">Arrival</div>
          </div>
        </div>

        {/* Right: Price & Action */}
        <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2 border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0 md:pl-6 min-w-[140px]">
          <div className="text-right">
            <div className="text-2xl font-bold text-white text-primary-light">₹{option.price}</div>
            <div className="text-xs text-gray-500">{option.availableSeats} Seats Left</div>
          </div>
          <button 
            onClick={() => onBook(option)}
            className="px-6 py-2 bg-white text-black font-semibold rounded-lg hover:bg-primary hover:text-white transition-colors text-sm"
          >
            Book Now
          </button>
        </div>
      </div>
      
      {/* Footer: Amenities */}
      {option.amenities && option.amenities.length > 0 && (
        <div className="mt-5 pt-4 border-t border-white/5">
          <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-3">Amenities</p>
          <div className="flex flex-wrap gap-2">
            {option.amenities.map((amenity, idx) => (
              <div key={idx} className="group/amenity flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-primary/20 rounded-lg text-xs text-gray-300 hover:text-white transition-all border border-white/5 hover:border-primary/30 cursor-default">
                  <span className="text-gray-400 group-hover/amenity:text-primary-light transition-colors">{getAmenityIcon(amenity)}</span>
                  <span>{amenity}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};