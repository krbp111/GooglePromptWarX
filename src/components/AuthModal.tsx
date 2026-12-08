import React, { useState } from 'react';
import { X, Shield, Sparkles, UserPlus, LogIn } from 'lucide-react';
import { LanguageCode, User, UserRole } from '../types';
import { apiRequest, setStoredToken } from '../api/client';
import { INITIAL_LANGUAGES } from '../i18n/translations';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  defaultLanguage: LanguageCode;
}

const DEMO_ACCOUNTS: { label: string; role: UserRole; email: string; desc: string }[] = [
  {
    label: 'Business Owner',
    role: 'business_owner',
    email: 'owner@veyorak.demo',
    desc: 'Manage 6 industry storefronts, products, AI Marketing & BI.',
  },
  {
    label: 'Customer',
    role: 'customer',
    email: 'customer@veyorak.demo',
    desc: 'Discover shops, use OSM map, checkout in PhonePe Demo Mode.',
  },
  {
    label: 'Mall Admin',
    role: 'mall_admin',
    email: 'mall@veyorak.demo',
    desc: 'Manage ABC Shopping Mall floor directories, shops & promos.',
  },
  {
    label: 'Staff Member',
    role: 'staff',
    email: 'staff@veyorak.demo',
    desc: 'Handle appointments, customer enquiries, orders & daily tasks.',
  },
  {
    label: 'Platform Admin',
    role: 'platform_admin',
    email: 'admin@veyorak.demo',
    desc: 'Verify businesses, moderate reviews, monitor payments & logs.',
  },
];

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, defaultLanguage }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('owner@veyorak.demo');
  const [password, setPassword] = useState('Demo@123');
  const [role, setRole] = useState<UserRole>('customer');
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage);
  const [city, setCity] = useState('Bengaluru');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { name, email, password, role, language, city };
      const data = await apiRequest<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStoredToken(data.token);
      onSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickDemo(demoEmail: string) {
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'Demo@123' }),
      });
      setStoredToken(data.token);
      onSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <img src="/assets/veyorak-logo.jpg" alt="VEYORAK AI" className="w-8 h-8 rounded-lg object-cover" />
            <div>
              <h2 className="font-display font-bold text-white text-base">VEYORAK AI Account Access</h2>
              <p className="text-xs text-slate-400">Role-based authentication & instant demo personas</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left: Form */}
          <div className="p-6 border-b md:border-b-0 md:border-r border-slate-800">
            <div className="flex gap-2 mb-5 bg-slate-950 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'login' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'register' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Register
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-400 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Account Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="customer">Customer</option>
                      <option value="business_owner">Business Owner</option>
                      <option value="mall_admin">Mall Administrator</option>
                      <option value="staff">Staff / Employee</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      {INITIAL_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.native}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">City</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
              )}

              <button
                disabled={loading}
                type="submit"
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>

          {/* Right: 1-Click Demo Personas */}
          <div className="p-6 bg-slate-950/60">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                1-Click Hackathon Demo Accounts
              </h3>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Select any persona below to test role-based portals immediately (Demo Password: <code className="text-sky-300">Demo@123</code>).
            </p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  disabled={loading}
                  onClick={() => handleQuickDemo(acc.email)}
                  className="w-full text-left p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-sky-300">{acc.label}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {acc.email}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{acc.desc}</p>
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-500">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>Passwords hashed with scrypt; sessions signed with HMAC-SHA256 JWT.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
