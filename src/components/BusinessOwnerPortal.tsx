import React, { useEffect, useState } from 'react';
import {
  Plus,
  Package,
  Calendar,
  Tag,
  MessageSquare,
  CheckCircle2,
  Trash2,
  Sparkles,
  Store,
  CreditCard,
} from 'lucide-react';
import { Business, BusinessCategory, LanguageCode, Offer, Product, Review, User } from '../types';
import { apiRequest } from '../api/client';
import { INDUSTRY_THEMES } from '../themes/industryThemes';
import { formatCurrency } from '../i18n/translations';

interface BusinessOwnerPortalProps {
  user: User | null;
  language: LanguageCode;
  onOpenAuth: () => void;
  onOpenMarketing: () => void;
  onOpenAnalytics: () => void;
}

export const BusinessOwnerPortal: React.FC<BusinessOwnerPortalProps> = ({
  user,
  language,
  onOpenAuth,
  onOpenMarketing,
  onOpenAnalytics,
}) => {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBizId, setSelectedBizId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  // New Business Form
  const [showNewBiz, setShowNewBiz] = useState(false);
  const [bizForm, setBizForm] = useState({
    name: '',
    category: 'barber_shop' as BusinessCategory,
    description: '',
    address: '',
    city: 'Bengaluru',
    phone: '+91 98450 00000',
    opening_hours: '09:30 AM - 09:30 PM',
  });

  // New Product Form
  const [prodForm, setProdForm] = useState({
    name: '',
    type: 'product' as 'product' | 'service',
    price: '499',
    discount_percent: '10',
    stock: '25',
    unit_or_duration: '1 unit',
    description: '',
  });

  // New Offer Form
  const [offerForm, setOfferForm] = useState({
    code: '',
    title: '',
    discount_percent: '15',
    min_order: '299',
  });

  const selectedBiz = businesses.find((b) => b.id === selectedBizId) || businesses[0] || null;
  const theme = INDUSTRY_THEMES[selectedBiz?.category || 'barber_shop'];

  async function loadBusinesses() {
    const data = await apiRequest<{ businesses: Business[] }>('/api/businesses');
    setBusinesses(data.businesses);
    if (data.businesses.length > 0 && !selectedBizId) {
      setSelectedBizId(data.businesses[0].id);
    }
  }

  async function loadBizDetails(bizId: number) {
    const detail = await apiRequest<{ business: Business; products: Product[]; offers: Offer[]; reviews: Review[] }>(
      `/api/businesses/${bizId}`
    );
    setProducts(detail.products);
    setOffers(detail.offers);
    setReviews(detail.reviews);

    if (user && ['business_owner', 'platform_admin', 'mall_admin', 'staff'].includes(user.role)) {
      const [appts, ords] = await Promise.all([
        apiRequest<{ appointments: any[] }>(`/api/appointments?businessId=${bizId}`),
        apiRequest<{ orders: any[] }>(`/api/orders?businessId=${bizId}`),
      ]);
      setAppointments(appts.appointments);
      setOrders(ords.orders);
    }
  }

  useEffect(() => {
    loadBusinesses().catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedBiz) {
      loadBizDetails(selectedBiz.id).catch(() => {});
    }
  }, [selectedBiz?.id, user?.id]);

  async function handleCreateBusiness(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    try {
      const res = await apiRequest<{ business: Business }>('/api/businesses', {
        method: 'POST',
        body: JSON.stringify(bizForm),
      });
      setBusinesses((prev) => [res.business, ...prev]);
      setSelectedBizId(res.business.id);
      setShowNewBiz(false);
      setStatusMsg(`Created "${res.business.name}" with ${INDUSTRY_THEMES[res.business.category].label} theme!`);
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!selectedBiz) return;
    try {
      await apiRequest('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          business_id: selectedBiz.id,
          ...prodForm,
          price: Number(prodForm.price),
          discount_percent: Number(prodForm.discount_percent),
          stock: Number(prodForm.stock),
        }),
      });
      setProdForm({ name: '', type: 'product', price: '499', discount_percent: '10', stock: '25', unit_or_duration: '1 unit', description: '' });
      await loadBizDetails(selectedBiz.id);
      setStatusMsg('Product/service added to live catalogue.');
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  async function handleStockAdjust(prod: Product, delta: number) {
    if (!user) return onOpenAuth();
    await apiRequest(`/api/products/${prod.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock: Math.max(0, prod.stock + delta) }),
    });
    if (selectedBiz) await loadBizDetails(selectedBiz.id);
  }

  async function handleDeleteProduct(id: number) {
    if (!user) return onOpenAuth();
    await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
    if (selectedBiz) await loadBizDetails(selectedBiz.id);
  }

  async function handleAddOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!selectedBiz) return;
    try {
      await apiRequest('/api/offers', {
        method: 'POST',
        body: JSON.stringify({
          business_id: selectedBiz.id,
          code: offerForm.code,
          title: offerForm.title,
          discount_percent: Number(offerForm.discount_percent),
          min_order: Number(offerForm.min_order),
        }),
      });
      setOfferForm({ code: '', title: '', discount_percent: '15', min_order: '299' });
      await loadBizDetails(selectedBiz.id);
      setStatusMsg('Promo code published to Customer Checkout!');
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  async function handleAppointmentStatus(id: number, status: string) {
    await apiRequest(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (selectedBiz) await loadBizDetails(selectedBiz.id);
  }

  async function handlePlanUpgrade(plan: 'free' | 'growth' | 'enterprise') {
    if (!user || !selectedBiz) return onOpenAuth();
    await apiRequest(`/api/businesses/${selectedBiz.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ subscription_plan: plan }),
    });
    await loadBusinesses();
    setStatusMsg(`Subscription updated to ${plan.toUpperCase()} plan.`);
  }

  return (
    <div className={`rounded-3xl p-5 md:p-7 border ${theme.borderClass} ${theme.shellBg} transition-colors duration-300 space-y-6`}>
      {/* Top Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${theme.badgeClass}`}>
            APP 1 • Dynamic Industry Interface • {theme.label}
          </span>
          <h1 className={`font-display text-2xl md:text-3xl font-extrabold mt-2 ${theme.textPrimary}`}>
            {selectedBiz ? selectedBiz.name : 'Business Owner Portal'}
          </h1>
          <p className={`text-xs mt-1 ${theme.textMuted}`}>{theme.tagline} — {theme.primaryRoleLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select Business Storefront"
            value={selectedBiz?.id || ''}
            onChange={(e) => setSelectedBizId(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-slate-900 text-white border border-slate-700 text-xs font-semibold cursor-pointer"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({INDUSTRY_THEMES[b.category].label})
              </option>
            ))}
          </select>

          <button
            onClick={() => (user ? setShowNewBiz((s) => !s) : onOpenAuth())}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${theme.accentBg}`}
          >
            <Plus className="w-4 h-4" /> Register Business
          </button>

          <button
            onClick={onOpenMarketing}
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" /> AI Marketing Studio
          </button>

          <button
            onClick={onOpenAnalytics}
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white border border-slate-700 text-xs font-semibold cursor-pointer"
          >
            BI Insights
          </button>
        </div>
      </div>

      {!user && (
        <div className="p-4 rounded-2xl bg-sky-500/15 border border-sky-400/40 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-sky-200">
            Viewing live storefront preview. Sign in as <strong>Business Owner (owner@veyorak.demo)</strong> to edit inventory, manage appointments, or create promos.
          </p>
          <button onClick={onOpenAuth} className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-xs cursor-pointer">
            Sign In Now
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-500 font-semibold flex items-center justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg('')} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Register New Business Drawer */}
      {showNewBiz && (
        <form onSubmit={handleCreateBusiness} className={`p-5 rounded-2xl border ${theme.borderClass} ${theme.cardBg} space-y-3`}>
          <h3 className={`font-display font-bold text-sm ${theme.textPrimary}`}>Register a New Business (Auto-Applies Category Theme)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              placeholder="Business Name"
              value={bizForm.name}
              onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 text-white border border-slate-700 text-xs"
            />
            <select
              value={bizForm.category}
              onChange={(e) => setBizForm({ ...bizForm, category: e.target.value as BusinessCategory })}
              className="px-3 py-2 rounded-xl bg-slate-950 text-white border border-slate-700 text-xs"
            >
              {Object.values(INDUSTRY_THEMES).map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
            <input
              required
              placeholder="City"
              value={bizForm.city}
              onChange={(e) => setBizForm({ ...bizForm, city: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 text-white border border-slate-700 text-xs"
            />
            <input
              required
              placeholder="Full Shop Address"
              value={bizForm.address}
              onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
              className="md:col-span-2 px-3 py-2 rounded-xl bg-slate-950 text-white border border-slate-700 text-xs"
            />
            <input
              placeholder="Opening Hours"
              value={bizForm.opening_hours}
              onChange={(e) => setBizForm({ ...bizForm, opening_hours: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 text-white border border-slate-700 text-xs"
            />
          </div>
          <textarea
            placeholder="Describe your business, specialty products & services..."
            value={bizForm.description}
            onChange={(e) => setBizForm({ ...bizForm, description: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 text-white border border-slate-700 text-xs"
            rows={2}
          />
          <button type="submit" className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${theme.accentBg}`}>
            Launch Business Storefront
          </button>
        </form>
      )}

      {/* Industry Hero Banner + KPIs */}
      {selectedBiz && (
        <div className={`rounded-2xl bg-gradient-to-r ${theme.headerGradient} p-6 text-white shadow-lg`}>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-center">
            <div className="col-span-2">
              <div className="flex items-center gap-2 text-xs text-white/80">
                <Store className="w-4 h-4" />
                <span>{selectedBiz.mall_name ? `${selectedBiz.mall_name} • Shop ${selectedBiz.shop_number}` : selectedBiz.address}</span>
              </div>
              <p className="text-xs text-white/80 mt-2">{selectedBiz.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {theme.specializedWidgets.map((w) => (
                  <span key={w} className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 border border-white/20">
                    {w}
                  </span>
                ))}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-black/25 border border-white/10">
              <div className="text-[11px] text-white/70">Store Views</div>
              <div className="text-xl font-extrabold">{selectedBiz.views_count}</div>
            </div>
            <div className="p-3 rounded-xl bg-black/25 border border-white/10">
              <div className="text-[11px] text-white/70">Active SKUs</div>
              <div className="text-xl font-extrabold">{products.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-black/25 border border-white/10">
              <div className="text-[11px] text-white/70">Rating / Plan</div>
              <div className="text-xl font-extrabold">
                {selectedBiz.avg_rating || '5.0'} ★ <span className="text-xs uppercase font-normal">({selectedBiz.subscription_plan})</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Products/Inventory + Offers + Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Products & Inventory */}
        <div className={`lg:col-span-7 rounded-2xl border ${theme.borderClass} ${theme.cardBg} p-5 space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className={`font-display font-bold text-base flex items-center gap-2 ${theme.textPrimary}`}>
              <Package className="w-4 h-4" /> Products, Services & Inventory
            </h2>
          </div>

          <form onSubmit={handleAddProduct} className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-xl bg-slate-950/10 border border-slate-500/20">
            <input
              required
              placeholder="Item / Service Name"
              value={prodForm.name}
              onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
              className="col-span-2 sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white border border-slate-700 text-xs"
            />
            <select
              value={prodForm.type}
              onChange={(e) => setProdForm({ ...prodForm, type: e.target.value as 'product' | 'service' })}
              className="px-2 py-1.5 rounded-lg bg-slate-900 text-white border border-slate-700 text-xs"
            >
              <option value="product">Product</option>
              <option value="service">Service</option>
            </select>
            <input
              required
              type="number"
              placeholder="Price"
              value={prodForm.price}
              onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white border border-slate-700 text-xs"
            />
            <input
              type="number"
              placeholder="Stock"
              value={prodForm.stock}
              onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white border border-slate-700 text-xs"
            />
            <button type="submit" className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${theme.accentBg}`}>
              + Add
            </button>
          </form>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {products.map((p) => (
              <div key={p.id} className={`p-3 rounded-xl border ${theme.borderClass} flex flex-wrap items-center justify-between gap-3`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`font-bold text-sm ${theme.textPrimary}`}>{p.name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${theme.badgeClass}`}>
                      {p.type}
                    </span>
                  </div>
                  <p className={`text-xs ${theme.textMuted}`}>
                    {formatCurrency(p.price, language)} {p.discount_percent > 0 && `(-${p.discount_percent}%)`} • {p.unit_or_duration}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleStockAdjust(p, -1)}
                    className="w-6 h-6 rounded bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className={`text-xs font-mono font-bold ${p.stock <= 8 ? 'text-rose-500' : theme.textPrimary}`}>
                    Stock: {p.stock}
                  </span>
                  <button
                    onClick={() => handleStockAdjust(p, 1)}
                    className="w-6 h-6 rounded bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(p.id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                    title="Delete item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Offers, Appointments, Subscriptions */}
        <div className="lg:col-span-5 space-y-5">
          {/* Promo Codes */}
          <div className={`rounded-2xl border ${theme.borderClass} ${theme.cardBg} p-5 space-y-3`}>
            <h3 className={`font-display font-bold text-sm flex items-center gap-2 ${theme.textPrimary}`}>
              <Tag className="w-4 h-4" /> Offers & Discount Codes
            </h3>
            <form onSubmit={handleAddOffer} className="grid grid-cols-4 gap-2">
              <input
                required
                placeholder="CODE20"
                value={offerForm.code}
                onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })}
                className="px-2 py-1.5 rounded-lg bg-slate-900 text-white border border-slate-700 text-xs uppercase"
              />
              <input
                required
                placeholder="Title"
                value={offerForm.title}
                onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                className="col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 text-white border border-slate-700 text-xs"
              />
              <button type="submit" className={`px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${theme.accentBg}`}>
                Save
              </button>
            </form>
            <div className="space-y-1.5">
              {offers.map((o) => (
                <div key={o.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-950/10 border border-slate-500/20">
                  <div>
                    <span className="font-mono font-bold text-emerald-500 mr-2">{o.code}</span>
                    <span className={theme.textPrimary}>{o.title}</span>
                  </div>
                  <span className={`font-bold ${theme.accentText}`}>{o.discount_percent}% OFF</span>
                </div>
              ))}
            </div>
          </div>

          {/* Appointments & Orders */}
          <div className={`rounded-2xl border ${theme.borderClass} ${theme.cardBg} p-5 space-y-3`}>
            <h3 className={`font-display font-bold text-sm flex items-center gap-2 ${theme.textPrimary}`}>
              <Calendar className="w-4 h-4" /> Appointments & Recent Orders ({appointments.length + orders.length})
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {appointments.map((a) => (
                <div key={a.id} className="p-2.5 rounded-xl bg-slate-950/10 border border-slate-500/20 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className={`font-bold ${theme.textPrimary}`}>{a.customer_name} • {a.service_name}</div>
                    <div className={theme.textMuted}>{a.appointment_date} at {a.time_slot}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-white text-[10px]">{a.status}</span>
                    {a.status === 'pending' && (
                      <button
                        onClick={() => handleAppointmentStatus(a.id, 'confirmed')}
                        className="p-1 rounded bg-emerald-500 text-slate-950 cursor-pointer"
                        title="Confirm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {orders.map((o) => (
                <div key={o.id} className="p-2.5 rounded-xl bg-slate-950/10 border border-slate-500/20 flex items-center justify-between text-xs">
                  <div>
                    <div className={`font-bold ${theme.textPrimary}`}>{o.order_number} • {o.customer_name}</div>
                    <div className={theme.textMuted}>{formatCurrency(o.total_amount, language)} • {o.payment_status}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-bold text-[10px]">
                    {o.order_status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Subscription Plan */}
          {selectedBiz && (
            <div className={`rounded-2xl border ${theme.borderClass} ${theme.cardBg} p-5 space-y-3`}>
              <h3 className={`font-display font-bold text-sm flex items-center gap-2 ${theme.textPrimary}`}>
                <CreditCard className="w-4 h-4" /> SaaS Subscription Plan
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(['free', 'growth', 'enterprise'] as const).map((plan) => (
                  <button
                    key={plan}
                    onClick={() => handlePlanUpgrade(plan)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                      selectedBiz.subscription_plan === plan
                        ? theme.accentBg + ' border-transparent'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    {plan}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className={`rounded-2xl border ${theme.borderClass} ${theme.cardBg} p-5 space-y-2`}>
            <h3 className={`font-display font-bold text-sm flex items-center gap-2 ${theme.textPrimary}`}>
              <MessageSquare className="w-4 h-4" /> Customer Reviews ({reviews.length})
            </h3>
            {reviews.map((r) => (
              <div key={r.id} className="p-2.5 rounded-xl bg-slate-950/10 border border-slate-500/20 text-xs">
                <div className="flex justify-between font-bold">
                  <span className={theme.textPrimary}>{r.customer_name}</span>
                  <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                </div>
                <p className={`mt-1 ${theme.textMuted}`}>{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
