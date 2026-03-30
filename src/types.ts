import { Timestamp } from 'firebase/firestore';

export interface Product {
  barcode: string;
  name: string;
  description?: string;
  category?: string;
  photoUrl?: string;
  createdBy: string;
  createdAt: Timestamp;
}

export interface Store {
  id: string;
  name: string;
  location: string;
  type: string;
  createdBy: string;
  createdAt: Timestamp;
}

export interface PriceReport {
  id: string;
  productId: string;
  storeId: string;
  price: number;
  isOffer: boolean;
  offerEndDate?: Timestamp;
  reportedBy: string;
  timestamp: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  reputation: number;
  joinedAt: Timestamp;
}
