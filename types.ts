export type TransportType = 'flight' | 'train' | 'bus';

export interface SearchParams {
  type: TransportType | 'all';
  from: string;
  to: string;
  date: string;
  passengers: number;
}

export interface TransportOption {
  id: string;
  type: TransportType;
  operator: string;
  number?: string; // Flight number or Train number
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  availableSeats: number;
  rating?: number; // 0-5
  stops?: number; // 0 for non-stop
  class?: string; // e.g. "Economy", "Sleeper"
  amenities?: string[];
}

export interface Passenger {
  id: string;
  fullName: string;
  age: string;
  gender: 'male' | 'female' | 'other';
  seatNumber?: string;
}

export interface Booking {
  id: string;
  userId: string;
  option: TransportOption;
  passengers: Passenger[];
  totalAmount: number;
  status: 'upcoming' | 'completed' | 'cancelled';
  date: string; // Booking creation date
  travelDate: string;
  contactEmail: string;
  contactPhone: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  memberSince: string;
}

export interface SavedSearch extends SearchParams {
  id: string;
  lastChecked: string;
  alertPrice?: number;
}

export interface DocumentStructuredField {
  label: string;
  value: string;
}

export interface DocumentTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface DocumentAnalysisResult {
  title: string;
  documentType: string;
  summary: string;
  keyPoints: string[];
  structuredFields: DocumentStructuredField[];
  tables: DocumentTable[];
  actionItems: string[];
  suggestedQuestions: string[];
}

export interface AnalyzedDocumentResponse {
  fileName: string;
  fileSize: number;
  mimeType: string;
  fileType: string;
  usedFilesApi?: boolean;
  analysis: DocumentAnalysisResult;
}

export interface DocumentChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

