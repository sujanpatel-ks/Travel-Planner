import { TransportOption, User, Booking, SavedSearch, TransportType } from '../types';

const STORAGE_PREFIX = 'voyagex_';

// --- Mock Data Generators ---

const OPERATORS = {
  flight: ['SkyWings', 'AeroIndia', 'JetStream', 'CloudNine'],
  train: ['Rajdhani Exp', 'Shatabdi Exp', 'Duronto Exp', 'Vande Bharat'],
  bus: ['VoltBus', 'CityLink', 'NightRider', 'StarTravels']
};

const LOCATIONS = ['Delhi', 'Mumbai', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Jaipur', 'Goa'];

const generateMockOptions = (type: TransportType, from: string, to: string, date: string): TransportOption[] => {
  const count = Math.floor(Math.random() * 4) + 3; // 3-6 options
  return Array.from({ length: count }).map((_, i) => {
    const isFlight = type === 'flight';
    const isTrain = type === 'train';
    
    const startHour = 5 + Math.floor(Math.random() * 14);
    const durationHours = isFlight ? 2 + Math.floor(Math.random() * 3) : (isTrain ? 12 + Math.floor(Math.random() * 10) : 8 + Math.floor(Math.random() * 6));
    
    const depTime = `${startHour.toString().padStart(2, '0')}:${Math.random() > 0.5 ? '00' : '30'}`;
    const endHour = (startHour + durationHours) % 24;
    const arrTime = `${endHour.toString().padStart(2, '0')}:${Math.random() > 0.5 ? '15' : '45'}`;

    const basePrice = isFlight ? 3000 : (isTrain ? 800 : 500);
    const priceMultiplier = Math.random() * 2 + 1;

    // Generate specific amenities based on transport type
    let possibleAmenities: string[] = [];
    if (type === 'flight') {
      possibleAmenities = ['Free WiFi', 'In-flight Meal', 'USB Power', 'Entertainment Screen', 'Extra Legroom', 'Priority Boarding'];
    } else if (type === 'train') {
      possibleAmenities = ['Pantry Car', 'Fresh Bedding', 'Charging Point', 'Reading Light', 'Bio Toilet', 'Onboard Catering'];
    } else {
      possibleAmenities = ['AC', 'Water Bottle', 'Clean Blanket', 'Movie System', 'Recliner Seats', 'Reading Light', 'Emergency Exit'];
    }

    // Randomize amenities (2 to 5 items)
    const shuffled = possibleAmenities.sort(() => 0.5 - Math.random());
    const amenities = shuffled.slice(0, Math.floor(Math.random() * 4) + 2);

    return {
      id: `${type}_${Date.now()}_${i}`,
      type,
      operator: OPERATORS[type][Math.floor(Math.random() * OPERATORS[type].length)],
      number: isFlight ? `FL-${100 + i}` : (isTrain ? `TR-${12000 + i}` : undefined),
      departureTime: depTime,
      arrivalTime: arrTime,
      duration: `${durationHours}h ${Math.floor(Math.random() * 60)}m`,
      price: Math.floor(basePrice * priceMultiplier),
      availableSeats: Math.floor(Math.random() * 50) + 5,
      rating: 3 + Math.random() * 2,
      stops: isFlight ? (Math.random() > 0.7 ? 1 : 0) : undefined,
      class: isTrain ? (Math.random() > 0.5 ? '2A' : '3A') : (Math.random() > 0.5 ? 'Sleeper' : 'Semi-Sleeper'),
      amenities: amenities,
    };
  });
};

// --- API Service ---

// Simulate real API keys (placeholders)
const API_KEYS = {
  aviationstack: 'YOUR_KEY',
  railwayapi: 'YOUR_KEY',
  rapidapi: 'YOUR_KEY'
};

export const api = {
  search: async (type: 'all' | TransportType, from: string, to: string, date: string): Promise<TransportOption[]> => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // In a real scenario, we would fetch from APIs here. 
    // Since we don't have real keys, we default to mock data immediately to ensure functionality.
    
    let results: TransportOption[] = [];
    
    if (type === 'all' || type === 'flight') {
      results = [...results, ...generateMockOptions('flight', from, to, date)];
    }
    if (type === 'all' || type === 'train') {
      results = [...results, ...generateMockOptions('train', from, to, date)];
    }
    if (type === 'all' || type === 'bus') {
      results = [...results, ...generateMockOptions('bus', from, to, date)];
    }

    return results;
  },

  // --- User & Storage Services ---

  getUser: (): User | null => {
    const stored = localStorage.getItem(`${STORAGE_PREFIX}user`);
    return stored ? JSON.parse(stored) : null;
  },

  login: (email: string): User => {
    // Mock login
    const user: User = {
      id: 'u1',
      name: 'Alex Johnson',
      email: email,
      phone: '+91 9876543210',
      avatar: 'https://picsum.photos/200',
      memberSince: 'Jan 2023'
    };
    localStorage.setItem(`${STORAGE_PREFIX}user`, JSON.stringify(user));
    return user;
  },

  updateUser: (user: User) => {
    localStorage.setItem(`${STORAGE_PREFIX}user`, JSON.stringify(user));
  },

  getBookings: (userId: string): Booking[] => {
    const stored = localStorage.getItem(`${STORAGE_PREFIX}bookings_${userId}`);
    return stored ? JSON.parse(stored) : [];
  },

  createBooking: (userId: string, booking: Booking) => {
    const bookings = api.getBookings(userId);
    bookings.unshift(booking); // Add to top
    localStorage.setItem(`${STORAGE_PREFIX}bookings_${userId}`, JSON.stringify(bookings));
  },

  getSavedSearches: (userId: string): SavedSearch[] => {
    const stored = localStorage.getItem(`${STORAGE_PREFIX}searches_${userId}`);
    return stored ? JSON.parse(stored) : [];
  },

  saveSearch: (userId: string, search: SavedSearch) => {
    const searches = api.getSavedSearches(userId);
    // Avoid duplicates based on basic params
    const exists = searches.find(s => s.from === search.from && s.to === search.to && s.type === search.type);
    if (!exists) {
        searches.push(search);
        localStorage.setItem(`${STORAGE_PREFIX}searches_${userId}`, JSON.stringify(searches));
    }
  },

  removeSavedSearch: (userId: string, searchId: string) => {
      const searches = api.getSavedSearches(userId).filter(s => s.id !== searchId);
      localStorage.setItem(`${STORAGE_PREFIX}searches_${userId}`, JSON.stringify(searches));
  }
};