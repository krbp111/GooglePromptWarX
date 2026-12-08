import React, { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { BarChart3, Download, Sparkles, TrendingUp, Eye, ShoppingBag, Star } from 'lucide-react';
import { Business, LanguageCode, User } from '../types';
import { apiRequest } from '../api/client';
import { formatCurrency } from '../i18n/translations';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

interface AnalyticsPortalProps {
  user: User | null;
  language: LanguageCode;
  onOpenAuth: () => void;
}

export const AnalyticsPortal: React.FC<AnalyticsPortalProps> = ({ user, language, onOpenAuth }) => {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBizId, setSelectedBizId] = useState<number>(2);
  const [analytics, setAnalytics] = useState<any>(null);

  useEffect(() => {
    apiRequest<{ businesses: Business[] }>('/api/businesses').then((res) => {
      setBusinesses(res.businesses);
      if (res.businesses.length > 0) setSelectedBizId(res.businesses[0].id);
    });
  }, []);

  useEffect(() => {
    if (!user || !selectedBizId) return;
    apiRequest(`/api/analytics/business/${selectedBizId}`)
      .then((res) => setAnalytics(res))
      .catch(() => {});
  }, [user?.id, selectedBizId]);

  if (!user) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-4">
        <BarChart3 className="w-10 h-10 text-teal-400 mx-auto" />
        <h2 className="font-display text-2xl font-bold text-white">APP 8 • Business Intelligence & AI Growth Portal</h2>
        <p className="text-sm text-slate-400 max-w-lg mx-auto">
          Sign in with any demo account (e.g. Business Owner or Admin) to view Chart.js performance analytics, AI growth recommendations, and exportable CSV reports.
        </p>
        <button
          onClick={onOpenAuth}
          className="px-5 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-bold text-sm cursor-pointer"
        >
          Sign In to View BI Dashboard
        </button>
      </div>
    );
  }

  function downloadCsvReport() {
    if (!analytics) return;
    const biz = businesses.find((b) => b.id === selectedBizId);
    const s = analytics.summary;
    const rows = [
      ['VEYORAK AI Business Intelligence Report', biz?.name || 'Business'],
      ['Metric', 'Value'],
      ['Total Store Views', s.totalViews],
      ['Product Views', s.productViews],
      ['Customer Enquiries', s.enquiries],
      ['Active Campaigns', s.campaignsCount],
      ['Verified Paid Revenue (INR)', s.paidRevenue],
      ['Average Rating', s.avgRating],
      ['Estimated Retention (%)', s.estimatedRetentionPercent],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veyorak-bi-report-${selectedBizId}.csv`;
    a.click();
  }

  const lineData = analytics
    ? {
        labels: analytics.trendLabels,
        datasets: [
          {
            label: 'Storefront Discovery Views',
            data: analytics.viewsSeries,
            borderColor: '#2DD4BF',
            backgroundColor: 'rgba(45, 212, 191, 0.15)',
            fill: true,
            tension: 0.35,
          },
        ],
      }
    : null;

  const barData = analytics
    ? {
        labels: analytics.popularProducts.map((p: any) => p.name.slice(0, 18)),
        datasets: [
          {
            label: 'Product / Service Views',
            data: analytics.popularProducts.map((p: any) => p.views_count),
            backgroundColor: ['#38BDF8', '#818CF8', '#2DD4BF', '#F59E0B', '#F472B6'],
            borderRadius: 6,
          },
        ],
      }
    : null;

  const segmentData = {
    labels: ['Working Professionals', 'Students', 'Families', 'Local Residents', 'Returning'],
    datasets: [
      {
        data: [34, 24, 18, 14, 10],
        backgroundColor: ['#38BDF8', '#A855F7', '#10B981', '#F59E0B', '#EC4899'],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-teal-500/30 bg-gradient-to-r from-slate-950 via-teal-950/40 to-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
            APP 8 • Business Intelligence, Visual Charts & AI Growth Assistant
          </span>
          <h1 className="font-display text-2xl font-extrabold text-white mt-1">Performance & Growth Analytics</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedBizId}
            onChange={(e) => setSelectedBizId(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button
            onClick={downloadCsvReport}
            className="px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV Report
          </button>
        </div>
      </div>

      {analytics && (
        <>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
            {analytics.summary.dataNote}
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1"><Eye className="w-3.5 h-3.5 text-teal-400" /> Total / Product Views</div>
              <div className="text-2xl font-extrabold text-white mt-1">
                {analytics.summary.totalViews} <span className="text-xs text-slate-400 font-normal">({analytics.summary.productViews} item)</span>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1"><ShoppingBag className="w-3.5 h-3.5 text-emerald-400" /> Verified Revenue</div>
              <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                {formatCurrency(analytics.summary.paidRevenue, language)}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-sky-400" /> Enquiries & Retention</div>
              <div className="text-2xl font-extrabold text-white mt-1">
                {analytics.summary.enquiries} <span className="text-xs text-sky-400 font-normal">({analytics.summary.estimatedRetentionPercent}% ret.)</span>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400" /> Rating & Reviews</div>
              <div className="text-2xl font-extrabold text-amber-400 mt-1">
                {analytics.summary.avgRating || '—'} ★ <span className="text-xs text-slate-400 font-normal">({analytics.summary.reviewsCount})</span>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-display font-bold text-sm text-white mb-4">Weekly Store Discovery Trend</h3>
              {lineData && <Line data={lineData} options={{ plugins: { legend: { labels: { color: '#CBD5E1' } } }, scales: { x: { ticks: { color: '#94A3B8' } }, y: { ticks: { color: '#94A3B8' } } } }} />}
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-display font-bold text-sm text-white mb-4">Popular Products & Services</h3>
              {barData && <Bar data={barData} options={{ plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#94A3B8', font: { size: 10 } } }, y: { ticks: { color: '#94A3B8' } } } }} />}
            </div>

            <div className="lg:col-span-3 rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-display font-bold text-sm text-white mb-4">Customer Segments (Demo Mix)</h3>
              <Doughnut data={segmentData} options={{ plugins: { legend: { position: 'bottom', labels: { color: '#CBD5E1', boxWidth: 10, font: { size: 10 } } } } }} />
            </div>
          </div>

          {/* AI Growth Assistant Recommendations */}
          <div className="rounded-2xl bg-slate-900 border border-teal-500/30 p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-400" /> AI Growth Assistant Recommendations
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analytics.recommendations.map((rec: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-teal-300">{rec.area}</span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold">
                      {rec.priority} Priority
                    </span>
                  </div>
                  <p className="text-slate-300"><strong>Observation:</strong> {rec.insight}</p>
                  <p className="text-white"><strong>Recommended Action:</strong> {rec.action}</p>
                  <div className="text-[11px] text-emerald-400">Impact: {rec.expectedImpact}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
