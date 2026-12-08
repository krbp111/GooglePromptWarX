import React, { useEffect, useState } from 'react';
import {
  Search,
  MapPin,
  Heart,
  Star,
  Navigation,
  ShoppingCart,
  Calendar,
  ExternalLink,
  Clock,
  Receipt,
  RotateCcw,
  Send,
} from 'lucide-react';
import { Business, BusinessCategory, LanguageCode, Mall, Offer, Order, Product, Review, User } from '../types';
import { apiRequest } from '../api/client';
import { INDUSTRY_THEMES } from '../themes/industryThemes';
import { formatCurrency, translate } from '../i18n/translations';
import { LocalMap } from './LocalMap';

interface CustomerPortalProps {
  user: User | null;
  language: LanguageCode;
  onOpenAuth: () => void;
  onAddToCart: (product: Product, business: Business) => void;
  onNavigateRoutex: (mallId: number, shopId?: number) => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  user,
  language,
  onOpenAuth,
  onAddToCart,
  onNavigateRoutex,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locNotice, setLocNotice] = useState('Using Bengaluru Central demo coordinates until location permission is granted.');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [malls, setMalls] = useState<Mall[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<number[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedBiz, setSelectedBiz] = useState<Business | null>(null);
  const [bizDetail, setBizDetail] = useState<{ products: Product[]; offers: Offer[]; reviews: Review[] } | null>(null);
  const [activeTab, setActiveTab] = useState<'discover' | 'products' | 'orders'>('discover');

  // Booking & review & enquiry states
  const [bookingService, setBookingService] = useState('');
  const [bookingDate, setBookingDate] = useState('2026-12-10');
  const [bookingSlot, setBookingSlot] = useState('11:00 AM');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [enquiryMsg, setEnquiryMsg] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  async function loadDiscovery() {
    const lat = userLocation?.lat ?? 12.9756;
    const lng = userLocation?.lng ?? 77.6066;
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
    if (category !== 'all') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());

    const [bizRes, mallRes, prodRes] = await Promise.all([
      apiRequest<{ businesses: Business[] }>(`/api/businesses?${params.toString()}`),
      apiRequest<{ malls: Mall[] }>('/api/malls'),
      apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`),
    ]);
    setBusinesses(bizRes.businesses);
    setMalls(mallRes.malls);
    setProducts(prodRes.products);
  }

  async function loadUserPersonalData() {
    if (!user) return;
    try {
      const [favRes, ordRes] = await Promise.all([
        apiRequest<{ favourites: Business[] }>('/api/favourites'),
        apiRequest<{ orders: Order[] }>('/api/orders'),
      ]);
      setFavouriteIds(favRes.favourites.map((f) => f.id));
      setOrders(ordRes.orders);
    } catch {
      // Ignore if role restricts
    }
  }

  useEffect(() => {
    loadDiscovery().catch(() => {});
  }, [category, userLocation?.lat, userLocation?.lng]);

  useEffect(() => {
    loadUserPersonalData();
  }, [user?.id]);

  async function openBusinessDetail(biz: Business) {
    setSelectedBiz(biz);
    const data = await apiRequest<{ business: Business; products: Product[]; offers: Offer[]; reviews: Review[] }>(
      `/api/businesses/${biz.id}`
    );
    setBizDetail({ products: data.products, offers: data.offers, reviews: data.reviews });
    const firstSvc = data.products.find((p) => p.type === 'service');
    setBookingService(firstSvc ? firstSvc.name : 'General Consultation');
  }

  function requestLocationPermission() {
    if (!navigator.geolocation) {
      setLocNotice('Browser geolocation unavailable. Showing city center results.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocNotice('Live browser location approved and active for distance calculation.');
      },
      () => {
        setLocNotice('Location permission declined. Showing default Bengaluru city coordinates.');
      }
    );
  }

  async function toggleFavourite(bizId: number) {
    if (!user) return onOpenAuth();
    const res = await apiRequest<{ favourited: boolean }>(`/api/favourites/${bizId}`, { method: 'POST' });
    setFavouriteIds((prev) => (res.favourited ? [...prev, bizId] : prev.filter((id) => id !== bizId)));
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!selectedBiz) return;
    await apiRequest('/api/appointments', {
      method: 'POST',
      body: JSON.stringify({
        business_id: selectedBiz.id,
        service_name: bookingService,
        appointment_date: bookingDate,
        time_slot: bookingSlot,
      }),
    });
    setFeedbackBanner(`Appointment requested at ${selectedBiz.name} for ${bookingDate} (${bookingSlot}).`);
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!selectedBiz || !reviewComment.trim()) return;
    await apiRequest('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({ business_id: selectedBiz.id, rating: reviewRating, comment: reviewComment }),
    });
    setReviewComment('');
    await openBusinessDetail(selectedBiz);
    setFeedbackBanner('Thank you! Your review is published.');
  }

  async function submitEnquiry(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBiz || !enquiryMsg.trim()) return;
    await apiRequest('/api/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        business_id: selectedBiz.id,
        customer_name: user?.name || 'Guest Shopper',
        message: enquiryMsg,
      }),
    });
    setEnquiryMsg('');
    setFeedbackBanner(`Enquiry sent to ${selectedBiz.name}'s staff portal!`);
  }

  async function handleRefundRequest(orderId: number) {
    await apiRequest(`/api/orders/${orderId}/refund`, { method: 'POST' });
    await loadUserPersonalData();
    setFeedbackBanner('Refund request submitted for review.');
  }

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-r from-slate-900 via-emerald-950/30 to-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              APP 2 • Hyperlocal Discovery, Malls & Verified Checkout
            </span>
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white mt-1">
              Discover Nearby Shops, Malls & Offers
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={requestLocationPermission}
              className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" /> Use My Location
            </button>
            {(['discover', 'products', 'orders'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                  activeTab === tab ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {tab === 'orders' ? `My Orders (${orders.length})` : tab}
              </button>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-slate-400">{locNotice}</p>

        {/* Search + Category Filter */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadDiscovery()}
              placeholder={translate(language, 'searchPlaceholder')}
              className="flex-1 bg-transparent text-sm text-white focus:outline-none"
            />
            <button onClick={() => loadDiscovery()} className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer">
              Search
            </button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setCategory('all')}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                category === 'all' ? 'bg-white text-slate-950' : 'bg-slate-950 text-slate-300 border border-slate-800'
              }`}
            >
              All Categories
            </button>
            {Object.values(INDUSTRY_THEMES).map((t) => (
              <button
                key={t.id}
                onClick={() => setCategory(t.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  category === t.id ? 'bg-sky-500 text-slate-950' : 'bg-slate-950 text-slate-300 border border-slate-800'
                }`}
              >
                {t.label.split('&')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedbackBanner && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex justify-between">
          <span>{feedbackBanner}</span>
          <button onClick={() => setFeedbackBanner('')} className="underline cursor-pointer">Close</button>
        </div>
      )}

      {activeTab === 'discover' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Map + Malls */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-white">Interactive OpenStreetMap Discovery</h2>
              <span className="text-[11px] text-slate-400">Green: Shops • Amber: Malls</span>
            </div>
            <LocalMap
              businesses={businesses}
              malls={malls}
              userLocation={userLocation}
              onSelectBusiness={openBusinessDetail}
            />

            {/* Mall Discovery Cards */}
            <div className="space-y-2.5">
              <h3 className="font-display font-bold text-sm text-white">Shopping Malls Near You</h3>
              {malls.map((m) => (
                <div key={m.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-white">{m.name}</div>
                    <div className="text-xs text-slate-400">{m.location} • {m.shops.length} shops</div>
                  </div>
                  <button
                    onClick={() => onNavigateRoutex(m.id)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Navigation className="w-3.5 h-3.5" /> RouteX Map
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Nearby Shops Grid */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {businesses.map((b) => {
                const isFav = favouriteIds.includes(b.id);
                const t = INDUSTRY_THEMES[b.category];
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/90 hover:border-slate-600 transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className={`h-14 bg-gradient-to-r ${t.headerGradient} px-4 flex items-center justify-between`}>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/40 text-white">
                          {t.label}
                        </span>
                        <button
                          onClick={() => toggleFavourite(b.id)}
                          className="p-1.5 rounded-full bg-black/30 hover:bg-black/50 cursor-pointer"
                          title="Favourite Shop"
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-white'}`} />
                        </button>
                      </div>
                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display font-bold text-base text-white">{b.name}</h3>
                          <span className="flex items-center gap-1 text-xs font-bold text-amber-400 shrink-0">
                            <Star className="w-3.5 h-3.5 fill-amber-400" /> {b.avg_rating || 'New'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2">{b.description}</p>
                        <div className="text-[11px] text-slate-300 space-y-1 pt-1">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate">
                              {b.mall_name ? `${b.mall_name} • Shop ${b.shop_number}` : b.address}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-slate-400">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {b.opening_hours}</span>
                            {b.distance_km !== null && b.distance_km !== undefined && (
                              <span className="text-sky-400 font-semibold">~{b.distance_km} km</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 pt-0 flex flex-wrap gap-2">
                      <button
                        onClick={() => openBusinessDetail(b)}
                        className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        View Shop & Buy
                      </button>
                      {b.mall_id && (
                        <button
                          onClick={() => onNavigateRoutex(b.mall_id!, b.id)}
                          className="px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          title="Powered by RouteX"
                        >
                          <Navigation className="w-3.5 h-3.5" /> RouteX
                        </button>
                      )}
                      <a
                        href={`https://www.openstreetmap.org/directions?to=${b.lat}%2C${b.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                        title="Outdoor Directions (OpenStreetMap)"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => {
            const biz = businesses.find((b) => b.id === p.business_id);
            const finalPrice = p.price * (1 - (p.discount_percent || 0) / 100);
            return (
              <div key={p.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-sky-400 font-semibold">
                    <span>{p.business_name}</span>
                    <span className="uppercase">{p.type}</span>
                  </div>
                  <h3 className="font-display font-bold text-white text-sm mt-1">{p.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">{p.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <div>
                    <span className="text-base font-extrabold text-emerald-400">{formatCurrency(finalPrice, language)}</span>
                    {p.discount_percent > 0 && (
                      <span className="ml-2 text-xs text-slate-500 line-through">{formatCurrency(p.price, language)}</span>
                    )}
                  </div>
                  {biz && (
                    <button
                      onClick={() => onAddToCart(p, biz)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" /> {translate(language, 'addToCart')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-3">
          {!user ? (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
              <p className="text-sm text-slate-300">Sign in as Customer to view your order history, PhonePe Demo receipts, and refund statuses.</p>
              <button onClick={onOpenAuth} className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs cursor-pointer">
                Sign In
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
              No orders placed yet.
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-emerald-400" />
                    <span className="font-mono font-bold text-white text-sm">{o.order_number}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-sky-300">{o.business_name}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')} • {o.delivery_info}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Txn Ref: <span className="font-mono text-slate-300">{o.transaction_ref || 'Pending'}</span> • {o.payment?.mode_label || 'DEMO MODE'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-base font-extrabold text-white">{formatCurrency(o.total_amount, language)}</div>
                    <div className={`text-xs font-bold ${o.payment_status === 'PAID' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {o.payment_status} • {o.order_status}
                    </div>
                  </div>
                  {o.payment_status === 'PAID' && (
                    <button
                      onClick={() => handleRefundRequest(o.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Request Refund
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Selected Shop Detail Modal */}
      {selectedBiz && bizDetail && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  {INDUSTRY_THEMES[selectedBiz.category].label}
                </span>
                <h2 className="font-display text-2xl font-extrabold text-white">{selectedBiz.name}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedBiz.address} • {selectedBiz.opening_hours} • {selectedBiz.phone}
                </p>
              </div>
              <button
                onClick={() => setSelectedBiz(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>

            {bizDetail.offers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {bizDetail.offers.map((o) => (
                  <div key={o.id} className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">
                    Use code <strong className="font-mono">{o.code}</strong> for {o.discount_percent}% OFF ({o.title})
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Products & Services */}
              <div className="space-y-3">
                <h3 className="font-display font-bold text-sm text-white">Products & Services</h3>
                {bizDetail.products.map((p) => {
                  const finalPrice = p.price * (1 - (p.discount_percent || 0) / 100);
                  return (
                    <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white">{p.name}</div>
                        <div className="text-[11px] text-slate-400">{p.description}</div>
                        <div className="text-xs font-bold text-emerald-400 mt-1">
                          {formatCurrency(finalPrice, language)} <span className="text-slate-500 font-normal">({p.unit_or_duration})</span>
                        </div>
                      </div>
                      <button
                        onClick={() => onAddToCart(p, selectedBiz)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                      >
                        + Cart
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Book Appointment + Enquiry + Review */}
              <div className="space-y-4">
                <form onSubmit={submitBooking} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <h4 className="font-bold text-xs text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-400" /> Book Appointment / Table / Service
                  </h4>
                  <input
                    value={bookingService}
                    onChange={(e) => setBookingService(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                    <input
                      value={bookingSlot}
                      onChange={(e) => setBookingSlot(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <button type="submit" className="w-full py-2 rounded-lg bg-sky-500 text-slate-950 font-bold text-xs cursor-pointer">
                    {translate(language, 'bookSlot')}
                  </button>
                </form>

                <form onSubmit={submitEnquiry} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-xs text-white">Send Enquiry to Store Staff</h4>
                  <div className="flex gap-2">
                    <input
                      placeholder="Ask about availability, custom orders..."
                      value={enquiryMsg}
                      onChange={(e) => setEnquiryMsg(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                      <Send className="w-3 h-3" /> Send
                    </button>
                  </div>
                </form>

                <form onSubmit={submitReview} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-xs text-white">Rate & Review</h4>
                  <div className="flex items-center gap-2">
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-amber-400"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} ★</option>
                      ))}
                    </select>
                    <input
                      placeholder="Share your experience..."
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer">
                      Post
                    </button>
                  </div>
                  <div className="space-y-1.5 pt-2 max-h-32 overflow-y-auto">
                    {bizDetail.reviews.map((r) => (
                      <div key={r.id} className="text-[11px] text-slate-300 border-t border-slate-800 pt-1">
                        <strong className="text-white">{r.customer_name}</strong> ({r.rating}★): {r.comment}
                      </div>
                    ))}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
