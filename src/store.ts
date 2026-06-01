import { create } from 'zustand';

export type EventType = 
  | 'ResourceCreated'
  | 'ResourceUpdated'
  | 'CheckedOut'
  | 'CheckedIn'
  | 'Transferred'
  | 'Reserved'
  | 'MaintenancePerformed'
  | 'Disposed'
  | 'Adjusted'
  | 'ApprovalGranted'
  | 'ApprovalRejected'
  | 'LocationAssigned';

export interface AuditEvent {
  id: string;
  aggregateId: string;
  aggregateType: string;
  eventType: EventType;
  version: number;
  timestamp: string;
  actorId: string;
  actorName: string;
  correlationId: string;
  reasonCode: string;
  reason: string;
  before: any;
  after: any;
  metadata: Record<string, any>;
  hash: string;
  previousHash: string;
}

export interface Resource {
  id: string;
  name: string;
  type: 'Asset' | 'Consumable' | 'Tool' | 'Equipment';
  serialNumber: string;
  barcode?: string;
  location: string;
  status: 'Available' | 'CheckedOut' | 'Reserved' | 'Maintenance' | 'Disposed';
  quantity: number;
  unit: string;
  condition: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  lastEvent: string;
  lastEventTime: string;
  owner: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  customFields: Record<string, any>;
}

export interface Location {
  id: string;
  name: string;
  type: 'Warehouse' | 'Office' | 'Lab' | 'Field';
  parentId?: string;
  capacity?: number;
  currentOccupancy: number;
}

interface ChronicleStore {
  resources: Resource[];
  events: AuditEvent[];
  locations: Location[];
  currentView: 'dashboard' | 'resources' | 'locations' | 'audit' | 'approvals' | 'reports';
  selectedResourceId: string | null;
  selectedEventId: string | null;
  searchQuery: string;
  auditFilters: {
    eventType: string;
    actor: string;
    dateFrom: string;
    dateTo: string;
  };
  setCurrentView: (view: ChronicleStore['currentView']) => void;
  setSelectedResource: (id: string | null) => void;
  setSelectedEvent: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  updateAuditFilters: (filters: Partial<ChronicleStore['auditFilters']>) => void;
  performAction: (action: {
    resourceId: string;
    eventType: EventType;
    reason: string;
    reasonCode: string;
    changes: any;
  }) => void;
  verifyIntegrity: () => { valid: boolean; message: string; rootHash: string };
  getResourceEvents: (resourceId: string) => AuditEvent[];
  getStateAsOf: (timestamp: string) => Resource[];
  addResource: (resource: Omit<Resource, 'lastEvent' | 'lastEventTime'>) => void;
}

const generateHash = (data: any): string => {
  // Mock tamper evident hash
  const str = JSON.stringify(data);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return '0x' + Math.abs(hash).toString(16).padStart(8, '0') + 
         Math.random().toString(36).substring(2, 10).toUpperCase();
};

