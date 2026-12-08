import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Download, Copy, Check, Save, Users, Megaphone } from 'lucide-react';
import { Business, Campaign, LanguageCode, User } from '../types';
import { apiRequest } from '../api/client';
import { INITIAL_LANGUAGES } from '../i18n/translations';
import { INDUSTRY_THEMES } from '../themes/industryThemes';

interface AIMarketingStudioProps {
  user: User | null;
  language: LanguageCode;
  onOpenAuth: () => void;
}

const AUDIENCE_SEGMENTS = [
  'Students',
  'Working Professionals',
  'Families',
  'Senior Citizens',
  'Local Residents',
  'New Customers',
  'Returning Customers',
];

export const AIMarketingStudio: React.FC<AIMarketingStudioProps> = ({ user, language, onOpenAuth }) => {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedBizId, setSelectedBizId] = useState<number>(1);
  const [productName, setProductName] = useState('Signature Festive Offer');
  const [price, setPrice] = useState('599');
  const [discount, setDiscount] = useState('20');
  const [duration, setDuration] = useState('7 Days');
  const [objective, setObjective] = useState('Drive Footfall & Online Orders');
  const [targetAudience, setTargetAudience] = useState('Working Professionals & Students');
  const [campaignLang, setCampaignLang] = useState<LanguageCode>(language);
  const [generated, setGenerated] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    apiRequest<{ businesses: Business[] }>('/api/businesses').then((res) => {
      setBusinesses(res.businesses);
      if (res.businesses.length > 0) setSelectedBizId(res.businesses[0].id);
    });
    apiRequest<{ campaigns: Campaign[] }>('/api/campaigns').then((res) => setCampaigns(res.campaigns));
  }, []);

  const selectedBiz = businesses.find((b) => b.id === selectedBizId) || businesses[0] || null;

  // Draw promotional poster onto HTML5 Canvas whenever generated changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !generated?.posterConfig) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = generated.posterConfig;
    const w = canvas.width;
    const h = canvas.height;

    // Background
    ctx.fillStyle = cfg.palette?.bg || '#0F172A';
    ctx.fillRect(0, 0, w, h);

    // Accent geometric stripe
    ctx.fillStyle = cfg.palette?.accent || '#38BDF8';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(0, h - 54, w, 54);

    // Discount Badge
    ctx.fillStyle = cfg.palette?.accent || '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(36, 48, 150, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText(cfg.badge || 'SPECIAL', 60, 77);

    // Business Name
    ctx.fillStyle = cfg.palette?.text || '#FFFFFF';
    ctx.font = 'bold 28px Plus Jakarta Sans, sans-serif';
    ctx.fillText(String(cfg.businessName).slice(0, 30), 36, 138);

    // Product Name
    ctx.font = 'bold 34px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = cfg.palette?.accent || '#38BDF8';
    ctx.fillText(String(cfg.productName).slice(0, 28), 36, 198);

    // Headline wrapped
    ctx.fillStyle = cfg.palette?.text || '#FFFFFF';
    ctx.font = '600 22px Inter, sans-serif';
    const words = String(cfg.headline || '').split(' ');
    let line = '';
    let y = 252;
    for (const word of words) {
      const test = line + word + ' ';
      if (ctx.measureText(test).width > w - 72) {
        ctx.fillText(line, 36, y);
        line = word + ' ';
        y += 30;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, 36, y);

    // Price Box
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(36, 345, w - 72, 100, 16);
    ctx.fill();

    ctx.fillStyle = cfg.palette?.accent || '#38BDF8';
    ctx.font = 'bold 42px Plus Jakarta Sans, sans-serif';
    ctx.fillText(`₹${cfg.discountedPrice}`, 60, 408);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '20px Inter, sans-serif';
    ctx.fillText(`MRP ₹${cfg.originalPrice}  •  Valid ${cfg.duration}`, 225, 405);

    // Footer CTA
    ctx.fillStyle = '#020617';
    ctx.font = 'bold 17px Inter, sans-serif';
    ctx.fillText(`VEYORAK AI  •  ${String(cfg.cta).slice(0, 44)}`, 36, h - 21);
  }, [generated]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!selectedBiz) return;
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await apiRequest<{ generated: any }>('/api/ai/campaign', {
        method: 'POST',
        body: JSON.stringify({
          businessName: selectedBiz.name,
          category: selectedBiz.category,
          productName,
          price: Number(price),
          targetAudience,
          objective,
          discount: Number(discount),
          duration,
          language: campaignLang,
        }),
      });
      setGenerated(res.generated);
    } catch (err: any) {
      setStatusMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveCampaign() {
    if (!user || !selectedBiz || !generated) return onOpenAuth();
    try {
      const res = await apiRequest<{ campaign: Campaign }>('/api/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          business_id: selectedBiz.id,
          title: `${productName} (${generated.languageName})`,
          product_name: productName,
          target_audience: targetAudience,
          objective,
          discount_percent: Number(discount),
          duration,
          language: campaignLang,
          strategy: generated.strategy,
          headline: generated.headline,
          caption: generated.caption,
          whatsapp_text: generated.whatsappMessage,
          hashtags: generated.hashtags,
          poster_config: generated.posterConfig,
        }),
      });
      setCampaigns((prev) => [res.campaign, ...prev]);
      setStatusMsg('Campaign saved to business marketing history & BI Analytics!');
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  function handleDownloadPoster() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `veyorak-poster-${selectedBiz?.category || 'promo'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function handleCopyWhatsapp() {
    if (!generated?.whatsappMessage) return;
    navigator.clipboard?.writeText(generated.whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-fuchsia-500/30 bg-gradient-to-r from-slate-950 via-fuchsia-950/40 to-slate-900 p-6">
        <span className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
          APP 5 • AI Marketing Studio, Customer Segmentation & Poster Generator
        </span>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white mt-1">
          Create Multilingual Campaigns & Downloadable Posters
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          Consent-based audience targeting across 9 languages with optional Gemini Free Tier & instant built-in AI fallback.
        </p>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Generator Form */}
        <form onSubmit={handleGenerate} className="lg:col-span-5 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3.5">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-fuchsia-400" /> Campaign Brief
          </h2>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Business Storefront</label>
            <select
              value={selectedBizId}
              onChange={(e) => setSelectedBizId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({INDUSTRY_THEMES[b.category].label})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Product / Service</label>
              <input
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Language</label>
              <select
                value={campaignLang}
                onChange={(e) => setCampaignLang(e.target.value as LanguageCode)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {INITIAL_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.native} ({l.label})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Price (₹)</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Discount %</label>
              <input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Duration</label>
              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-sky-400" /> AI Customer Segment (Consent-Based)
            </label>
            <select
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            >
              {AUDIENCE_SEGMENTS.map((seg) => (
                <option key={seg} value={seg}>{seg}</option>
              ))}
              <option value="Working Professionals & Students">Working Professionals & Students</option>
              <option value="Families & Local Residents">Families & Local Residents</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Campaign Objective</label>
            <input
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full py-3 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Generating Campaign...' : 'Generate AI Campaign & Poster'}
          </button>
        </form>

        {/* Right: Generated Output + HTML5 Poster Canvas */}
        <div className="lg:col-span-7 space-y-5">
          {!generated ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-12 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-fuchsia-400 mx-auto" />
              <div className="font-display font-bold text-white">Ready to Generate Your Campaign</div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Click "Generate AI Campaign & Poster" to produce localized marketing strategy, WhatsApp messages, social captions, and a downloadable PNG poster.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Poster Canvas */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Promotional Poster (HTML5 Canvas)</span>
                  <button
                    onClick={handleDownloadPoster}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> PNG
                  </button>
                </div>
                <canvas ref={canvasRef} width={540} height={540} className="w-full rounded-xl border border-slate-700" />
              </div>

              {/* Copy & Strategy */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-300 font-semibold">
                    {generated.aiSource}
                  </span>
                  <button
                    onClick={handleSaveCampaign}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" /> Save
                  </button>
                </div>

                <div>
                  <div className="text-slate-400 font-semibold">Headline</div>
                  <div className="text-white font-bold text-sm mt-0.5">{generated.headline}</div>
                </div>

                <div>
                  <div className="text-slate-400 font-semibold">Marketing Strategy</div>
                  <p className="text-slate-200 mt-0.5">{generated.strategy}</p>
                </div>

                <div>
                  <div className="text-slate-400 font-semibold">Social Caption & Hashtags</div>
                  <p className="text-slate-200 mt-0.5">{generated.caption}</p>
                  <p className="text-sky-400 mt-1">{generated.hashtags?.join(' ')}</p>
                </div>

                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300">WhatsApp Promo Copy</span>
                    <button onClick={handleCopyWhatsapp} className="text-emerald-300 flex items-center gap-1 cursor-pointer">
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-200">{generated.whatsappMessage}</pre>
                </div>
              </div>
            </div>
          )}

          {/* Saved Campaigns History */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <h3 className="font-display font-bold text-sm text-white">Saved Campaigns & Templates ({campaigns.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {campaigns.slice(0, 6).map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-white">
                    <span>{c.title}</span>
                    <span className="text-fuchsia-300 uppercase">{c.language}</span>
                  </div>
                  <div className="text-slate-400">{c.business_name} • Target: {c.target_audience}</div>
                  <div className="text-[11px] text-emerald-400">{c.headline}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
