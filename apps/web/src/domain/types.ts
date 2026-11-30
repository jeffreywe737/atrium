/** Core domain types. They mirror the PostgreSQL schema in packages/db (snake_case there, camelCase here). */

export type Deal = 'buy' | 'rent';
export type PropertyType = 'Apartment' | 'House' | 'Villa' | 'Penthouse' | 'Land' | 'Commercial';
export type ListingStatus = 'draft' | 'available' | 'under-offer' | 'sold' | 'rented';

export interface Place { region: string; district: string; city: string; hood: string; lat: number; lng: number }

export interface GalleryPhoto { u: string; label: string }

export interface Listing {
  id: string;
  title: string;
  deal: Deal;
  type: PropertyType;
  price: number;
  currency: 'USD' | 'LBP';
  status: ListingStatus;
  region: string; district: string; city: string; hood: string;
  lat: number; lng: number;
  beds: number; baths: number; size: number; plot?: number; floor?: number; year?: number; parking?: number;
  furnished?: 'furnished' | 'semi' | 'unfurnished';
  tour?: boolean;
  layout?: 'apartment' | 'villa';
  gallery?: GalleryPhoto[];
  photos?: string[];
  agent?: string; advertiser?: string;
  mine?: boolean;
  added: number;
  confirmed?: number | null;
  /** Remaining fields from the seed (Lebanon facts, verification, history) are open-ended for now. */
  [key: string]: any;
}

export type Advertiser = {
  id: string; kind: 'agent' | 'owner'; name: string; agency?: string;
  phone?: string; email?: string; whatsapp?: string; langs?: string[];
  [key: string]: any;
};