const initialEvents: AuditEvent[] = [
  {
    id: 'evt_001',
    aggregateId: 'res_laptop01',
    aggregateType: 'Resource',
    eventType: 'ResourceCreated',
    version: 1,
    timestamp: '2025-01-12T08:15:22Z',
    actorId: 'usr_alice',
    actorName: 'Alice Chen',
    correlationId: 'corr_001',
    reasonCode: 'NEW_ASSET',
    reason: 'Initial catalog entry for engineering laptop',
    before: null,
    after: { name: 'Dell XPS 15', serialNumber: 'DLX-89421', status: 'Available' },
    metadata: { source: 'admin-portal', ip: '10.20.3.44' },
    hash: '0xA7F3K9P2M4X8',
    previousHash: '0x00000000'
  },
  {
    id: 'evt_002',
    aggregateId: 'res_laptop01',
    aggregateType: 'Resource',
    eventType: 'CheckedOut',
    version: 2,
    timestamp: '2025-02-03T14:22:10Z',
    actorId: 'usr_bob',
    actorName: 'Bob Ramirez',
    correlationId: 'corr_002',
    reasonCode: 'FIELD_DEPLOY',
    reason: 'Assigned to Q3 field testing in Denver',
    before: { status: 'Available', location: 'HQ Lab A3' },
    after: { status: 'CheckedOut', location: 'Field - Denver Site' },
    metadata: { approvedBy: 'carol', device: 'web' },
    hash: '0xB9E2L4Q7N1X9',
    previousHash: '0xA7F3K9P2M4X8'
  },
  // Add more mock events - abbreviated for initial
  {
    id: 'evt_003',
    aggregateId: 'res_drone01',
    aggregateType: 'Resource',
    eventType: 'ResourceCreated',
    version: 1,
    timestamp: '2025-01-18T09:45:11Z',
    actorId: 'usr_alice',
    actorName: 'Alice Chen',
    correlationId: 'corr_003',
    reasonCode: 'NEW_ASSET',
    reason: 'Procurement of inspection drone',
    before: null,
    after: { name: 'DJI Mavic 3E', serialNumber: 'DJI-M3E-7741' },
    metadata: {},
    hash: '0xC4D8M2P6Q9X1',
    previousHash: '0xB9E2L4Q7N1X9'
  },
  {
    id: 'evt_004',
    aggregateId: 'res_drone01',
    aggregateType: 'Resource',
    eventType: 'MaintenancePerformed',
    version: 2,
    timestamp: '2025-03-10T11:05:33Z',
    actorId: 'usr_carol',
    actorName: 'Carol Patel',
    correlationId: 'corr_004',
    reasonCode: 'ROUTINE',
    reason: 'Firmware update and propeller replacement',
    before: { condition: 'Good' },
    after: { condition: 'Excellent' },
    metadata: { evidenceId: 'photo_392', technician: 'external-vendor' },
    hash: '0xD1F9N3R8S2Y4',
    previousHash: '0xC4D8M2P6Q9X1'
  },
  {
    id: 'evt_005',
    aggregateId: 'res_gloves',
    aggregateType: 'Resource',
    eventType: 'Adjusted',
    version: 1,
    timestamp: '2025-04-01T16:40:19Z',
    actorId: 'usr_bob',
    actorName: 'Bob Ramirez',
    correlationId: 'corr_005',
    reasonCode: 'PHYSICAL_COUNT',
    reason: 'Reconciliation after physical inventory count',
    before: { quantity: 240 },
    after: { quantity: 187 },
    metadata: { variance: '-53', note: 'Some missing pairs' },
    hash: '0xE2G5P9T1U7Z0',
    previousHash: '0xD1F9N3R8S2Y4'
  },
];

const initialResources: Resource[] = [
  {
    id: 'res_laptop01',
    name: 'Dell XPS 15 Precision',
    type: 'Asset',
    serialNumber: 'DLX-89421',
    barcode: 'BAR-9384721',
    location: 'HQ Lab A3',
    status: 'Available',
    quantity: 1,
    unit: 'ea',
    condition: 'Excellent',
    lastEvent: 'CheckedIn',
    lastEventTime: '2025-03-22T10:12:05Z',
    owner: 'Engineering',
    riskLevel: 'Low',
    customFields: { purchaseDate: '2024-11-12', value: 2199 }
  },
  {
    id: 'res_drone01',
    name: 'DJI Mavic 3 Enterprise',
    type: 'Asset',
    serialNumber: 'DJI-M3E-7741',
    barcode: 'BAR-1129384',
    location: 'Equipment Bay 2',
    status: 'Available',
    quantity: 1,
    unit: 'ea',
    condition: 'Excellent',
    lastEvent: 'MaintenancePerformed',
    lastEventTime: '2025-03-10T11:05:33Z',
    owner: 'Inspection Team',
    riskLevel: 'Medium',
    customFields: { flightHours: 87, lastCalibration: '2025-02-28' }
  },
  {
    id: 'res_gloves',
    name: 'Nitrile Gloves (Box of 100)',
    type: 'Consumable',
    serialNumber: 'NIT-BX-2281',
    location: 'Supply Closet B',
    status: 'Available',
    quantity: 187,
    unit: 'box',
    condition: 'Good',
    lastEvent: 'Adjusted',
    lastEventTime: '2025-04-01T16:40:19Z',
    owner: 'Operations',
    riskLevel: 'Low',
    customFields: { reorderPoint: 25, supplier: 'MedSupplyCo' }
  },
  {
    id: 'res_multimeter',
    name: 'Fluke 87V Industrial Multimeter',
    type: 'Tool',
    serialNumber: 'FLU-87V-4492',
    location: 'Tool Crib 1',
    status: 'CheckedOut',
    quantity: 1,
    unit: 'ea',
    condition: 'Good',
    lastEvent: 'CheckedOut',
    lastEventTime: '2025-04-05T08:30:00Z',
    owner: 'Maintenance',
    riskLevel: 'Low',
    customFields: { calibrationDue: '2025-06-15' }
  },
];

