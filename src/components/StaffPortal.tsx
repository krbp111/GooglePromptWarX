import React, { useEffect, useState } from 'react';
import { Users, CheckSquare, MessageCircle, Calendar, Clock, Activity, Plus } from 'lucide-react';
import { User } from '../types';
import { apiRequest } from '../api/client';

interface StaffPortalProps {
  user: User | null;
  onOpenAuth: () => void;
}

export const StaffPortal: React.FC<StaffPortalProps> = ({ user, onOpenAuth }) => {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [replyMap, setReplyMap] = useState<Record<number, string>>({});

  async function loadWorkspace() {
    if (!user || !['staff', 'business_owner', 'platform_admin'].includes(user.role)) return;
    try {
      const res = await apiRequest('/api/staff/workspace');
      setData(res);
      setError('');
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadWorkspace();
  }, [user?.id, user?.role]);

  if (!user || !['staff', 'business_owner', 'platform_admin'].includes(user.role)) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-4">
        <Users className="w-10 h-10 text-indigo-400 mx-auto" />
        <h2 className="font-display text-2xl font-bold text-white">APP 6 • Staff & Employee Portal</h2>
        <p className="text-sm text-slate-400 max-w-lg mx-auto">
          Sign in with the <strong>Staff Member</strong> demo account (<code className="text-sky-300">staff@veyorak.demo</code>), Business Owner, or Admin to manage daily tasks, shifts, appointments, orders, and customer enquiries.
        </p>
        <button
          onClick={onOpenAuth}
          className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-sm cursor-pointer"
        >
          Sign In as Staff Member
        </button>
      </div>
    );
  }

  async function handleTaskStatus(id: number, status: string) {
    await apiRequest(`/api/staff/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadWorkspace();
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const bizId = data?.staff?.[0]?.business_id || 1;
    await apiRequest('/api/staff/tasks', {
      method: 'POST',
      body: JSON.stringify({ business_id: bizId, title: newTaskTitle, priority: 'medium' }),
    });
    setNewTaskTitle('');
    loadWorkspace();
  }

  async function handleEnquiryReply(id: number) {
    const reply = replyMap[id];
    if (!reply?.trim()) return;
    await apiRequest(`/api/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ reply, status: 'resolved' }),
    });
    loadWorkspace();
  }

  async function handleOrderProgress(id: number, order_status: string) {
    await apiRequest(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ order_status }),
    });
    loadWorkspace();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 p-6">
        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
          APP 6 • Staff Operations & Role Permissions
        </span>
        <h1 className="font-display text-2xl font-extrabold text-white mt-1">
          Welcome, {user.name}
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          Manage daily store tasks, employee shifts, customer enquiries, bookings, and order fulfillment.
        </p>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-300 text-xs">{error}</div>}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Staff Profiles & Shifts */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" /> Employee Profiles & Shifts
              </h2>
              {data.staff.map((s: any) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-xs text-white">{s.name}</div>
                  <div className="text-[11px] text-indigo-300">{s.role_title} • {s.business_name}</div>
                  <div className="text-[11px] text-slate-400">Shift: {s.shift_schedule}</div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {JSON.parse(s.permissions_json || '[]').map((perm: string) => (
                      <span key={perm} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Activity Log */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-2.5">
              <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" /> Recent Activity Records
              </h2>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {data.logs.slice(0, 8).map((l: any) => (
                  <div key={l.id} className="text-[11px] p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="font-semibold text-sky-400">{l.action}</span> — <span className="text-slate-300">{l.details}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daily Tasks & Enquiries */}
          <div className="lg:col-span-8 space-y-5">
            {/* Daily Tasks */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-emerald-400" /> Daily Store Tasks
                </h2>
                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input
                    placeholder="Add task..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>
              </div>
              <div className="space-y-2">
                {data.tasks.map((t: any) => (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white">{t.title}</div>
                      <div className="text-[11px] text-slate-400">{t.business_name} • Due {t.due_date}</div>
                    </div>
                    <select
                      value={t.status}
                      onChange={(e) => handleTaskStatus(t.id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white cursor-pointer"
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Customer Enquiries */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-sky-400" /> Customer Enquiries
              </h2>
              {data.enquiries.map((eq: any) => (
                <div key={eq.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">{eq.customer_name} ({eq.business_name})</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${eq.status === 'resolved' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {eq.status}
                    </span>
                  </div>
                  <p className="text-slate-300">{eq.message}</p>
                  {eq.reply ? (
                    <div className="p-2 rounded bg-slate-900 text-emerald-300">Reply: {eq.reply}</div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        placeholder="Write reply to customer..."
                        value={replyMap[eq.id] || ''}
                        onChange={(e) => setReplyMap({ ...replyMap, [eq.id]: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                      <button
                        onClick={() => handleEnquiryReply(eq.id)}
                        className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Orders & Appointments Queue */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-400" /> Active Orders & Appointments
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.orders.map((o: any) => (
                  <div key={o.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-white">{o.order_number}</div>
                      <div className="text-slate-400">{o.customer_name} • {o.payment_status}</div>
                    </div>
                    <select
                      value={o.order_status}
                      onChange={(e) => handleOrderProgress(o.id, e.target.value)}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      <option value="PLACED">PLACED</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="PREPARING">PREPARING</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
