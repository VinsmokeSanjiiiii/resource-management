import { useState, useMemo } from 'react';
import { 
  Package, MapPin, Clock, Shield, BarChart3, Users, Settings, 
  Plus, Search, CheckCircle2, AlertTriangle, ArrowRight, 
  Play, FileText, Download, RefreshCw 
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { useChronicleStore, type AuditEvent, type Resource } from './store';

function App() {
  const {
    resources,
    events,
    locations,
    currentView,
    selectedResourceId,
    selectedEventId,
    searchQuery,
    auditFilters,
    setCurrentView,
    setSelectedResource,
    setSelectedEvent,
    setSearchQuery,
    updateAuditFilters,
    performAction,
    verifyIntegrity,
    getResourceEvents,
    addResource,
  } = useChronicleStore();

  const [showResourceModal, setShowResourceModal] = useState(false);
  const [showEventDrawer, setShowEventDrawer] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedActionResource, setSelectedActionResource] = useState<Resource | null>(null);
  const [newResourceForm, setNewResourceForm] = useState({
    id: 'res_' + Math.random().toString(36).substring(2, 9),
    name: '',
    type: 'Asset' as const,
    serialNumber: '',
    location: '',
    quantity: 1,
    unit: 'ea',
    condition: 'Good' as const,
    owner: 'Operations',
    riskLevel: 'Low' as const,
  });
  const [actionForm, setActionForm] = useState({
    eventType: 'CheckedOut' as any,
    reason: '',
    reasonCode: 'FIELD_USE',
    changes: {} as any,
  });
  const [asOfDate, setAsOfDate] = useState('');

  const filteredResources = useMemo(() => {
    return resources.filter(resource => {
      const matchesSearch = searchQuery === '' || 
        resource.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        resource.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        resource.location.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [resources, searchQuery]);

  const filteredEvents = useMemo(() => {
    let result = [...events];
    
    if (auditFilters.eventType) {
      result = result.filter(e => e.eventType === auditFilters.eventType);
    }
    if (auditFilters.actor) {
      result = result.filter(e => e.actorName.toLowerCase().includes(auditFilters.actor.toLowerCase()));
    }
    if (auditFilters.dateFrom) {
      result = result.filter(e => e.timestamp >= auditFilters.dateFrom);
    }
    if (searchQuery) {
      result = result.filter(e => 
        e.reason.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.actorName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    return result.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [events, auditFilters, searchQuery]);

  const selectedResource = resources.find(r => r.id === selectedResourceId) || null;
  const resourceEvents = selectedResourceId ? getResourceEvents(selectedResourceId) : [];
  const selectedEvent = events.find(e => e.id === selectedEventId) || null;

  const metrics = {
    totalResources: resources.length,
    totalEvents: events.length,
    pendingApprovals: 3,
    integrityScore: 99.8,
  };

  const movementData = [
    { month: 'Jan', movements: 12, checks: 19 },
    { month: 'Feb', movements: 19, checks: 24 },
    { month: 'Mar', movements: 8, checks: 31 },
    { month: 'Apr', movements: 25, checks: 14 },
  ];

  const typeData = [
    { name: 'Assets', value: 42, color: '#4F46E5' },
    { name: 'Consumables', value: 31, color: '#22C55E' },
    { name: 'Tools', value: 18, color: '#F59E0B' },
  ];

  const handlePerformAction = () => {
    if (!selectedActionResource) return;
    
    performAction({
      resourceId: selectedActionResource.id,
      eventType: actionForm.eventType,
      reason: actionForm.reason || 'Demo operation performed via UI',
      reasonCode: actionForm.reasonCode,
      changes: actionForm.changes || { status: actionForm.eventType === 'CheckedOut' ? 'CheckedOut' : 'Available' }
    });
    
    toast.success(`Event emitted: ${actionForm.eventType}`, {
      description: `Resource updated. New hash generated and chained.`,
      action: {
        label: "View Event",
        onClick: () => {
          const latestEvent = events[events.length - 1];
          if (latestEvent) {
            setSelectedEvent(latestEvent.id);
            setShowEventDrawer(true);
          }
        }
      }
    });
    
    setShowActionModal(false);
    setActionForm({
      eventType: 'CheckedOut',
      reason: '',
      reasonCode: 'FIELD_USE',
      changes: {}
    });
    setSelectedActionResource(null);
  };

  const handleAddResource = () => {
    if (!newResourceForm.name || !newResourceForm.serialNumber) {
      toast.error("Name and serial number are required");
      return;
    }
    
    addResource({
      id: newResourceForm.id,
      name: newResourceForm.name,
      type: newResourceForm.type,
      serialNumber: newResourceForm.serialNumber,
      location: newResourceForm.location || 'HQ Lab A3',
      status: 'Available',
      quantity: newResourceForm.quantity,
      unit: newResourceForm.unit,
      condition: newResourceForm.condition,
      owner: newResourceForm.owner,
      riskLevel: newResourceForm.riskLevel,
      customFields: { addedOn: new Date().toISOString() }
    });
    
    toast.success("Resource created", {
      description: "New immutable event recorded in the audit store.",
    });
    
    setShowResourceModal(false);
    setNewResourceForm({
      id: 'res_' + Math.random().toString(36).substring(2, 9),
      name: '',
      type: 'Asset',
      serialNumber: '',
      location: '',
      quantity: 1,
      unit: 'ea',
      condition: 'Good',
      owner: 'Operations',
      riskLevel: 'Low',
    });
  };

  const runIntegrityCheck = () => {
    const result = verifyIntegrity();
    if (result.valid) {
      toast.success("Integrity Verified", {
        description: result.message,
      });
    } else {
      toast.error("Integrity Alert", {
        description: result.message,
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Available': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300';
      case 'CheckedOut': return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300';
      case 'Reserved': return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
      case 'Maintenance': return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300';
      case 'Disposed': return 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  const getRiskColor = (risk: string) => {
    if (risk === 'High') return 'text-red-500';
    if (risk === 'Medium') return 'text-amber-500';
    return 'text-emerald-500';
  };

  const EventDetail = ({ event }: { event: AuditEvent }) => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-xs text-slate-500">EVENT ID</div>
          <div className="font-mono text-sm">{event.id}</div>
        </div>
        <div className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 text-xs font-medium">
          v{event.version}
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="text-slate-500 text-xs">ACTOR</div>
          <div className="font-medium">{event.actorName}</div>
        </div>
        <div>
          <div className="text-slate-500 text-xs">TIMESTAMP (UTC)</div>
          <div className="font-medium font-mono text-xs">{format(new Date(event.timestamp), 'yyyy-MM-dd HH:mm:ss')}</div>
        </div>
        <div>
          <div className="text-slate-500 text-xs">REASON</div>
          <div>{event.reason}</div>
        </div>
        <div>
          <div className="text-slate-500 text-xs">REASON CODE</div>
          <div className="font-mono">{event.reasonCode}</div>
        </div>
      </div>

      <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4 bg-slate-50 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-emerald-500" />
          <span className="text-xs uppercase tracking-widest font-mono text-slate-500">Tamper-evident Chain</span>
        </div>
        <div className="font-mono text-[10px] break-all bg-white dark:bg-slate-950 p-3 rounded border border-slate-200 dark:border-slate-800">
          HASH: {event.hash}<br />
          PREV: {event.previousHash}
        </div>
        <div className="mt-4 text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" /> Chain links verified. This event cannot be altered.
        </div>
      </div>

      <div>
        <div className="text-xs uppercase text-slate-500 mb-2 tracking-widest">STATE TRANSITION</div>
        <div className="grid grid-cols-2 gap-4">
          <div className="border border-slate-200 dark:border-rose-900/30 rounded-2xl p-4 bg-white dark:bg-slate-900">
            <div className="text-rose-500 text-xs mb-2 font-medium">BEFORE</div>
            <pre className="text-[10px] font-mono overflow-auto max-h-64 text-slate-600 dark:text-slate-400">
              {JSON.stringify(event.before, null, 2)}
            </pre>
          </div>
          <div className="border border-slate-200 dark:border-emerald-900/30 rounded-2xl p-4 bg-white dark:bg-slate-900">
            <div className="text-emerald-500 text-xs mb-2 font-medium">AFTER</div>
            <pre className="text-[10px] font-mono overflow-auto max-h-64 text-slate-600 dark:text-slate-400">
              {JSON.stringify(event.after, null, 2)}
            </pre>
          </div>
        </div>
      </div>

      {event.metadata && Object.keys(event.metadata).length > 0 && (
        <div>
          <div className="text-xs uppercase text-slate-500 mb-2 tracking-widest">METADATA</div>
          <pre className="text-xs bg-slate-900 text-slate-300 p-4 rounded-2xl font-mono overflow-auto">
            {JSON.stringify(event.metadata, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div className="space-y-8">
            {/* Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6"
              >
                <div className="flex justify-between">
                  <div>
                    <div className="text-sm text-slate-500">Resources</div>
                    <div className="text-5xl font-semibold tabular-nums mt-1">{metrics.totalResources}</div>
                  </div>
                  <Package className="w-10 h-10 text-indigo-500" />
                </div>
                <div className="text-xs text-emerald-500 mt-6 flex items-center gap-1">
                  <span className="inline-block w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  ALL IN SYNC
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6"
              >
                <div className="flex justify-between">
                  <div>
                    <div className="text-sm text-slate-500">Audit Events</div>
                    <div className="text-5xl font-semibold tabular-nums mt-1">{metrics.totalEvents}</div>
                  </div>
                  <Clock className="w-10 h-10 text-violet-500" />
                </div>
                <div className="mt-6 text-xs flex items-center gap-1.5 text-slate-400">
                  Last event • {format(new Date(events[events.length-1]?.timestamp || ''), 'MMM dd HH:mm')}
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 relative overflow-hidden"
              >
                <div className="flex justify-between">
                  <div>
                    <div className="text-sm text-slate-500">Pending Approvals</div>
                    <div className="text-5xl font-semibold tabular-nums mt-1 text-amber-500">{metrics.pendingApprovals}</div>
                  </div>
                  <Users className="w-10 h-10 text-amber-500" />
                </div>
                <button 
                  onClick={() => setCurrentView('approvals')}
                  className="mt-6 text-xs px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl flex items-center gap-2 transition-colors"
                >
                  REVIEW QUEUE <ArrowRight className="w-3 h-3" />
                </button>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 cursor-pointer"
                onClick={runIntegrityCheck}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-sm text-slate-500">Integrity Score</div>
                    <div className="text-5xl font-semibold tabular-nums mt-1 text-emerald-500">{metrics.integrityScore}<span className="text-2xl">%</span></div>
                  </div>
                  <Shield className="w-10 h-10 text-emerald-500" />
                </div>
                <div className="text-xs text-emerald-600 mt-8">Click to run full chain verification</div>
              </motion.div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recent Activity */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Recent Immutable Events
                  </div>
                  <button 
                    onClick={() => setCurrentView('audit')}
                    className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    FULL AUDIT LOG <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                
                <div className="space-y-4 max-h-[380px] overflow-auto pr-2">
                  {events.slice(0, 6).map((event, index) => (
                    <div 
                      key={event.id}
                      onClick={() => {
                        setSelectedEvent(event.id);
                        setShowEventDrawer(true);
                      }}
                      className="flex gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-2xl cursor-pointer border border-transparent hover:border-slate-200 transition-all group"
                    >
                      <div className="w-8 h-8 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                        {index % 3 === 0 ? <Package className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="font-medium text-sm">{event.eventType}</div>
                          <div className="text-xs font-mono text-slate-400 group-hover:text-slate-500">{format(new Date(event.timestamp), 'MMM dd, HH:mm')}</div>
                        </div>
                        <div className="text-xs text-slate-500 line-clamp-1">{event.reason}</div>
                        <div className="text-[10px] text-slate-400 mt-2.5 font-mono">{event.actorName} • {event.hash.substring(0, 9)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Charts */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 h-full">
                  <div className="flex justify-between mb-5">
                    <div className="font-semibold">Movement Trends</div>
                    <div className="text-xs px-3 py-1 rounded-3xl bg-slate-100 dark:bg-slate-800">LAST 4 MONTHS</div>
                  </div>
                  <ResponsiveContainer width="100%" height={210}>
                    <LineChart data={movementData}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#334155" />
                      <XAxis dataKey="month" stroke="#64748B" fontSize={11} />
                      <YAxis stroke="#64748B" fontSize={11} />
                      <Tooltip />
                      <Line type="natural" dataKey="movements" stroke="#4F46E5" strokeWidth={3} dot={{ fill: '#4F46E5', r: 4 }} />
                      <Line type="natural" dataKey="checks" stroke="#22C55E" strokeWidth={2} strokeDasharray="3 2" dot={{ fill: '#22C55E', r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
                  <div className="font-semibold mb-5">Resource Distribution</div>
                  <div className="flex justify-center">
                    <ResponsiveContainer width="100%" height={170}>
                      <PieChart>
                        <Pie
                          data={typeData}
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={78}
                          dataKey="value"
                        >
                          {typeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-6 text-xs mt-1">
                    {typeData.map((entry, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: entry.color}}></div>
                        <span>{entry.name}</span>
                        <span className="font-mono text-slate-400">({entry.value})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Indicators */}
            <div>
              <div className="font-semibold mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" /> Attention Required
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {resources.filter(r => r.riskLevel !== 'Low').map(resource => (
                  <div key={resource.id} className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-3xl p-5 flex gap-4 items-center">
                    <div className="flex-1">
                      <div className="font-medium">{resource.name}</div>
                      <div className="text-xs text-slate-500">{resource.serialNumber} • {resource.location}</div>
                    </div>
                    <div className={`text-xs px-4 py-2 rounded-3xl ${getRiskColor(resource.riskLevel)} border border-current/30`}>
                      {resource.riskLevel} RISK
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'resources':
        return (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-semibold tracking-tighter">Resource Catalog</h1>
                <p className="text-slate-500">Live view derived from the immutable event log</p>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, serial..."
                    className="pl-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-indigo-400 w-80 rounded-3xl py-2.5 text-sm outline-none"
                  />
                </div>
                
                <button 
                  onClick={() => setShowResourceModal(true)}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 transition-colors text-white text-sm px-6 h-11 rounded-3xl"
                >
                  <Plus className="w-4 h-4" /> NEW RESOURCE
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="px-8 py-5 text-left text-xs font-medium text-slate-500">RESOURCE</th>
                    <th className="px-4 py-5 text-left text-xs font-medium text-slate-500">TYPE</th>
                    <th className="px-4 py-5 text-left text-xs font-medium text-slate-500">SERIAL</th>
                    <th className="px-4 py-5 text-left text-xs font-medium text-slate-500">LOCATION</th>
                    <th className="px-4 py-5 text-left text-xs font-medium text-slate-500">STATUS</th>
                    <th className="px-4 py-5 text-left text-xs font-medium text-slate-500">QTY</th>
                    <th className="px-4 py-5 text-left text-xs font-medium text-slate-500">LAST EVENT</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredResources.map((resource) => (
                    <tr 
                      key={resource.id}
                      onClick={() => setSelectedResource(resource.id)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer group"
                    >
                      <td className="px-8 py-5">
                        <div className="font-medium">{resource.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{resource.id}</div>
                      </td>
                      <td className="px-4 py-5">
                        <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-medium">
                          {resource.type}
                        </span>
                      </td>
                      <td className="px-4 py-5 font-mono text-xs text-slate-500">{resource.serialNumber}</td>
                      <td className="px-4 py-5 text-sm text-slate-600 dark:text-slate-400">{resource.location}</td>
                      <td className="px-4 py-5">
                        <span className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-medium ${getStatusColor(resource.status)}`}>
                          {resource.status}
                        </span>
                      </td>
                      <td className="px-4 py-5 text-sm tabular-nums">{resource.quantity} <span className="text-xs text-slate-400">{resource.unit}</span></td>
                      <td className="px-4 py-5">
                        <div className="text-xs">{resource.lastEvent}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{format(new Date(resource.lastEventTime), 'MMM dd')}</div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedActionResource(resource);
                            setShowActionModal(true);
                          }}
                          className="opacity-0 group-hover:opacity-100 px-4 py-2 text-xs border border-slate-300 dark:border-slate-700 hover:border-indigo-400 rounded-3xl transition-all"
                        >
                          ACT
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'audit':
        return (
          <div className="space-y-8">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-3xl font-semibold tracking-tighter">Immutable Audit Trail</h1>
                <p className="text-slate-500 mt-1">Complete chronological history • All changes are permanent</p>
              </div>
              
              <button 
                onClick={runIntegrityCheck}
                className="flex items-center gap-2 px-5 h-9 text-sm border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-700 rounded-3xl"
              >
                <Shield className="w-4 h-4" /> VERIFY CHAIN
              </button>
            </div>

            <div className="flex gap-3">
              <select 
                value={auditFilters.eventType}
                onChange={(e) => updateAuditFilters({ eventType: e.target.value })}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl px-5 h-10 text-sm"
              >
                <option value="">All Event Types</option>
                <option value="ResourceCreated">ResourceCreated</option>
                <option value="CheckedOut">CheckedOut</option>
                <option value="CheckedIn">CheckedIn</option>
                <option value="MaintenancePerformed">MaintenancePerformed</option>
                <option value="Adjusted">Adjusted</option>
                <option value="Transferred">Transferred</option>
              </select>
              
              <input 
                type="text" 
                placeholder="Filter by actor..." 
                value={auditFilters.actor}
                onChange={(e) => updateAuditFilters({ actor: e.target.value })}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl px-5 h-10 text-sm w-64"
              />
              
              <button 
                onClick={() => {
                  updateAuditFilters({ eventType: '', actor: '' });
                  setSearchQuery('');
                }}
                className="text-xs text-slate-400 hover:text-slate-600 px-4"
              >
                CLEAR FILTERS
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-100 dark:border-slate-700">
              {filteredEvents.map((event, idx) => (
                <div 
                  key={event.id} 
                  onClick={() => {
                    setSelectedEvent(event.id);
                    setShowEventDrawer(true);
                  }}
                  className={`px-8 py-6 flex items-center gap-6 border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer ${idx === 0 ? 'bg-indigo-50/60 dark:bg-indigo-950/30' : ''}`}
                >
                  <div className="w-28 font-mono text-xs text-slate-400 shrink-0">
                    {format(new Date(event.timestamp), 'MMM dd yyyy')}<br />
                    <span className="text-[10px]">{format(new Date(event.timestamp), 'HH:mm:ss')}</span>
                  </div>
                  
                  <div className="w-36">
                    <div className="inline px-4 py-1 text-xs rounded-3xl bg-white shadow-sm border dark:bg-slate-900 dark:border-slate-700">
                      {event.eventType}
                    </div>
                  </div>
                  
                  <div className="flex-1">
                    <div className="font-medium text-sm leading-tight">{event.reason}</div>
                    <div className="text-xs text-slate-500 mt-1">{event.actorName}</div>
                  </div>
                  
                  <div className="font-mono text-xs text-right text-slate-400 shrink-0">
                    {event.hash.substring(0, 13)}...
                  </div>
                  
                  <div>
                    <ArrowRight className="w-4 h-4 text-slate-300" />
                  </div>
                </div>
              ))}
            </div>
            
            {filteredEvents.length === 0 && (
              <div className="h-80 flex items-center justify-center text-slate-400">No matching events</div>
            )}
            
            <div className="text-center text-xs text-slate-400 pt-4">
              The event store is append-only. {events.length} total domain events recorded.
            </div>
          </div>
        );

      case 'locations':
        return (
          <div>
            <h1 className="text-3xl font-semibold tracking-tighter mb-2">Location Hierarchy</h1>
            <p className="text-slate-500 mb-8">Physical and logical containment with capacity tracking</p>
            
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-100 dark:border-slate-700">
              <div className="space-y-8">
                {locations.map(loc => (
                  <div key={loc.id} className="flex items-center gap-6">
                    <div className="w-9 h-9 bg-indigo-100 dark:bg-indigo-900 rounded-2xl flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold">{loc.name}</div>
                      <div className="text-xs uppercase tracking-widest text-slate-400">{loc.type}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm tabular-nums">{loc.currentOccupancy} <span className="text-xs text-slate-400">items</span></div>
                      {loc.capacity && <div className="text-xs text-slate-400">of {loc.capacity} capacity</div>}
                    </div>
                    <div className="w-24 h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-r-full" style={{width: `${Math.min(loc.currentOccupancy / 2, 100)}%`}}></div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-12 border-t border-dashed pt-8">
                <div className="text-xs text-slate-400 mb-4">SUGGESTED NEXT ACTION</div>
                <button className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 rounded-3xl px-8 py-6 text-left w-full flex items-center justify-between group">
                  <div>
                    <div className="font-medium">Register new storage location</div>
                    <div className="text-xs text-slate-500">This will create a LocationRegistered event</div>
                  </div>
                  <div className="text-indigo-400 group-hover:translate-x-1 transition">→</div>
                </button>
              </div>
            </div>
          </div>
        );

      case 'approvals':
        return (
          <div className="max-w-3xl mx-auto">
            <div className="mb-10">
              <h1 className="text-3xl font-semibold tracking-tighter">Approval Queue</h1>
              <p className="text-slate-500">3 pending requests requiring elevated permissions</p>
            </div>
            
            <div className="space-y-4">
              {[
                { id: 1, resource: "Fluke Multimeter", action: "Transfer to Denver Site", requestedBy: "Bob Ramirez", time: "14m ago" },
                { id: 2, resource: "High Value Inspection Drone", action: "Maintenance - External Vendor", requestedBy: "Carol Patel", time: "3h ago" },
                { id: 3, resource: "Consumable Reorder (Nitrile Gloves)", action: "Bulk Adjustment", requestedBy: "Alice Chen", time: "Yesterday" },
              ].map(item => (
                <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl p-7 flex justify-between items-center">
                  <div>
                    <div className="font-medium">{item.resource}</div>
                    <div className="text-sm text-slate-500 mt-1">{item.action}</div>
                    <div className="flex items-center gap-3 text-xs mt-4">
                      <div className="px-4 py-1 bg-slate-100 dark:bg-slate-800 rounded-3xl">Requested by {item.requestedBy}</div>
                      <div className="text-slate-400">{item.time}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => toast("Approval recorded as new event", { description: "Compensating ApprovalGranted event appended" })}
                      className="bg-emerald-600 text-white px-9 py-3.5 rounded-3xl text-sm hover:bg-emerald-700 transition"
                    >
                      APPROVE
                    </button>
                    <button className="text-xs border px-6 py-3.5 rounded-3xl border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">REJECT</button>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-12 text-xs text-center text-slate-400">
              All approvals are recorded with full evidence and actor context in the event store
            </div>
          </div>
        );

      case 'reports':
        return (
          <div>
            <h1 className="text-3xl font-semibold tracking-tighter mb-8">Analytics &amp; Compliance Reports</h1>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
                <div className="uppercase text-xs tracking-[0.125em] text-slate-500 mb-3">SHRINKAGE ANALYSIS</div>
                <div className="text-6xl font-semibold text-red-500 tracking-tighter mb-1">−53</div>
                <div className="text-sm">Nitrile gloves unaccounted for during last count</div>
                <div className="h-2 bg-red-100 dark:bg-red-950 mt-8 rounded">
                  <div className="bg-red-500 h-2 w-2/5 rounded"></div>
                </div>
                <div className="flex justify-between text-xs text-slate-400 mt-2">
                  <div>EXPECTED</div>
                  <div>PHYSICAL COUNT</div>
                </div>
              </div>
              
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 flex flex-col">
                <div>
                  <div className="uppercase text-xs tracking-[0.125em] text-slate-500 mb-1">OVERDUE CHECKOUTS</div>
                  <div className="text-6xl font-semibold tabular-nums">4</div>
                </div>
                <div className="mt-auto pt-8 border-t text-xs space-y-4">
                  <div className="flex justify-between items-center">
                    <div>Fluke Multimeter</div>
                    <div className="font-mono text-rose-400">18 days late</div>
                  </div>
                  <div className="flex justify-between items-center">
                    <div>Thermal Imager</div>
                    <div className="font-mono text-rose-400">41 days late</div>
                  </div>
                </div>
                <button className="mt-8 w-full py-4 border border-slate-300 dark:border-slate-600 rounded-3xl text-sm">EXPORT COMPLIANCE PACKAGE</button>
              </div>
            </div>
            
            <div className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="font-medium">What changed since last audit (March 12)</div>
                <button className="text-xs flex items-center gap-2 text-indigo-500">
                  <Download className="w-3.5 h-3.5" /> DOWNLOAD PDF
                </button>
              </div>
              <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 space-y-6">
                <div className="flex gap-5">
                  <div className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-600 flex items-center justify-center text-[13px]">3</div>
                  <div>New resources catalogued. 1 transfer completed. 2 maintenance records. No disposals.</div>
                </div>
                <div className="pl-9 text-xs text-slate-400">All changes linked to authenticated actors and contain full context, evidence attachments and approval signatures where required.</div>
              </div>
            </div>
          </div>
        );

      default:
        return <div className="p-12 text-center text-slate-400">View not implemented yet in this demo</div>;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col">
        <div className="px-8 pt-10 pb-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-white rounded flex items-center justify-center">
              <span className="text-slate-950 text-[18px] font-bold tracking-[-2px]">C</span>
            </div>
            <div>
              <div className="font-semibold tracking-tighter text-3xl text-white">CHRONICLE</div>
              <div className="text-[10px] text-slate-500 -mt-1">EVENT•FIRST RMS</div>
            </div>
          </div>
        </div>

        <div className="px-3 pt-8 flex-1 overflow-auto">
          <div className="px-5 text-xs font-medium text-slate-500 mb-4">CORE</div>
          
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'resources', label: 'Resources', icon: Package },
            { id: 'locations', label: 'Locations', icon: MapPin },
            { id: 'audit', label: 'Audit Trail', icon: Shield },
            { id: 'approvals', label: 'Approvals', icon: CheckCircle2 },
            { id: 'reports', label: 'Reports', icon: FileText },
          ].map(item => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id as any)}
                className={`w-full flex items-center gap-3 px-5 py-3.5 text-sm rounded-3xl mb-1 transition-all ${isActive 
                  ? 'bg-white text-slate-900 shadow-inner' 
                  : 'hover:bg-slate-900 text-slate-400 hover:text-slate-200'}`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : ''}`} />
                {item.label}
                {item.id === 'approvals' && <div className="ml-auto bg-rose-500 text-[10px] w-5 h-5 flex items-center justify-center rounded-full text-white">3</div>}
              </button>
            );
          })}

          <div className="px-5 mt-10 text-xs font-medium text-slate-500 mb-4">SYSTEM</div>
          
          <button className="w-full flex items-center gap-3 px-5 py-3.5 text-sm rounded-3xl mb-1 text-slate-400 hover:bg-slate-900 hover:text-slate-200 transition-all">
            <Settings className="w-4 h-4" /> Configuration
          </button>
          <button 
            onClick={() => {
              const result = verifyIntegrity();
              toast.info(result.message);
            }}
            className="w-full flex items-center gap-3 px-5 py-3.5 text-sm rounded-3xl mb-1 text-slate-400 hover:bg-slate-900 hover:text-slate-200 transition-all"
          >
            <RefreshCw className="w-4 h-4" /> Verify Audit Chain
          </button>
        </div>

        <div className="p-5 border-t border-slate-800 mt-auto">
          <div className="flex items-center gap-3 bg-slate-900 rounded-3xl p-2">
            <div className="w-9 h-9 bg-gradient-to-br from-purple-400 to-violet-500 rounded-2xl flex items-center justify-center text-xs font-bold">JD</div>
            <div className="text-sm">Crisjan Alleh Prado</div>
            <div className="ml-auto text-emerald-400 text-xs font-medium">ADMIN</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Nav */}
        <div className="h-16 border-b border-slate-800 bg-slate-950 px-8 flex items-center justify-between z-20">
          <div className="flex items-center">
            <div className="font-mono uppercase text-xs tracking-[1.5px] text-slate-400 mr-8">PRODUCTION TENANT • ACME CORP</div>
            
            <div className="flex items-center bg-slate-900 rounded-3xl text-xs h-8 px-5 gap-6 text-slate-400">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                <span>EVENT STORE LIVE</span>
              </div>
              <div className="h-3 w-px bg-slate-700"></div>
              <div>PROJECTION v0.4.2 IN SYNC</div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center bg-slate-900 rounded-3xl px-4 h-9 text-xs font-mono text-slate-400">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
            
            <button 
              onClick={() => {
                setAsOfDate(asOfDate ? '' : '2025-03-01T00:00:00Z');
                toast("Historical replay mode " + (asOfDate ? "disabled" : "enabled"));
              }}
              className={`px-4 text-xs h-8 rounded-3xl border flex items-center gap-2 transition ${asOfDate ? 'border-amber-400 text-amber-400' : 'border-slate-700 hover:border-slate-400'}`}
            >
              <Play className="w-3 h-3" /> AS-OF QUERY
            </button>

            <div className="w-8 h-8 bg-slate-800 rounded-2xl flex items-center justify-center relative cursor-pointer" onClick={() => toast("Notification center would open here")}>
              <div className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 rounded-full flex items-center justify-center text-[9px] leading-none pt-px">4</div>
              <Clock className="w-4 h-4" />
            </div>

            <div className="text-xs px-5 py-2 border border-slate-700 rounded-3xl">v24.3.1 • DEMO</div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-10 bg-slate-950">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Bar */}
        <div className="h-11 bg-slate-900 border-t border-slate-800 text-xs flex items-center px-8 text-slate-500 font-mono justify-between">
          <div>EVENT SOURCED • CQRS • PROJECTION ENGINE ACTIVE • 12 SNAPSHOTS CACHED</div>
          <div className="flex items-center gap-5">
            <span className="cursor-pointer hover:text-slate-300 transition" onClick={runIntegrityCheck}>VERIFY INTEGRITY</span>
            <span className="cursor-pointer hover:text-slate-300 transition" onClick={() => toast("Rebuilding read models from event store...")}>REBUILD PROJECTIONS</span>
            <span>OPENAPI SPEC</span>
          </div>
        </div>
      </div>

      {/* Resource Detail Drawer */}
      <AnimatePresence>
        {selectedResource && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: "spring", bounce: 0.02, duration: 0.6 }}
            className="fixed top-0 bottom-0 right-0 w-[480px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 shadow-2xl z-50 overflow-auto"
          >
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <div className="uppercase text-xs tracking-widest text-slate-400">RESOURCE DETAIL</div>
                  <div className="text-2xl font-semibold text-slate-900 dark:text-white">{selectedResource.name}</div>
                </div>
                <button onClick={() => setSelectedResource(null)} className="text-slate-400 hover:text-black dark:hover:text-white">✕</button>
              </div>

              <div className="flex gap-2 mb-8">
                <div className={`text-xs px-5 py-2 rounded-3xl ${getStatusColor(selectedResource.status)}`}>{selectedResource.status}</div>
                <div className={`text-xs px-5 py-2 rounded-3xl border border-slate-300 dark:border-slate-600`}>{selectedResource.type}</div>
              </div>

              <div className="space-y-8">
                <div>
                  <div className="text-xs text-slate-500 mb-3">CURRENT STATE (DERIVED FROM EVENT LOG)</div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-3xl grid grid-cols-2 gap-y-6 text-sm">
                    <div className="text-slate-500">Serial Number</div>
                    <div className="font-mono">{selectedResource.serialNumber}</div>
                    
                    <div className="text-slate-500">Location</div>
                    <div>{selectedResource.location}</div>
                    
                    <div className="text-slate-500">Condition</div>
                    <div className="capitalize">{selectedResource.condition}</div>
                    
                    <div className="text-slate-500">Owner</div>
                    <div>{selectedResource.owner}</div>
                    
                    <div className="text-slate-500">Last Updated</div>
                    <div className="font-mono text-xs">{format(new Date(selectedResource.lastEventTime), "dd MMM yyyy 'at' HH:mm")}</div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-xs uppercase tracking-widest text-slate-500">EVENT HISTORY • {resourceEvents.length} EVENTS</div>
                    <button 
                      onClick={() => setCurrentView('audit')}
                      className="text-xs text-indigo-500 flex items-center gap-1"
                    >
                      SEE ALL <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  
                   <div className="space-y-3">
                     {resourceEvents.slice(0, 4).map((ev) => (
                      <div 
                        key={ev.id}
                        onClick={() => {
                          setSelectedEvent(ev.id);
                          setShowEventDrawer(true);
                        }}
                        className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700 hover:border-indigo-200 rounded-2xl p-4 cursor-pointer transition"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="text-xs text-indigo-500 font-medium">{ev.eventType}</div>
                            <div className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 pr-8">{ev.reason}</div>
                          </div>
                          <div className="text-right text-xs text-slate-400 whitespace-nowrap">
                            {format(new Date(ev.timestamp), 'MMM dd')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-12 flex gap-3">
                <button 
                  onClick={() => {
                    setSelectedActionResource(selectedResource);
                    setShowActionModal(true);
                  }}
                  className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-3xl text-sm transition"
                >
                  PERFORM ACTION
                </button>
                
                <button 
                  onClick={() => toast("Evidence attachment flow would open here. Events can carry file references.")}
                  className="flex-1 py-4 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-3xl text-sm transition"
                >
                  ATTACH EVIDENCE
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Event Detail Drawer */}
      <AnimatePresence>
        {showEventDrawer && selectedEvent && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed inset-y-0 right-0 w-[520px] bg-white dark:bg-slate-950 shadow-2xl z-[60] overflow-auto border-l border-slate-200 dark:border-slate-700"
          >
            <div className="sticky top-0 bg-white dark:bg-slate-950 border-b p-6 z-10 flex justify-between items-center">
              <div className="font-semibold">Event Detail</div>
              <button onClick={() => setShowEventDrawer(false)} className="text-2xl leading-none text-slate-300 hover:text-black dark:hover:text-white">×</button>
            </div>
            
            <div className="p-8">
              <EventDetail event={selectedEvent} />
            </div>
            
            <div className="p-8 border-t dark:border-slate-800 mt-8">
              <button 
                onClick={() => {
                  toast.success("Replay completed", {
                    description: "State rebuilt from this point forward in the event log."
                  });
                }}
                className="w-full py-6 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-3xl text-sm flex items-center justify-center gap-2 hover:border-slate-400"
              >
                <Play className="w-4 h-4" /> REPLAY FROM THIS EVENT
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Resource Modal */}
      <AnimatePresence>
        {showResourceModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[70]">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl overflow-hidden"
            >
              <div className="px-8 pt-8 pb-6 border-b">
                <div className="font-semibold text-2xl">Register New Resource</div>
                <div className="text-sm text-slate-500">This will create a ResourceCreated domain event</div>
              </div>
              
              <div className="p-8 space-y-6">
                <div>
                  <label className="text-xs block mb-2 text-slate-500">NAME</label>
                  <input 
                    value={newResourceForm.name}
                    onChange={(e) => setNewResourceForm({...newResourceForm, name: e.target.value})}
                    className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-400 rounded-2xl px-5 py-3.5 text-sm"
                    placeholder="Fluke 117 Multimeter"
                  />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs block mb-2 text-slate-500">SERIAL / ASSET ID</label>
                    <input 
                      value={newResourceForm.serialNumber}
                      onChange={(e) => setNewResourceForm({...newResourceForm, serialNumber: e.target.value})}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-400 rounded-2xl px-5 py-3.5 text-sm font-mono"
                      placeholder="FLU-117-X992"
                    />
                  </div>
                  <div>
                    <label className="text-xs block mb-2 text-slate-500">TYPE</label>
                    <select 
                      value={newResourceForm.type}
                      onChange={(e) => setNewResourceForm({...newResourceForm, type: e.target.value as any})}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-400 rounded-2xl px-5 py-3.5 text-sm"
                    >
                      <option value="Asset">Asset</option>
                      <option value="Consumable">Consumable</option>
                      <option value="Tool">Tool</option>
                      <option value="Equipment">Equipment</option>
                    </select>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs block mb-2 text-slate-500">QUANTITY</label>
                    <input 
                      type="number"
                      value={newResourceForm.quantity}
                      onChange={(e) => setNewResourceForm({...newResourceForm, quantity: parseInt(e.target.value)})}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-400 rounded-2xl px-5 py-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs block mb-2 text-slate-500">LOCATION</label>
                    <input 
                      value={newResourceForm.location}
                      onChange={(e) => setNewResourceForm({...newResourceForm, location: e.target.value})}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-400 rounded-2xl px-5 py-3.5 text-sm"
                      placeholder="HQ Lab A3"
                    />
                  </div>
                </div>
              </div>
              
              <div className="flex border-t dark:border-slate-700 p-4">
                <button 
                  onClick={() => setShowResourceModal(false)}
                  className="flex-1 py-4 text-sm"
                >
                  CANCEL
                </button>
                <button 
                  onClick={handleAddResource}
                  className="flex-1 py-4 bg-indigo-600 text-white rounded-3xl text-sm font-medium"
                >
                  CREATE + RECORD EVENT
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Action Modal */}
      <AnimatePresence>
        {showActionModal && selectedActionResource && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[70]">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl"
            >
              <div className="p-8">
                <div className="font-semibold mb-1">Execute Command on Resource</div>
                <div className="text-xs text-slate-500 mb-7">Action will emit a domain event and update projections</div>
                
                <div className="mb-6">
                  <div className="text-xs text-slate-400 mb-2">RESOURCE</div>
                  <div className="font-medium text-lg">{selectedActionResource.name}</div>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <label className="text-xs tracking-widest text-slate-500 mb-2 block">EVENT TYPE</label>
                    <select 
                      value={actionForm.eventType}
                      onChange={(e) => setActionForm({...actionForm, eventType: e.target.value as any})}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 w-full rounded-2xl py-4 px-5 text-sm"
                    >
                      <option value="CheckedOut">Check Out</option>
                      <option value="CheckedIn">Check In</option>
                      <option value="MaintenancePerformed">Record Maintenance</option>
                      <option value="Transferred">Transfer Location</option>
                      <option value="Adjusted">Quantity Adjustment</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-xs tracking-widest text-slate-500 mb-2 block">REASON</label>
                    <textarea 
                      value={actionForm.reason}
                      onChange={(e) => setActionForm({...actionForm, reason: e.target.value})}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 w-full rounded-3xl py-4 px-5 h-24 resize-y text-sm"
                      placeholder="Needed for quarterly inventory verification in sector 7"
                    />
                  </div>
                </div>
              </div>
              
              <div className="p-4 border-t flex gap-3">
                <button 
                  className="flex-1 py-4 text-sm font-medium border border-slate-200 dark:border-slate-700 rounded-3xl"
                  onClick={() => {
                    setShowActionModal(false);
                    setSelectedActionResource(null);
                  }}
                >
                  CANCEL
                </button>
                <button 
                  className="flex-1 py-4 bg-black text-white dark:bg-white dark:text-black rounded-3xl text-sm font-medium"
                  onClick={handlePerformAction}
                >
                  EMIT EVENT
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}

export default App;
