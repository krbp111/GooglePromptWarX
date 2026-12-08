import React from 'react';
import { BookOpen, Database, ShieldCheck, Layers, Navigation, PlayCircle, CheckCircle2 } from 'lucide-react';

export const DocsAndPitchPortal: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-r from-slate-900 via-sky-950/40 to-slate-950 p-6">
        <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
          Architecture, Database Schema, Security & Hackathon Demo Flow
        </span>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white mt-1">
          VEYORAK AI Technical Blueprint & Pitch Guide
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          Designed and Developed by Krishna • Zero-Budget Open-Source Prototype
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Architecture & Database */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-sky-400" /> Modular Architecture & SQLite Schema
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            VEYORAK AI runs a unified <strong>React 18 + TypeScript + Tailwind CSS</strong> frontend backed by a{' '}
            <strong>Node.js + Express + SQLite (node:sqlite)</strong> REST API with role-based JWT authentication.
          </p>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 space-y-1">
            <div>users (id, role, language, password_hash)</div>
            <div> ├── malls (id, floors_json, lat, lng) → mall_promotions</div>
            <div> ├── businesses (id, owner_id, mall_id, category, floor, shop_number)</div>
            <div> │    ├── products (id, type, price, stock, specs_json)</div>
            <div> │    ├── offers (code, discount_percent) & campaigns (poster_config)</div>
            <div> │    ├── appointments & enquiries & reviews</div>
            <div> │    └── staff_members → staff_tasks</div>
            <div> └── orders (order_number, total_amount, payment_status) → payments</div>
          </div>
        </div>

        {/* PhonePe & Security Spec */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> PhonePe Integration & Security Posture
          </h2>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Server-Side Calculation:</strong> Cart subtotals, promo code discounts, and 5% GST are recomputed on the backend (<code className="text-sky-300">/api/orders/checkout</code>).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>PhonePe X-VERIFY Architecture:</strong> Computes <code className="text-sky-300">SHA256(base64Payload + "/pg/v1/pay" + saltKey) + "###" + saltIndex</code> on the server only; secrets never reach frontend bundles.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Honest DEMO MODE:</strong> Live merchant credentials require PhonePe onboarding; prototype clearly flags simulated payments and verifies status on backend before marking PAID.</span>
            </li>
          </ul>
        </div>

        {/* RouteX Integration */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <Navigation className="w-4 h-4 text-cyan-400" /> RouteX Future Integration Roadmap
          </h2>
          <p className="text-xs text-slate-300">
            <strong>RouteX</strong> (separately developed by Krishna) plugs into VEYORAK's Mall Directory via <code className="text-cyan-300">/api/routex/navigate</code>:
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <strong className="text-white block">Current Prototype</strong>
              Multi-floor SVG layout, Dijkstra shortest path, QR entrance nodes, Lift-only accessible routing.
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <strong className="text-cyan-300 block">Future RouteX Hardware/SDK</strong>
              Live camera QR scan, BLE beacons, phone IMU step-counter positioning, outdoor-to-indoor handoff.
            </div>
          </div>
        </div>

        {/* Competitor Comparison (MarketMate AI Alignment) */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" /> MarketMate AI Alignment & Competitor Edge
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-1.5">Capability</th>
                  <th className="py-1.5 text-sky-400">VEYORAK AI</th>
                  <th className="py-1.5">Standalone Tools</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                <tr><td className="py-1.5">AI Poster & WhatsApp Studio</td><td className="text-emerald-400">9 Languages + Free</td><td>Paid / English-only</td></tr>
                <tr><td className="py-1.5">Dynamic Industry UI</td><td className="text-emerald-400">6 Auto-Themes</td><td>Generic dashboard</td></tr>
                <tr><td className="py-1.5">Mall Directory + Indoor Nav</td><td className="text-emerald-400">Built-in + RouteX</td><td>Not available</td></tr>
                <tr><td className="py-1.5">Discovery + Checkout + BI</td><td className="text-emerald-400">1 Connected DB</td><td>Disconnected apps</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 5-Minute Hackathon Demo Flow */}
      <div className="rounded-2xl bg-slate-900 border border-sky-500/30 p-6 space-y-3">
        <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
          <PlayCircle className="w-5 h-5 text-sky-400" /> 5-Minute Hackathon Live Demonstration Flow
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
          {[
            ['1. Vision & Brand (45s)', 'Show Landing Page, Krishna founder spotlight, 9-language instant switcher & SaaS TAM/SAM/SOM.'],
            ['2. Dynamic Owner UI (60s)', 'Switch between Barber Shop (Black/Gold), Restaurant (Orange), and Electronics (Cyber Navy) dashboards.'],
            ['3. AI Studio (60s)', 'Generate a Hindi/Kannada campaign + download PNG poster + copy WhatsApp promo.'],
            ['4. Mall & RouteX (60s)', 'Open ABC Shopping Mall floor directory -> click Navigate with RouteX -> toggle Accessible Lift route.'],
            ['5. Checkout & BI (75s)', 'Add product to cart -> apply WELCOME10 -> complete PhonePe DEMO MODE -> view Admin & Chart.js BI report.'],
          ].map(([title, desc]) => (
            <div key={title} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-bold text-sky-300">{title}</div>
              <p className="text-slate-400 text-[11px]">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