const initialLocations: Location[] = [
  { id: 'loc_hq', name: 'Corporate Headquarters', type: 'Warehouse', currentOccupancy: 124 },
  { id: 'loc_lab_a', name: 'Lab A3 - Electronics', type: 'Lab', parentId: 'loc_hq', currentOccupancy: 42 },
  { id: 'loc_bay2', name: 'Equipment Bay 2', type: 'Warehouse', parentId: 'loc_hq', currentOccupancy: 19 },
  { id: 'loc_field', name: 'Denver Field Office', type: 'Field', currentOccupancy: 8 },
];

export const useChronicleStore = create<ChronicleStore>((set, get) => ({
  resources: initialResources,
  events: initialEvents,
  locations: initialLocations,
  currentView: 'dashboard',
  selectedResourceId: null,
  selectedEventId: null,
  searchQuery: '',
  auditFilters: {
    eventType: '',
    actor: '',
    dateFrom: '',
    dateTo: '',
  },
  setCurrentView: (view) => set({ currentView: view, selectedResourceId: null, selectedEventId: null }),
  setSelectedResource: (id) => set({ selectedResourceId: id, selectedEventId: null }),
  setSelectedEvent: (id) => set({ selectedEventId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  updateAuditFilters: (filters) => set((state) => ({ 
    auditFilters: { ...state.auditFilters, ...filters } 
  })),
  performAction: (action) => {
    const { resources, events } = get();
    const resource = resources.find(r => r.id === action.resourceId);
    if (!resource) return;

    const now = new Date().toISOString();
    const previousEvent = events[events.length - 1];
    const newVersion = (events.filter(e => e.aggregateId === action.resourceId).length || 0) + 1;
    
    const beforeState = { ...resource };
    const updatedResource = { 
      ...resource, 
      ...action.changes,
      lastEvent: action.eventType,
      lastEventTime: now 
    };

    const newEvent: AuditEvent = {
      id: `evt_${Date.now().toString(36)}`,
      aggregateId: action.resourceId,
      aggregateType: 'Resource',
      eventType: action.eventType,
      version: newVersion,
      timestamp: now,
      actorId: 'usr_demo',
      actorName: 'Demo User',
      correlationId: `corr_${Math.random().toString(36).substring(2, 9)}`,
      reasonCode: action.reasonCode,
      reason: action.reason,
      before: beforeState,
      after: updatedResource,
      metadata: { 
        performedVia: 'ui',
        sessionId: 'sess_' + Math.random().toString(36).substring(2, 9)
      },
      hash: generateHash({ version: newVersion, timestamp: now, changes: action.changes }),
      previousHash: previousEvent ? previousEvent.hash : '0x00000000'
    };

    const newResources = resources.map(r => 
      r.id === action.resourceId ? updatedResource : r
    );

    set({
      events: [...events, newEvent],
      resources: newResources,
    });

    // Toast will be handled in UI
  },
  verifyIntegrity: () => {
    const { events } = get();
    // Simulate full chain verification
    let isValid = true;
    let lastHash = '0x00000000';
    
    for (const event of events) {
      if (event.previousHash !== lastHash) {
        isValid = false;
        break;
      }
      lastHash = event.hash;
    }
    
    const rootHash = generateHash(events.map(e => e.id));
    
    return {
      valid: isValid,
      message: isValid 
        ? `All ${events.length} events verified. Chain is intact.` 
        : 'Integrity breach detected in event chain.',
      rootHash: rootHash
    };
  },
  getResourceEvents: (resourceId) => {
    return get().events
      .filter(e => e.aggregateId === resourceId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },
  getStateAsOf: (_timestamp: string) => {
    // In a real implementation this would replay events up to the timestamp.
    // For demo we return current state
    return get().resources;
  },
  addResource: (newResourceData) => {
    const now = new Date().toISOString();
    const newResource: Resource = {
      ...newResourceData,
      lastEvent: 'ResourceCreated',
      lastEventTime: now,
    };
    
    const newEvent: AuditEvent = {
      id: `evt_${Date.now().toString(36)}`,
      aggregateId: newResource.id,
      aggregateType: 'Resource',
      eventType: 'ResourceCreated',
      version: 1,
      timestamp: now,
      actorId: 'usr_demo',
      actorName: 'Demo User',
      correlationId: `corr_${Math.random().toString(36).substring(2, 9)}`,
      reasonCode: 'NEW_ASSET',
      reason: 'Manually added via UI',
      before: null,
      after: newResource,
      metadata: { source: 'demo-ui' },
      hash: generateHash(newResource),
      previousHash: get().events[get().events.length - 1]?.hash || '0x00000000'
    };
    
    set((state) => ({
      resources: [...state.resources, newResource],
      events: [...state.events, newEvent]
    }));
  }
}));
