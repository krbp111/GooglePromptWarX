import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle, AlertTriangle, Users, Building2, CreditCard, FileText } from 'lucide-react';
import { LanguageCode, User } from '../types';
import { apiRequest } from '../api/client';
import { formatCurrency } from '../i18n/translations';

interface AdminPortalProps {
  user: User | null;
  language: LanguageCode;
  onOpenAuth: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ user, language, onOpenAuth }) => {
  const [overview, setOverview] = useState<any>(null);
  const [error, setError] = useState('');

  async function loadOverview() {
    if (!user || user.role !== 'platform_admin') return;
    try {
      const res = await apiRequest('/api/admin/overview');
      setOverview(res);
      setError('');
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadOverview();
  }, [user?.id, user?.role]);

  if (!user || user.role !== 'platform_admin') {
    return (
      <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="font-display text-2xl font-bold text-white">APP 7 • Platform Administrator Portal</h2>
        <p className="text-sm text-slate-400 max-w-lg mx-auto">
          Restricted to Platform Administrators. Sign in with the <strong>Platform Admin</strong> demo persona (<code className="text-sky-300">admin@veyorak.demo</code>) to verify businesses, moderate reviews, monitor PhonePe demo payments, and inspect security logs.
        </p>
        <button
          onClick={onOpenAuth}
          className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm cursor-pointer"
        >
          Sign In as Platform Admin
        </button>
      </div>
    );
  }

  async function toggleVerify(bizId: number, currentVerified: number) {
    await apiRequest(`/api/admin/businesses/${bizId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verified: !currentVerified }),
    });
    loadOverview();
  }

  async function toggleReviewStatus(revId: number, status: string) {
    await apiRequest(`/api/reviews/${revId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadOverview();
  }

  async function toggleUserStatus(userId: number, status: string) {
    await apiRequest(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadOverview();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-950 p-6">
        <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
          APP 7 • Platform Governance, Verification & Security Monitoring
        </span>
        <h1 className="font-display text-2xl font-extrabold text-white mt-1">VEYORAK AI Admin Command Center</h1>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-300 text-xs">{error}</div>}

      {overview && (
        <>
          {/* Platform Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-sky-400" /> Users</div>
              <div className="text-2xl font-extrabold text-white mt-1">{overview.metrics.totalUsers}</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-emerald-400" /> Verified Businesses</div>
              <div className="text-2xl font-extrabold text-white mt-1">
                {overview.metrics.verifiedBusinesses} / {overview.metrics.totalBusinesses}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-amber-400" /> Demo Payment Volume</div>
              <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                {formatCurrency(overview.metrics.totalPaidVolume, language)}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-fuchsia-400" /> Active Campaigns</div>
              <div className="text-2xl font-extrabold text-white mt-1">{overview.metrics.totalCampaigns}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Business Verification */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-white">Business Verification & Subscription Oversight</h2>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {overview.businesses.map((b: any) => (
                  <div key={b.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-white">{b.name}</div>
                      <div className="text-slate-400">{b.category} • Plan: {b.subscription_plan.toUpperCase()}</div>
                    </div>
                    <button
                      onClick={() => toggleVerify(b.id, b.verified)}
                      className={`px-3 py-1 rounded-lg font-bold text-xs cursor-pointer ${
                        b.verified ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {b.verified ? 'Verified ✓' : 'Verify Now'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Monitoring */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-white">Payment Gateway Monitoring (Demo / Sandbox)</h2>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {overview.payments.map((p: any) => (
                  <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between">
                    <div>
                      <div className="font-mono font-bold text-sky-300">{p.merchant_transaction_id}</div>
                      <div className="text-slate-400">{p.business_name} • {p.mode_label}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-white">{formatCurrency(p.amount, language)}</div>
                      <span className={`text-[10px] font-bold ${p.status === 'SUCCESS' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {p.status} {p.verified_on_server ? '(Server Verified)' : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Review Moderation */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-white">Review Moderation</h2>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {overview.reviews.map((r: any) => (
                  <div key={r.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">{r.customer_name} → {r.business_name} ({r.rating}★)</div>
                      <p className="text-slate-400">{r.comment}</p>
                    </div>
                    <button
                      onClick={() => toggleReviewStatus(r.id, r.status === 'published' ? 'hidden' : 'published')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-[11px] cursor-pointer shrink-0"
                    >
                      {r.status === 'published' ? 'Hide' : 'Restore'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* User Management & Security Logs */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-white">Users & Security Audit Trail</h2>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {overview.users.map((u: any) => (
                  <div key={u.id} className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <span>
                      <strong className="text-white">{u.name}</strong> <span className="text-slate-400">({u.role})</span>
                    </span>
                    <button
                      onClick={() => toggleUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        u.status === 'active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {u.status}
                    </button>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-800 space-y-1.5 max-h-32 overflow-y-auto">
                {overview.logs.slice(0, 6).map((l: any) => (
                  <div key={l.id} className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    {l.action.includes('FAIL') ? (
                      <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                    ) : (
                      <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate"><strong className="text-slate-200">{l.action}:</strong> {l.details}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
