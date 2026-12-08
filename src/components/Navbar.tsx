import React from 'react';
import {
  ShoppingBag,
  Globe2,
  LogIn,
  LogOut,
  Building2,
  Store,
  Navigation,
  Sparkles,
  Users,
  ShieldCheck,
  BarChart3,
  BookOpen,
  Compass,
  Home,
} from 'lucide-react';
import { LanguageCode, PortalId, User } from '../types';
import { INITIAL_LANGUAGES, translate } from '../i18n/translations';

interface NavbarProps {
  activePortal: PortalId;
  onSelectPortal: (portal: PortalId) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePortal,
  onSelectPortal,
  language,
  onChangeLanguage,
  user,
  onOpenAuth,
  onLogout,
  cartCount,
  onOpenCart,
}) => {
  const navItems: { id: PortalId; labelKey: string; icon: React.ReactNode }[] = [
    { id: 'landing', labelKey: 'navHome', icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'customer', labelKey: 'navCustomer', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'owner', labelKey: 'navOwner', icon: <Store className="w-3.5 h-3.5" /> },
    { id: 'mall', labelKey: 'navMall', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'routex', labelKey: 'navRoutex', icon: <Navigation className="w-3.5 h-3.5" /> },
    { id: 'marketing', labelKey: 'navMarketing', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'staff', labelKey: 'navStaff', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'admin', labelKey: 'navAdmin', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'analytics', labelKey: 'navAnalytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'docs', labelKey: 'navDocs', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
        {/* Brand Identity */}
        <button
          onClick={() => onSelectPortal('landing')}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <img
            src="/assets/veyorak-logo.jpg"
            alt="VEYORAK AI Logo"
            className="w-10 h-10 rounded-xl object-cover border border-slate-700 shadow-md group-hover:scale-105 transition-transform"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-lg tracking-tight text-white">
                VEYORAK <span className="text-sky-400">AI</span>
              </span>
              <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                ECOSYSTEM v1
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight hidden sm:block">
              {translate(language, 'tagline')}
            </p>
          </div>
        </button>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Language Picker */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5">
            <Globe2 className="w-3.5 h-3.5 text-sky-400" />
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              {INITIAL_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-slate-900 text-slate-100">
                  {lang.native} ({lang.label})
                </option>
              ))}
            </select>
          </div>

          {/* Cart button */}
          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500 text-slate-950">
                {cartCount}
              </span>
            )}
          </button>

          {/* Auth */}
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-xs font-semibold text-white">{user.name}</span>
                <span className="text-[10px] uppercase tracking-wider text-sky-400">
                  {user.role.replace('_', ' ')}
                </span>
              </div>
              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-medium text-rose-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{translate(language, 'signOut')}</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shadow-sm cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{translate(language, 'signIn')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Portal Switcher Strip */}
      <nav className="border-t border-slate-800/60 bg-slate-900/50 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 py-1.5">
          {navItems.map((item) => {
            const active = activePortal === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectPortal(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {item.icon}
                <span>{translate(language, item.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
