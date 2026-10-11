import React, { useState, useEffect, useCallback } from 'react';
import HospitalLayout from './HospitalLayout';
import {
  PhoneCall,
  MessageSquare,
  AlertCircle,
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  Server,
  LifeBuoy,
  Zap,
  Phone,
  Clock,
} from 'lucide-react';

import { FAQ_KNOWLEDGE_BASE } from './data/helpData';

import CreateSupportTicketModal from './components/CreateSupportTicketModal';
import { TableSkeleton } from './components/ui/Skeleton';
import EmergencyCallModal from './components/EmergencyCallModal';
import { listMyTickets } from '../../api/support';

const STATUS_BADGE = {
  open: 'bg-amber-50 text-amber-700 border-amber-200',
  in_progress: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

// System-health-monitoring and an escalation-contact directory still have
// no backend — no infra-telemetry model, no per-hospital contact
// directory. Those two tabs keep their honest "not available yet" state.
// The ticket queue below is real (Phase 2 support-ticket system).
export default function HospitalHelp() {
  const [activeTab, setActiveTab] = useState('knowledgeBase');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState(0);

  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState(null);

  const loadTickets = useCallback(() => {
    setTicketsLoading(true);
    setTicketsError(null);
    listMyTickets()
      .then((res) => setTickets(res.tickets || []))
      .catch((err) => {
        setTicketsError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setTickets([]);
      })
      .finally(() => setTicketsLoading(false));
  }, []);

  useEffect(() => {
    if (activeTab === 'tickets') loadTickets();
  }, [activeTab, loadTickets]);

  // Modals
  const [createTicketOpen, setCreateTicketOpen] = useState(false);
  const [emergencyCallOpen, setEmergencyCallOpen] = useState(false);

  return (
    <HospitalLayout activeTitle="Help & Operations Support">
      <div className="space-y-6 pb-12">
        
        {/* ── 1. Top Header & Escalation Toolbar ── */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-200 shadow-xs">
                <LifeBuoy className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Help &amp; Hospital Operations Support
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                <Zap className="h-3 w-3 text-emerald-600" />
                Dedicated SLA: &lt; 5 Mins
              </span>
            </div>
            <p className="text-xs text-slate-500">
              24x7 Zoheaca Enterprise Technical Desk, EMR clinical guides, billing manuals &amp; live escalation hotlines.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <button
              onClick={() => setEmergencyCallOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold shadow-xs transition"
            >
              <PhoneCall className="h-3.5 w-3.5 text-rose-600" />
              <span>24x7 Emergency Hotline</span>
            </button>

            <button
              onClick={() => setCreateTicketOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-sm hover:shadow-md transition active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>Open Support Ticket</span>
            </button>
          </div>
        </div>

        {/* ── 2. Support Health — honest state, no ticketing backend yet ── */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <AlertCircle className="h-4 w-4" />
          </div>
          <p className="text-xs text-slate-500">
            Support SLA metrics, live infrastructure health, and account-manager details aren't tracked yet — there's no ticketing or telemetry backend behind this page. Use the Knowledge Base below, or call the emergency hotline for anything urgent.
          </p>
        </div>

        {/* ── 3. Multi-Domain Navigation Tabs ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'knowledgeBase', label: '📚 Knowledge Base & SOP Manuals' },
              { id: 'tickets', label: '🎫 Active Support Tickets' },
              { id: 'systemHealth', label: '💻 Live System Health & API Gateways' },
              { id: 'escalation', label: '📞 Direct Escalation Directory' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-[#0FA87A] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab 1: Knowledge Base & FAQs ── */}
        {activeTab === 'knowledgeBase' && (
          <div className="space-y-4">
            
            {/* Search FAQ */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hospital operational manuals, billing workflows, TPA pre-auth, or EMR guides..."
                className="w-full text-xs text-slate-900 focus:outline-none placeholder:text-slate-400"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 text-xs">
                  Clear
                </button>
              )}
            </div>

            {/* FAQ Accordions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FAQ_KNOWLEDGE_BASE.map((cat, catIdx) => (
                <div key={catIdx} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <h3 className="font-bold text-slate-900 text-sm">{cat.category}</h3>
                  </div>

                  <div className="space-y-2.5">
                    {cat.questions.map((faq, qIdx) => {
                      const isExpanded = expandedFaq === `${catIdx}-${qIdx}`;
                      return (
                        <div
                          key={qIdx}
                          className="border border-slate-200 rounded-xl overflow-hidden text-xs transition"
                        >
                          <button
                            onClick={() => setExpandedFaq(isExpanded ? null : `${catIdx}-${qIdx}`)}
                            className="w-full p-3 bg-slate-50/70 hover:bg-slate-50 flex items-center justify-between text-left font-bold text-slate-800 gap-2"
                          >
                            <span>{faq.q}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="p-3 bg-white text-slate-600 leading-relaxed border-t border-slate-100">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Tab 2: Active Support Tickets — real, Phase 2 ── */}
        {activeTab === 'tickets' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {ticketsLoading ? (
              <TableSkeleton rows={3} cols={3} />
            ) : ticketsError ? (
              <div className="p-8 flex flex-col items-center text-center gap-2">
                <AlertCircle className="h-8 w-8 text-rose-300" />
                <p className="text-xs text-rose-600">{ticketsError}</p>
                <button onClick={loadTickets} className="text-xs font-bold text-[#0FA87A] hover:underline">Retry</button>
              </div>
            ) : tickets.length === 0 ? (
              <div className="p-8 flex flex-col items-center text-center gap-3">
                <MessageSquare className="h-10 w-10 text-slate-300" />
                <h3 className="text-sm font-bold text-slate-900">No tickets yet</h3>
                <p className="text-xs text-slate-500 max-w-md">Your hospital hasn't raised any support tickets with Zoheaca yet.</p>
                <button
                  onClick={() => setCreateTicketOpen(true)}
                  className="mt-1 flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Open a ticket</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <div key={t._id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{t.subject}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <Clock className="h-3 w-3" /> {new Date(t.createdAt).toLocaleDateString()} · {t.category}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize ${STATUS_BADGE[t.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {t.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab 3: System Health — no telemetry backend yet ── */}
        {activeTab === 'systemHealth' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-8 flex flex-col items-center text-center gap-3">
            <Server className="h-10 w-10 text-slate-300" />
            <h3 className="text-sm font-bold text-slate-900">Not available yet</h3>
            <p className="text-xs text-slate-500 max-w-md">
              Live infrastructure and API-gateway health isn't monitored yet — there's no telemetry source to show real status from.
            </p>
          </div>
        )}

        {/* ── Tab 4: Direct Escalation Directory — no contact directory yet ── */}
        {activeTab === 'escalation' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-8 flex flex-col items-center text-center gap-3">
            <Phone className="h-10 w-10 text-slate-300" />
            <h3 className="text-sm font-bold text-slate-900">Not available yet</h3>
            <p className="text-xs text-slate-500 max-w-md">
              A per-hospital escalation contact directory hasn't been set up in the system yet. For anything urgent, use the emergency hotline above.
            </p>
          </div>
        )}

      </div>

      {/* ── Modals ── */}
      <CreateSupportTicketModal
        isOpen={createTicketOpen}
        onClose={() => setCreateTicketOpen(false)}
        onCreated={() => { setActiveTab('tickets'); loadTickets(); }}
      />

      <EmergencyCallModal
        isOpen={emergencyCallOpen}
        onClose={() => setEmergencyCallOpen(false)}
      />

    </HospitalLayout>
  );
}
