import React from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  Navigation,
  Sparkles,
  Store,
  Users,
  ShieldCheck,
  BarChart3,
  Globe2,
  CreditCard,
  TrendingUp,
} from 'lucide-react';
import { LanguageCode, PortalId } from '../types';
import { translate } from '../i18n/translations';
import { INDUSTRY_THEMES } from '../themes/industryThemes';

interface LandingPageProps {
  language: LanguageCode;
  onSelectPortal: (portal: PortalId) => void;
  onOpenAuth: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ language, onSelectPortal, onOpenAuth }) => {
  const portals: { id: PortalId; title: string; desc: string; icon: React.ReactNode; badge: string }[] = [
    {
      id: 'owner',
      title: 'APP 1 • Business Owner Portal',
      desc: 'Dynamic industry dashboards, products, inventory, appointments, offers & revenue.',
      icon: <Store className="w-5 h-5 text-amber-400" />,
      badge: '6 Dynamic Themes',
    },
    {
      id: 'customer',
      title: 'APP 2 • Customer Discovery & Checkout',
      desc: 'OpenStreetMap local discovery, favourites, cart, bookings & PhonePe Demo checkout.',
      icon: <Compass className="w-5 h-5 text-emerald-400" />,
      badge: 'OSM + PhonePe Demo',
    },
    {
      id: 'mall',
      title: 'APP 3 • Mall Management Portal',
      desc: 'Floor-wise mall directories, shop assignments, opening hours & mall promotions.',
      icon: <Building2 className="w-5 h-5 text-sky-400" />,
      badge: 'Digital Directory',
    },
    {
      id: 'routex',
      title: 'APP 4 • RouteX Indoor Navigation',
      desc: 'Powered by RouteX – Future Integration. QR checkpoints, lifts/stairs & graph routing.',
      icon: <Navigation className="w-5 h-5 text-cyan-400" />,
      badge: 'Future Integration',
    },
    {
      id: 'marketing',
      title: 'APP 5 • AI Marketing Studio',
      desc: '9-language campaign generator, WhatsApp copy, audience targeting & PNG poster maker.',
      icon: <Sparkles className="w-5 h-5 text-fuchsia-400" />,
      badge: 'Canvas Poster Export',
    },
    {
      id: 'staff',
      title: 'APP 6 • Staff Portal',
      desc: 'Role permissions, daily checklists, shift schedules, customer enquiries & orders.',
      icon: <Users className="w-5 h-5 text-indigo-400" />,
      badge: 'Operations',
    },
    {
      id: 'admin',
      title: 'APP 7 • Platform Admin Portal',
      desc: 'Business verification, user governance, review moderation & payment/audit monitoring.',
      icon: <ShieldCheck className="w-5 h-5 text-rose-400" />,
      badge: 'Security & Audit',
    },
    {
      id: 'analytics',
      title: 'APP 8 • Business Intelligence Portal',
      desc: 'Chart.js insights, customer retention, AI growth advice & downloadable CSV reports.',
      icon: <BarChart3 className="w-5 h-5 text-teal-400" />,
      badge: 'Chart.js + CSV',
    },
  ];

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950/60 p-8 md:p-12 shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold">
              <Globe2 className="w-3.5 h-3.5" />
              <span>{translate(language, 'tagline')}</span>
            </div>

            <h1 className="font-display text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              {translate(language, 'heroTitle')}
            </h1>

            <p className="text-slate-300 text-sm md:text-base max-w-2xl leading-relaxed">
              {translate(language, 'heroSubtitle')}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => onSelectPortal('customer')}
                className="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <span>{translate(language, 'exploreCustomer')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onSelectPortal('owner')}
                className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 cursor-pointer"
              >
                {translate(language, 'openOwner')}
              </button>
              <button
                onClick={onOpenAuth}
                className="px-5 py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-semibold text-sm border border-emerald-500/30 cursor-pointer"
              >
                1-Click Demo Login
              </button>
            </div>
          </div>

          {/* Right: App Logo + Founder Krishna Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-5 flex items-center gap-4 shadow-xl">
              <img
                src="/assets/veyorak-logo.jpg"
                alt="VEYORAK AI Official Logo"
                className="w-20 h-20 rounded-2xl object-cover border border-slate-700 shadow-lg shrink-0"
              />
              <div>
                <div className="text-[11px] uppercase tracking-widest text-sky-400 font-bold">Official Platform Brand</div>
                <div className="text-2xl font-display font-extrabold text-white">VEYORAK AI</div>
                <p className="text-xs text-slate-400 mt-1">
                  Modular 8-Portal Ecosystem built on open-source React, Node.js, SQLite, Leaflet & Chart.js.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-slate-900/70 border border-sky-500/30 p-5 flex items-center gap-4 shadow-xl">
              <img
                src="/assets/krishna-founder.jpg"
                alt="Krishna — Founder & Creator"
                className="w-20 h-20 rounded-2xl object-cover object-top border-2 border-sky-400 shadow-md shrink-0"
              />
              <div>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  Founder & Creator
                </span>
                <h2 className="font-display text-lg font-bold text-white mt-1">Krishna</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Architect of <strong className="text-white">VEYORAK AI</strong> &{' '}
                  <strong className="text-cyan-300">RouteX</strong>. Empowering local merchants, malls, and shoppers globally.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8-Portal Connected Ecosystem Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">8 Connected Portals. One Unified Database.</h2>
            <p className="text-sm text-slate-400">
              Every action in one portal (adding a product, creating a mall shop, saving a campaign, or checking out) updates the entire ecosystem live.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {portals.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelectPortal(p.id)}
              className="text-left p-5 rounded-2xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-500/50 transition-all group cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 group-hover:scale-105 transition-transform">
                    {p.icon}
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {p.badge}
                  </span>
                </div>
                <h3 className="font-display font-bold text-sm text-white group-hover:text-sky-300">{p.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{p.desc}</p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-sky-400">
                <span>Open Portal</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Dynamic Business Interfaces Showcase */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Dynamic Industry-Specific Interfaces</h2>
          <p className="text-sm text-slate-400">
            Selecting a business category automatically transforms the dashboard palette, terminology, and operational modules.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(INDUSTRY_THEMES).map((t) => (
            <div
              key={t.id}
              onClick={() => onSelectPortal('owner')}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden hover:border-slate-600 transition-all cursor-pointer"
            >
              <div className={`h-20 bg-gradient-to-r ${t.headerGradient} p-4 flex items-end justify-between`}>
                <span className="font-display font-bold text-white text-sm">{t.label}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/40 text-white border border-white/20">
                  Auto-Themed
                </span>
              </div>
              <div className="p-4 space-y-2">
                <p className="text-xs text-slate-300 font-medium">{t.tagline}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {t.specializedWidgets.map((w) => (
                    <span key={w} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SaaS Revenue Model & TAM/SAM/SOM */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
            <CreditCard className="w-4 h-4" />
            <span>Scalable SaaS Business Model</span>
          </div>
          <h3 className="font-display text-xl font-bold text-white">Transparent Pricing Tiers</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs font-bold text-slate-300">Free Plan</div>
              <div className="text-lg font-extrabold text-white mt-1">₹0 / mo</div>
              <p className="text-[11px] text-slate-400 mt-1">Store profile, local map listing, up to 15 SKUs, basic AI captions.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-sky-950/40 border border-sky-500/40">
              <div className="text-xs font-bold text-sky-300">Growth Plan</div>
              <div className="text-lg font-extrabold text-white mt-1">₹499 / mo</div>
              <p className="text-[11px] text-slate-300 mt-1">Unlimited SKUs, 50 AI poster credits, BI insights & promo codes.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40">
              <div className="text-xs font-bold text-amber-300">Mall / Enterprise</div>
              <div className="text-lg font-extrabold text-white mt-1">₹4,999 / mo</div>
              <p className="text-[11px] text-slate-300 mt-1">Multi-floor directory, RouteX mapping, staff roles & mall-wide promos.</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
          <div className="flex items-center gap-2 text-sky-400 font-semibold text-xs uppercase tracking-wider">
            <TrendingUp className="w-4 h-4" />
            <span>Market Opportunity (TAM / SAM / SOM — Illustrative Estimates)</span>
          </div>
          <h3 className="font-display text-xl font-bold text-white">Why VEYORAK AI Scales Globally</h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400">TAM (Global SMBs)</div>
              <div className="text-lg font-extrabold text-white mt-1">$48B</div>
              <div className="text-[10px] text-slate-500">400M+ SMBs worldwide</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400">SAM (India Retail/Malls)</div>
              <div className="text-lg font-extrabold text-sky-400 mt-1">$3.2B</div>
              <div className="text-[10px] text-slate-500">63M+ MSMEs & 800+ malls</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400">SOM (3-Yr Target)</div>
              <div className="text-lg font-extrabold text-emerald-400 mt-1">$18M</div>
              <div className="text-[10px] text-slate-500">120k paid merchants + 60 malls</div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Assumptions: Bottom-up SaaS ARPU of ₹499/mo across Tier-1/Tier-2 retail clusters + Mall SaaS contracts, zero paid API dependency at free tier.
          </p>
        </div>
      </section>
    </div>
  );
};
