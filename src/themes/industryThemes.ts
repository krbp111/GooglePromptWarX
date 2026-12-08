import { BusinessCategory } from '../types';

export interface IndustryThemeConfig {
  id: BusinessCategory;
  label: string;
  tagline: string;
  primaryRoleLabel: string;
  shellBg: string;
  cardBg: string;
  headerGradient: string;
  accentBg: string;
  accentText: string;
  badgeClass: string;
  borderClass: string;
  textPrimary: string;
  textMuted: string;
  isLight: boolean;
  specializedWidgets: string[];
  posterColors: { bg: string; accent: string; text: string };
}

export const INDUSTRY_THEMES: Record<BusinessCategory, IndustryThemeConfig> = {
  barber_shop: {
    id: 'barber_shop',
    label: 'Barber Shop & Grooming',
    tagline: 'Black, Gold & Charcoal Executive Grooming Interface',
    primaryRoleLabel: 'Services, Barber Profiles & Slot Bookings',
    shellBg: 'bg-neutral-950',
    cardBg: 'bg-neutral-900/90',
    headerGradient: 'from-neutral-900 via-zinc-900 to-amber-950/60',
    accentBg: 'bg-amber-500 hover:bg-amber-400 text-neutral-950',
    accentText: 'text-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    borderClass: 'border-amber-500/25',
    textPrimary: 'text-neutral-100',
    textMuted: 'text-neutral-400',
    isLight: false,
    specializedWidgets: ['Barber Chair Schedules', 'Hot-Towel & Grooming Packages', 'Walk-in vs Booked Queue'],
    posterColors: { bg: '#111111', accent: '#D4AF37', text: '#F8FAFC' },
  },
  restaurant: {
    id: 'restaurant',
    label: 'Restaurant & Café',
    tagline: 'Warm Orange, Cream & Roast Brown Hospitality Interface',
    primaryRoleLabel: 'Digital Menu, Combo Offers & Table Bookings',
    shellBg: 'bg-amber-50',
    cardBg: 'bg-white',
    headerGradient: 'from-orange-950 via-orange-800 to-amber-700',
    accentBg: 'bg-orange-600 hover:bg-orange-500 text-white',
    accentText: 'text-orange-700',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    borderClass: 'border-orange-200',
    textPrimary: 'text-amber-950',
    textMuted: 'text-amber-800/75',
    isLight: true,
    specializedWidgets: ['Chef Specials & Combos', 'Table Reservation Slots', 'Dietary & Spice Tags'],
    posterColors: { bg: '#431407', accent: '#EA580C', text: '#FFFBEB' },
  },
  clothing_store: {
    id: 'clothing_store',
    label: 'Clothing & Fashion Atelier',
    tagline: 'Editorial White, Sand Beige & Crisp Black Interface',
    primaryRoleLabel: 'Fashion Catalogue, Sizes, Colours & Seasonal Edits',
    shellBg: 'bg-[#F7F3EC]',
    cardBg: 'bg-white',
    headerGradient: 'from-zinc-950 via-stone-800 to-stone-700',
    accentBg: 'bg-zinc-900 hover:bg-zinc-800 text-white',
    accentText: 'text-stone-900',
    badgeClass: 'bg-stone-200 text-stone-900 border-stone-300',
    borderClass: 'border-stone-300',
    textPrimary: 'text-zinc-900',
    textMuted: 'text-stone-600',
    isLight: true,
    specializedWidgets: ['Size & Colour Matrix', 'Seasonal Lookbook Drops', '1-on-1 Stylist Bookings'],
    posterColors: { bg: '#FAF7F2', accent: '#18181B', text: '#18181B' },
  },
  automobile: {
    id: 'automobile',
    label: 'Automobile & EV Service',
    tagline: 'Precision Navy, Brushed Silver & Electric Blue Interface',
    primaryRoleLabel: 'Service Bays, Genuine Spare Parts & Diagnostics',
    shellBg: 'bg-slate-950',
    cardBg: 'bg-slate-900/95',
    headerGradient: 'from-slate-950 via-blue-950 to-slate-900',
    accentBg: 'bg-blue-600 hover:bg-blue-500 text-white',
    accentText: 'text-sky-400',
    badgeClass: 'bg-blue-500/15 text-sky-300 border-blue-400/35',
    borderClass: 'border-slate-700',
    textPrimary: 'text-slate-100',
    textMuted: 'text-slate-400',
    isLight: false,
    specializedWidgets: ['Service Bay Tracker', 'OEM Spare Parts Inventory', 'Periodic Maintenance Bookings'],
    posterColors: { bg: '#0F172A', accent: '#2563EB', text: '#F1F5F9' },
  },
  grocery: {
    id: 'grocery',
    label: 'Grocery & Fresh Mart',
    tagline: 'Crisp Emerald Green & Pure White Daily Essentials Interface',
    primaryRoleLabel: 'Daily Fresh Stock, Weight Units & Neighborhood Deals',
    shellBg: 'bg-emerald-50/70',
    cardBg: 'bg-white',
    headerGradient: 'from-emerald-900 via-green-800 to-emerald-700',
    accentBg: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    accentText: 'text-emerald-700',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    borderClass: 'border-emerald-200',
    textPrimary: 'text-emerald-950',
    textMuted: 'text-emerald-800/75',
    isLight: true,
    specializedWidgets: ['Daily Fresh Harvest Batches', 'Low-Stock Pantry Alerts', 'Family Bundle Offers'],
    posterColors: { bg: '#052E16', accent: '#22C55E', text: '#F0FDF4' },
  },
  electronics: {
    id: 'electronics',
    label: 'Electronics & Tech Hub',
    tagline: 'Deep Cyber Navy & Electric Cyan Hardware Interface',
    primaryRoleLabel: 'Tech Specs, Brands, Warranty & SKU Inventory',
    shellBg: 'bg-[#060913]',
    cardBg: 'bg-[#0D1426]',
    headerGradient: 'from-[#060913] via-sky-950 to-indigo-950',
    accentBg: 'bg-sky-500 hover:bg-sky-400 text-slate-950',
    accentText: 'text-sky-400',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
    borderClass: 'border-sky-900/60',
    textPrimary: 'text-slate-100',
    textMuted: 'text-slate-400',
    isLight: false,
    specializedWidgets: ['Warranty & Serial Coverage', 'Brand & Spec Comparison', 'Repair Lab Appointments'],
    posterColors: { bg: '#090D16', accent: '#38BDF8', text: '#E2E8F0' },
  },
};
