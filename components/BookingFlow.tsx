import React, { useState, useEffect } from 'react';
import { User, CreditCard, CheckCircle, ChevronRight, ChevronLeft, AlertCircle, Smartphone, Mail, Lock, Building, ShieldCheck, Plane, Train, Bus } from 'lucide-react';
import { TransportOption, Passenger, Booking } from '../types';

interface BookingFlowProps {
  option: TransportOption;
  initialPassengers: number;
  onComplete: (booking: Booking) => void;
  onCancel: () => void;
  currentUser: any;
}

export const BookingFlow: React.FC<BookingFlowProps> = ({ option, initialPassengers, onComplete, onCancel, currentUser }) => {
  const [step, setStep] = useState(1);
  const [passengers, setPassengers] = useState<Passenger[]>(
    Array.from({ length: initialPassengers }).map((_, i) => ({
      id: `pax-${i}`,
      fullName: '',
      age: '',
      gender: 'male'
    }))
  );
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [contact, setContact] = useState({ email: currentUser?.email || '', phone: currentUser?.phone || '' });
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'netbanking'>('card');
  const [isProcessing, setIsProcessing] = useState(false);

  // --- Calculations ---
  const baseFare = option.price * passengers.length;
  const taxes = Math.round(baseFare * 0.12);
  const convFee = 99;
  const totalAmount = baseFare + taxes + convFee;

  // --- Step 1: Pax Details ---
  const updatePassenger = (idx: number, field: keyof Passenger, value: string) => {
    const newPax = [...passengers];
    newPax[idx] = { ...newPax[idx], [field]: value };
    setPassengers(newPax);
  };

  const isStep1Valid = passengers.every(p => p.fullName && p.age) && contact.email && contact.phone;

  // --- Step 2: Seat Selection ---
  const toggleSeat = (seatId: string) => {
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats(selectedSeats.filter(id => id !== seatId));
    } else {
      if (selectedSeats.length < passengers.length) {
        setSelectedSeats([...selectedSeats, seatId]);
      }
    }
  };

  const SeatMap = () => {
    const rows = 15;
    const cols = 6;
    // Mock booked seats
    const bookedSeats = ['2A', '2B', '5C', '5D', '10A'];

    return (
      <div className="w-full overflow-x-auto pb-4">
        <div className="min-w-[300px] flex flex-col items-center gap-2">
          <div className="w-full max-w-sm h-8 bg-white/5 rounded-t-3xl flex items-center justify-center mb-4 border-b border-white/10 text-xs text-gray-500 uppercase tracking-widest">
            Front of Vehicle
          </div>
          {Array.from({ length: rows }).map((_, r) => (
            <div key={r} className="flex gap-8">
              <div className="flex gap-2">
                {['A', 'B', 'C'].map(c => {
                  const seatId = `${r + 1}${c}`;
                  const isBooked = bookedSeats.includes(seatId);
                  const isSelected = selectedSeats.includes(seatId);
                  return (
                    <button
                      key={seatId}
                      disabled={isBooked || (!isSelected && selectedSeats.length >= passengers.length)}
                      onClick={() => toggleSeat(seatId)}
                      className={`
                        w-8 h-8 rounded-t-lg rounded-b-md text-[10px] font-bold transition-all
                        ${isBooked ? 'bg-gray-800 text-gray-600 cursor-not-allowed' : 
                          isSelected ? 'bg-primary text-white scale-110 shadow-lg shadow-primary/40' : 
                          'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'}
                      `}
                    >
                      {seatId}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                {['D', 'E', 'F'].map(c => {
                  const seatId = `${r + 1}${c}`;
                  const isBooked = bookedSeats.includes(seatId);
                  const isSelected = selectedSeats.includes(seatId);
                  return (
                    <button
                      key={seatId}
                      disabled={isBooked || (!isSelected && selectedSeats.length >= passengers.length)}
                      onClick={() => toggleSeat(seatId)}
                      className={`
                        w-8 h-8 rounded-t-lg rounded-b-md text-[10px] font-bold transition-all
                        ${isBooked ? 'bg-gray-800 text-gray-600 cursor-not-allowed' : 
                          isSelected ? 'bg-primary text-white scale-110 shadow-lg shadow-primary/40' : 
                          'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'}
                      `}
                    >
                      {seatId}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // --- Final Booking Action ---
  const handlePayment = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Assign seats to passengers
    const finalPassengers = passengers.map((p, i) => ({
      ...p,
      seatNumber: selectedSeats[i] || 'Auto'
    }));

    const newBooking: Booking = {
      id: `BK${Math.floor(Math.random() * 10000000)}`,
      userId: currentUser?.id || 'guest',
      option: option,
      passengers: finalPassengers,
      totalAmount,
      status: 'upcoming',
      date: new Date().toISOString(),
      travelDate: new Date().toISOString(), // In real app, parse from option.date
      contactEmail: contact.email,
      contactPhone: contact.phone
    };
    
    setIsProcessing(false);
    onComplete(newBooking);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-6xl h-[90vh] bg-dark-bg rounded-2xl border border-white/10 shadow-2xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Left: Main Content */}
        <div className="flex-1 flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
             <h2 className="text-xl font-bold text-white">Complete Your Booking</h2>
             <button onClick={onCancel} className="text-gray-400 hover:text-white">Close</button>
          </div>

          {/* Progress Bar */}
          <div className="px-8 py-6">
            <div className="flex items-center justify-between relative">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-white/10 z-0"></div>
              {[1, 2, 3].map((s) => (
                <div key={s} className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-500 ${step >= s ? 'bg-primary text-white' : 'bg-dark-card border border-white/20 text-gray-500'}`}>
                  {step > s ? <CheckCircle size={18}/> : s}
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2 text-xs text-gray-400 px-1">
              <span>Details</span>
              <span>Seats</span>
              <span>Payment</span>
            </div>
          </div>

          {/* Steps Content */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 scrollbar-hide">
            
            {step === 1 && (
              <div className="space-y-6 animate-fade-in">
                <div className="bg-dark-card border border-white/5 rounded-xl p-6">
                   <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"><User size={18} className="text-primary"/> Contact Information</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="relative">
                       <Mail className="absolute left-3 top-3 text-gray-500" size={18}/>
                       <input 
                          type="email" placeholder="Email Address" 
                          value={contact.email} onChange={e => setContact({...contact, email: e.target.value})}
                          className="w-full bg-black/20 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white focus:border-primary focus:outline-none"
                       />
                     </div>
                     <div className="relative">
                       <Smartphone className="absolute left-3 top-3 text-gray-500" size={18}/>
                       <input 
                          type="tel" placeholder="Phone Number" 
                          value={contact.phone} onChange={e => setContact({...contact, phone: e.target.value})}
                          className="w-full bg-black/20 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white focus:border-primary focus:outline-none"
                       />
                     </div>
                   </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white mb-2">Passenger Details</h3>
                  {passengers.map((p, idx) => (
                    <div key={p.id} className="bg-dark-card border border-white/5 rounded-xl p-6 relative group">
                      <div className="absolute -left-3 top-6 w-6 h-6 bg-primary rounded-full flex items-center justify-center text-xs font-bold text-white shadow-lg">{idx + 1}</div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 ml-2">
                        <input 
                          type="text" placeholder="Full Name" 
                          value={p.fullName} onChange={e => updatePassenger(idx, 'fullName', e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-primary focus:outline-none"
                        />
                        <input 
                          type="text" placeholder="Age" 
                          value={p.age} onChange={e => updatePassenger(idx, 'age', e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-primary focus:outline-none"
                        />
                        <select 
                          value={p.gender} onChange={e => updatePassenger(idx, 'gender', e.target.value as any)}
                          className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-primary focus:outline-none"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="animate-fade-in flex flex-col items-center">
                <h3 className="text-lg font-semibold text-white mb-2">Select Seats</h3>
                <p className="text-gray-400 text-sm mb-6">Select {passengers.length} seats for your journey</p>
                <SeatMap />
                <div className="flex gap-6 mt-6 text-sm">
                  <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-white/10"></div><span className="text-gray-400">Available</span></div>
                  <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-primary"></div><span className="text-gray-400">Selected</span></div>
                  <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-gray-800"></div><span className="text-gray-400">Booked</span></div>
                </div>
                {selectedSeats.length > 0 && (
                  <div className="mt-6 p-4 bg-primary/10 rounded-lg text-primary-light">
                    Selected: <span className="font-bold">{selectedSeats.join(', ')}</span>
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="animate-fade-in space-y-6">
                <div className="flex gap-4 mb-8">
                  <button onClick={() => setPaymentMethod('card')} className={`flex-1 py-3 rounded-lg border flex items-center justify-center gap-2 ${paymentMethod === 'card' ? 'bg-primary text-white border-primary' : 'bg-transparent border-white/10 text-gray-400'}`}>
                    <CreditCard size={18}/> Card
                  </button>
                  <button onClick={() => setPaymentMethod('upi')} className={`flex-1 py-3 rounded-lg border flex items-center justify-center gap-2 ${paymentMethod === 'upi' ? 'bg-primary text-white border-primary' : 'bg-transparent border-white/10 text-gray-400'}`}>
                    <Smartphone size={18}/> UPI
                  </button>
                  <button onClick={() => setPaymentMethod('netbanking')} className={`flex-1 py-3 rounded-lg border flex items-center justify-center gap-2 ${paymentMethod === 'netbanking' ? 'bg-primary text-white border-primary' : 'bg-transparent border-white/10 text-gray-400'}`}>
                    <Building size={18}/> Bank
                  </button>
                </div>

                {paymentMethod === 'card' && (
                   <div className="space-y-4 bg-dark-card p-6 rounded-xl border border-white/5">
                      <div className="relative">
                        <CreditCard className="absolute left-3 top-3 text-gray-500" size={18}/>
                        <input type="text" placeholder="Card Number" className="w-full bg-black/20 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white focus:border-primary focus:outline-none"/>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <input type="text" placeholder="MM/YY" className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-primary focus:outline-none"/>
                        <div className="relative">
                          <Lock className="absolute left-3 top-3 text-gray-500" size={18}/>
                          <input type="password" placeholder="CVV" className="w-full bg-black/20 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white focus:border-primary focus:outline-none"/>
                        </div>
                      </div>
                      <input type="text" placeholder="Cardholder Name" className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-primary focus:outline-none"/>
                   </div>
                )}

                <div className="flex items-center gap-2 text-green-400 text-sm justify-center">
                  <ShieldCheck size={16} />
                  <span>Your payment information is encrypted and secure</span>
                </div>
              </div>
            )}
            
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-white/10 flex justify-between items-center bg-dark-card/50">
             {step > 1 ? (
               <button onClick={() => setStep(step - 1)} className="px-6 py-2 rounded-lg border border-white/10 text-white hover:bg-white/5 flex items-center gap-2">
                 <ChevronLeft size={16}/> Previous
               </button>
             ) : <div></div>}
             
             {step < 3 ? (
               <button 
                onClick={() => setStep(step + 1)} 
                disabled={step === 1 ? !isStep1Valid : selectedSeats.length !== passengers.length}
                className="px-8 py-2 bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold flex items-center gap-2"
               >
                 Continue <ChevronRight size={16}/>
               </button>
             ) : (
               <button 
                 onClick={handlePayment} 
                 disabled={isProcessing}
                 className="px-8 py-2 bg-accent hover:bg-accent-hover text-black rounded-lg font-bold flex items-center gap-2"
               >
                 {isProcessing ? 'Processing...' : `Pay ₹${totalAmount}`}
               </button>
             )}
          </div>
        </div>

        {/* Right: Summary Sidebar */}
        <div className="w-full md:w-80 bg-dark-card border-l border-white/10 p-6 flex flex-col overflow-y-auto">
           <h3 className="text-lg font-bold text-white mb-6">Booking Summary</h3>
           
           <div className="mb-6 pb-6 border-b border-white/10">
              <div className="flex items-center gap-3 mb-2">
                 <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-primary-light">
                   {option.type === 'flight' ? <Plane size={20}/> : option.type === 'train' ? <Train size={20}/> : <Bus size={20}/>}
                 </div>
                 <div>
                   <p className="font-semibold text-white">{option.operator}</p>
                   <p className="text-xs text-gray-400">{option.number}</p>
                 </div>
              </div>
              <div className="flex justify-between items-center mt-4 text-sm">
                <div>
                   <p className="font-bold text-white">{option.departureTime}</p>
                   <p className="text-xs text-gray-500">Departure</p>
                </div>
                <div className="text-xs text-gray-600">--- {option.duration} ---</div>
                <div className="text-right">
                   <p className="font-bold text-white">{option.arrivalTime}</p>
                   <p className="text-xs text-gray-500">Arrival</p>
                </div>
              </div>
           </div>

           <div className="space-y-3 mb-auto">
             <div className="flex justify-between text-sm text-gray-400">
               <span>Base Fare ({passengers.length} x ₹{option.price})</span>
               <span>₹{baseFare}</span>
             </div>
             <div className="flex justify-between text-sm text-gray-400">
               <span>Taxes & Fees</span>
               <span>₹{taxes}</span>
             </div>
             <div className="flex justify-between text-sm text-gray-400">
               <span>Convenience Fee</span>
               <span>₹{convFee}</span>
             </div>
             <div className="flex justify-between text-sm text-gray-400 pt-2 border-t border-white/10">
                <span>Selected Seats</span>
                <span className="text-white">{selectedSeats.length > 0 ? selectedSeats.join(', ') : '-'}</span>
             </div>
           </div>

           <div className="pt-6 border-t border-white/10 mt-6">
             <div className="flex justify-between items-end">
               <span className="text-sm text-gray-400">Total Amount</span>
               <span className="text-2xl font-bold text-primary-light">₹{totalAmount}</span>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};