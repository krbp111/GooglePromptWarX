import React, { useEffect, useState } from 'react';
import { Navigation, QrCode, Accessibility, Footprints, Layers, Search, Info } from 'lucide-react';
import { Mall } from '../types';
import { apiRequest } from '../api/client';

interface RouteXPortalProps {
  initialMallId?: number | null;
  initialShopId?: number | null;
}

export const RouteXPortal: React.FC<RouteXPortalProps> = ({ initialMallId, initialShopId }) => {
  const [malls, setMalls] = useState<Mall[]>([]);
  const [mallId, setMallId] = useState<number>(initialMallId || 1);
  const [graphData, setGraphData] = useState<any>(null);
  const [fromNodeId, setFromNodeId] = useState<string>('QR-NORTH');
  const [toNodeId, setToNodeId] = useState<string>('');
  const [accessibleOnly, setAccessibleOnly] = useState<boolean>(false);
  const [viewFloor, setViewFloor] = useState<number>(0);
  const [routeResult, setRouteResult] = useState<any>(null);
  const [shopSearch, setShopSearch] = useState('');

  useEffect(() => {
    apiRequest<{ malls: Mall[] }>('/api/malls').then((res) => {
      setMalls(res.malls);
      if (initialMallId) {
        setMallId(initialMallId);
      } else if (res.malls.length > 0) {
        setMallId(res.malls[0].id);
      }
    });
  }, [initialMallId]);

  useEffect(() => {
    if (!mallId) return;
    apiRequest(`/api/routex/mall/${mallId}/graph`).then((data) => {
      setGraphData(data);
      const shops = data.shopNodes || [];
      if (initialShopId) {
        const match = shops.find((s: any) => s.shopId === initialShopId);
        if (match) {
          setToNodeId(match.id);
          return;
        }
      }
      if (shops.length > 0) {
        setToNodeId(shops[0].id);
      }
    });
  }, [mallId, initialShopId]);

  async function computeRoute(targetId?: string) {
    const dest = targetId || toNodeId;
    if (!mallId || !dest) return;
    const res = await apiRequest<{ route: any }>('/api/routex/navigate', {
      method: 'POST',
      body: JSON.stringify({ mallId, fromNodeId, toNodeId: dest, accessibleOnly }),
    });
    setRouteResult(res.route);
    setViewFloor(res.route.from.floor);
  }

  useEffect(() => {
    if (toNodeId && graphData) {
      computeRoute(toNodeId).catch(() => {});
    }
  }, [fromNodeId, toNodeId, accessibleOnly, mallId, Boolean(graphData)]);

  const floorNodes = (graphData?.nodes || []).filter((n: any) => n.floor === viewFloor);
  const pathNodeIdsOnFloor = (routeResult?.path || []).filter((n: any) => n.floor === viewFloor);
  const filteredShops = (graphData?.shopNodes || []).filter((s: any) =>
    s.label.toLowerCase().includes(shopSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-cyan-500/30 bg-gradient-to-r from-slate-950 via-cyan-950/50 to-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-bold">
            <Navigation className="w-3.5 h-3.5" />
            <span>Powered by RouteX – Future Integration</span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white mt-2">
            APP 4 • Indoor Mall Navigation Prototype
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            RouteX is a separately developed indoor/outdoor navigation project by Krishna. Below is the simulated floor map, QR checkpoint & graph-based pathfinding demo.
          </p>
        </div>

        <select
          value={mallId}
          onChange={(e) => setMallId(Number(e.target.value))}
          className="px-3.5 py-2 rounded-xl bg-slate-950 border border-cyan-500/40 text-xs font-bold text-white"
        >
          {malls.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </div>

      {/* Honest Prototype Notice */}
      <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong>Prototype Transparency:</strong> Full live phone sensor/BLE indoor positioning is planned for future RouteX integration. This prototype demonstrates multi-floor graph pathfinding, QR entrance checkpoints, accessible lift routing, and step-by-step guidance.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls & Turn-by-Turn */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <h2 className="font-display font-bold text-sm text-white">Route Planner</h2>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                <QrCode className="w-3.5 h-3.5 text-cyan-400" /> Starting Checkpoint / Shop
              </label>
              <select
                value={fromNodeId}
                onChange={(e) => setFromNodeId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="QR-NORTH">QR Checkpoint: North Mall Entrance (GF)</option>
                <option value="QR-SOUTH">QR Checkpoint: South Mall Entrance (GF)</option>
                {(graphData?.shopNodes || []).map((s: any) => (
                  <option key={s.id} value={s.id}>Shop: {s.label} (Floor {s.floor})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                <Search className="w-3.5 h-3.5 text-emerald-400" /> Destination Shop
              </label>
              <input
                placeholder="Filter shops..."
                value={shopSearch}
                onChange={(e) => setShopSearch(e.target.value)}
                className="w-full px-3 py-1.5 mb-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <select
                value={toNodeId}
                onChange={(e) => setToNodeId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {filteredShops.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.label} — Floor {s.floor === 0 ? 'Ground' : s.floor}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibleOnly}
                onChange={(e) => setAccessibleOnly(e.target.checked)}
                className="accent-cyan-400"
              />
              <Accessibility className="w-4 h-4 text-cyan-400" />
              <span>Accessible Route (Elevators / Lifts only)</span>
            </label>
          </div>

          {routeResult && (
            <div className="p-5 rounded-2xl bg-slate-900 border border-cyan-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Footprints className="w-4 h-4" /> Simulated Route Summary
                </span>
                <span className="text-xs font-bold text-white">
                  {routeResult.totalDistanceMeters}m • ~{routeResult.estimatedWalkSeconds}s
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {routeResult.steps.map((st: any, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setViewFloor(st.floor)}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs cursor-pointer"
                  >
                    <div className="flex justify-between text-[10px] text-cyan-400 font-bold mb-0.5">
                      <span>STEP {idx + 1} • FLOOR {st.floor === 0 ? 'GF' : `${st.floor}F`}</span>
                      <span>{st.distanceMeters}m</span>
                    </div>
                    <p className="text-slate-200">{st.instruction}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Interactive SVG Floor Map */}
        <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" /> Interactive Floor Map
            </h2>
            <div className="flex gap-1.5">
              {[0, 1, 2, 3].map((f) => {
                const hasRoute = routeResult?.path?.some((n: any) => n.floor === f);
                return (
                  <button
                    key={f}
                    onClick={() => setViewFloor(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 ${
                      viewFloor === f
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-950 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <span>{f === 0 ? 'Ground' : `${f}F`}</span>
                    {hasRoute && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3 overflow-x-auto">
            <svg viewBox="0 0 800 440" className="w-full min-w-[560px] h-auto">
              {/* Floor Outer Shell */}
              <rect x="20" y="20" width="760" height="400" rx="20" fill="#090F1E" stroke="#1E293B" strokeWidth="2" />
              {/* Main Horizontal Walkways */}
              <line x1="90" y1="220" x2="710" y2="220" stroke="#1E293B" strokeWidth="18" strokeLinecap="round" />
              <line x1="400" y1="110" x2="400" y2="330" stroke="#1E293B" strokeWidth="14" strokeLinecap="round" />

              {/* Highlighted Route Path on this Floor */}
              {pathNodeIdsOnFloor.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="6"
                  strokeDasharray="10 6"
                  strokeLinecap="round"
                  points={pathNodeIdsOnFloor.map((n: any) => `${n.x},${n.y}`).join(' ')}
                />
              )}

              {/* Nodes */}
              {floorNodes.map((n: any) => {
                const isStart = routeResult?.from?.id === n.id;
                const isEnd = routeResult?.to?.id === n.id;
                const onPath = routeResult?.path?.some((p: any) => p.id === n.id);

                let fill = '#334155';
                if (n.type === 'qr_entrance') fill = '#0EA5E9';
                if (n.type === 'lift') fill = '#10B981';
                if (n.type === 'stairs') fill = '#F59E0B';
                if (n.type === 'shop') fill = '#6366F1';
                if (isStart) fill = '#22D3EE';
                if (isEnd) fill = '#F43F5E';

                return (
                  <g key={n.id} onClick={() => n.type === 'shop' && setToNodeId(n.id)} className="cursor-pointer">
                    {n.type === 'shop' ? (
                      <rect
                        x={n.x - 58}
                        y={n.y - 24}
                        width="116"
                        height="48"
                        rx="10"
                        fill={isEnd ? '#881337' : '#0F172A'}
                        stroke={onPath ? '#22D3EE' : '#334155'}
                        strokeWidth={onPath ? 3 : 1.5}
                      />
                    ) : (
                      <circle cx={n.x} cy={n.y} r={isStart ? 14 : 10} fill={fill} stroke="#0F172A" strokeWidth="2" />
                    )}
                    <text
                      x={n.x}
                      y={n.type === 'shop' ? n.y + 4 : n.y - 16}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize={n.type === 'shop' ? '10' : '10'}
                      fontWeight="bold"
                    >
                      {n.type === 'shop' ? n.shopNumber : n.label.split(' ')[0]}
                    </text>
                    {n.type === 'shop' && (
                      <text x={n.x} y={n.y + 38} textAnchor="middle" fill="#94A3B8" fontSize="9">
                        {n.shopName.slice(0, 20)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap gap-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> QR Entrance</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Lift (Accessible)</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Stairs / Escalator</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Destination Shop</span>
            <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-cyan-400" /> RouteX Optimal Path</span>
          </div>
        </div>
      </div>
    </div>
  );
};
