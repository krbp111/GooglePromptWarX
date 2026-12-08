import React, { useEffect, useState } from 'react';
import { Building2, Plus, Navigation, Layers, Store, Trash2, Tag, Eye } from 'lucide-react';
import { BusinessCategory, Mall, User } from '../types';
import { apiRequest } from '../api/client';
import { INDUSTRY_THEMES } from '../themes/industryThemes';

interface MallManagementPortalProps {
  user: User | null;
  onOpenAuth: () => void;
  onNavigateRoutex: (mallId: number, shopId?: number) => void;
}

export const MallManagementPortal: React.FC<MallManagementPortalProps> = ({
  user,
  onOpenAuth,
  onNavigateRoutex,
}) => {
  const [malls, setMalls] = useState<Mall[]>([]);
  const [selectedMallId, setSelectedMallId] = useState<number | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState('');

  // Forms
  const [showNewMall, setShowNewMall] = useState(false);
  const [mallForm, setMallForm] = useState({ name: '', location: '', city: 'Bengaluru', address: '', building_info: '' });
  const [shopForm, setShopForm] = useState({
    name: '',
    category: 'clothing_store' as BusinessCategory,
    floor_number: '1',
    shop_number: '',
    opening_hours: '10:00 AM - 09:30 PM',
    description: '',
  });
  const [promoForm, setPromoForm] = useState({ title: '', discount_text: '20% OFF', description: '' });

  async function loadMalls() {
    const res = await apiRequest<{ malls: Mall[] }>('/api/malls');
    setMalls(res.malls);
    if (res.malls.length > 0 && !selectedMallId) {
      setSelectedMallId(res.malls[0].id);
    }
  }

  useEffect(() => {
    loadMalls().catch(() => {});
  }, []);

  const selectedMall = malls.find((m) => m.id === selectedMallId) || malls[0] || null;
  const floorShops = selectedMall ? selectedMall.shops.filter((s) => Number(s.floor_number) === selectedFloor) : [];

  async function handleCreateMall(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    try {
      const res = await apiRequest<{ mall: Mall }>('/api/malls', {
        method: 'POST',
        body: JSON.stringify(mallForm),
      });
      setMalls((prev) => [...prev, res.mall]);
      setSelectedMallId(res.mall.id);
      setShowNewMall(false);
      setStatusMsg(`Registered shopping mall "${res.mall.name}" with 4-floor digital directory.`);
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  async function handleAddShopToMall(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!selectedMall) return;
    try {
      await apiRequest('/api/businesses', {
        method: 'POST',
        body: JSON.stringify({
          ...shopForm,
          mall_id: selectedMall.id,
          floor_number: Number(shopForm.floor_number),
          address: `Shop ${shopForm.shop_number}, Floor ${shopForm.floor_number}, ${selectedMall.name}`,
          city: selectedMall.city,
          lat: selectedMall.lat,
          lng: selectedMall.lng,
        }),
      });
      setShopForm({ name: '', category: 'clothing_store', floor_number: String(selectedFloor), shop_number: '', opening_hours: '10:00 AM - 09:30 PM', description: '' });
      await loadMalls();
      setStatusMsg('Shop registered and assigned to floor map & RouteX directory!');
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  async function handleRemoveShop(shopId: number) {
    if (!user) return onOpenAuth();
    try {
      await apiRequest(`/api/businesses/${shopId}`, { method: 'DELETE' });
      await loadMalls();
      setStatusMsg('Shop removed from mall directory.');
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  async function handleAddMallPromo(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!selectedMall) return;
    try {
      await apiRequest(`/api/malls/${selectedMall.id}/promotions`, {
        method: 'POST',
        body: JSON.stringify(promoForm),
      });
      setPromoForm({ title: '', discount_text: '20% OFF', description: '' });
      await loadMalls();
      setStatusMsg('Mall-wide promotion published!');
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-r from-sky-950/70 via-slate-900 to-slate-950 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
            APP 3 • Differentiating Mall Management & Digital Directory
          </span>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white mt-1">
            {selectedMall ? selectedMall.name : 'Shopping Mall Management'}
          </h1>
          {selectedMall && (
            <p className="text-xs text-slate-300 mt-1">{selectedMall.building_info}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMall?.id || ''}
            onChange={(e) => setSelectedMallId(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
          >
            {malls.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <button
            onClick={() => (user ? setShowNewMall((s) => !s) : onOpenAuth())}
            className="px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Register Mall
          </button>
          {selectedMall && (
            <button
              onClick={() => onNavigateRoutex(selectedMall.id)}
              className="px-3.5 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" /> Open RouteX Indoor Map
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg('')} className="underline cursor-pointer">Close</button>
        </div>
      )}

      {showNewMall && (
        <form onSubmit={handleCreateMall} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <h3 className="font-display font-bold text-sm text-white">Register New Shopping Mall</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder="Mall Name" value={mallForm.name} onChange={(e) => setMallForm({ ...mallForm, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
            <input required placeholder="Location / District" value={mallForm.location} onChange={(e) => setMallForm({ ...mallForm, location: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
            <input required placeholder="Full Street Address" value={mallForm.address} onChange={(e) => setMallForm({ ...mallForm, address: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
          </div>
          <input placeholder="Building Info (Levels, Parking, Lifts, QR Gates)" value={mallForm.building_info} onChange={(e) => setMallForm({ ...mallForm, building_info: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs cursor-pointer">Save Mall</button>
        </form>
      )}

      {selectedMall && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Floor Directory & Floor-wise Map */}
          <div className="lg:col-span-8 space-y-5">
            {/* Floor Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {selectedMall.floors.map((fl) => {
                const count = selectedMall.shops.filter((s) => Number(s.floor_number) === fl.floor).length;
                const active = selectedFloor === fl.floor;
                return (
                  <button
                    key={fl.floor}
                    onClick={() => setSelectedFloor(fl.floor)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-lg'
                        : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {fl.label}</span>
                      <span>{count}</span>
                    </div>
                    <div className={`text-[10px] mt-1 truncate ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                      {fl.categories.join(', ')}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Interactive Floor Map & Shop Stalls */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-400" />
                  {selectedMall.floors.find((f) => f.floor === selectedFloor)?.label || `Floor ${selectedFloor}`} — Digital Directory & Floor Stalls
                </h2>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-emerald-400" /> {selectedMall.total_discovery_views} discovery views
                </span>
              </div>

              {floorShops.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-700 text-center text-xs text-slate-400">
                  No shops assigned to this floor yet. Add a shop using the form on the right.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {floorShops.map((shop) => {
                    const t = INDUSTRY_THEMES[shop.category];
                    return (
                      <div key={shop.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                              Shop {shop.shop_number}
                            </span>
                            <span className="text-[10px] text-slate-400">{t.label}</span>
                          </div>
                          <h3 className="font-display font-bold text-sm text-white mt-2">{shop.name}</h3>
                          <p className="text-[11px] text-slate-400 mt-1">{shop.opening_hours}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                          <button
                            onClick={() => onNavigateRoutex(selectedMall.id, shop.id)}
                            className="text-xs font-bold text-cyan-300 flex items-center gap-1 cursor-pointer hover:underline"
                          >
                            <Navigation className="w-3.5 h-3.5" /> Navigate (RouteX)
                          </button>
                          {user && ['mall_admin', 'platform_admin'].includes(user.role) && (
                            <button
                              onClick={() => handleRemoveShop(shop.id)}
                              className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                              title="Remove shop from mall"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Add Shop to Mall & Mall Promotions */}
          <div className="lg:col-span-4 space-y-5">
            <form onSubmit={handleAddShopToMall} className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Store className="w-4 h-4 text-emerald-400" /> Register Shop in Mall
              </h3>
              <p className="text-[11px] text-slate-400">
                Requires Mall Admin or Platform Admin login. Automatically syncs with RouteX indoor navigation!
              </p>
              <input
                required
                placeholder="Shop Name"
                value={shopForm.name}
                onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={shopForm.category}
                  onChange={(e) => setShopForm({ ...shopForm, category: e.target.value as BusinessCategory })}
                  className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  {Object.values(INDUSTRY_THEMES).map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
                <select
                  value={shopForm.floor_number}
                  onChange={(e) => setShopForm({ ...shopForm, floor_number: e.target.value })}
                  className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  {selectedMall.floors.map((fl) => (
                    <option key={fl.floor} value={fl.floor}>{fl.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Shop # (e.g. 1F-10)"
                  value={shopForm.shop_number}
                  onChange={(e) => setShopForm({ ...shopForm, shop_number: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  placeholder="Hours"
                  value={shopForm.opening_hours}
                  onChange={(e) => setShopForm({ ...shopForm, opening_hours: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer">
                Add Shop to Directory
              </button>
            </form>

            {/* Mall Promotions */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-400" /> Mall Promotions
              </h3>
              {selectedMall.promotions.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                  <div className="flex justify-between font-bold text-amber-300">
                    <span>{p.title}</span>
                    <span>{p.discount_text}</span>
                  </div>
                  <p className="text-slate-300 mt-1">{p.description}</p>
                </div>
              ))}
              <form onSubmit={handleAddMallPromo} className="space-y-2 pt-2 border-t border-slate-800">
                <input
                  required
                  placeholder="New Mall Promotion Title"
                  value={promoForm.title}
                  onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <div className="flex gap-2">
                  <input
                    required
                    placeholder="Badge (e.g. 25% OFF)"
                    value={promoForm.discount_text}
                    onChange={(e) => setPromoForm({ ...promoForm, discount_text: e.target.value })}
                    className="w-1/2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <button type="submit" className="flex-1 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer">
                    Publish
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
