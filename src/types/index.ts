export type DocumentCategory = 
  | "all" 
  | "governance" 
  | "arc" 
  | "resolutions" 
  | "minutes" 
  | "floor-plans";

export interface DocumentItem {
  id: string;
  title: string;
  fileName: string;
  filePath: string;
  category: "governance" | "arc" | "resolutions" | "minutes" | "floor-plans";
  format: "pdf" | "docx";
  fileSizeBytes: number;
  fileSizeFormatted: string;
  date: string;
  description: string;
  resolutionNumber?: string;
  tags: string[];
}

export type AnnouncementCategory = "Meeting" | "Notice" | "Management" | "Election" | "Community";

export interface AnnouncementItem {
  id: string;
  slug: string;
  title: string;
  date: string;
  year: string;
  summary: string;
  paragraphs: string[];
  important?: boolean;
  category: AnnouncementCategory;
}

export interface FirestoreAnnouncement {
  id: string;
  slug: string;
  title: string;
  isoDate: string;
  category: AnnouncementCategory;
  important: boolean;
  summary: string;
  body: string[];
  updatedAt?: string;
}

export interface Announcement {
  id: string;
  slug: string;
  title: string;
  isoDate: string;
  date: string;
  displayDate: string;
  year: string;
  category: AnnouncementCategory;
  important: boolean;
  summary: string;
  body: string[];
  readingMinutes: number;
  updatedAt?: string;
}

export type ServiceIconName = "Trash2" | "Recycle" | "Trees" | "Scissors" | "Dog" | "Truck";

export interface BoardMember {
  id: string;
  name: string;
  title: string;
  termStart: string;
  termEnd: string;
  email: string;
  phone?: string;
  active: boolean;
  order?: number;
  updatedAt?: string;
}

export interface CommunityService {
  id: string;
  title: string;
  provider: string;
  schedule: string;
  description: string;
  days: string[];
  contactPhone?: string;
  contactEmail?: string;
  notes?: string;
  iconName: ServiceIconName | string;
  order?: number;
  updatedAt?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: "Meeting" | "Service" | "Social" | "Maintenance";
  description: string;
  order?: number;
  updatedAt?: string;
}

export interface ManagementCompany {
  name: string;
  address: string;
  mailingAddress: string;
  phone: string;
  email: string;
  boardEmail: string;
  officeHours: string;
  portalUrl: string;
  servicesHandled: string[];
  updatedAt?: string;
}

export interface BoardMeetingSchedule {
  scheduleLabel: string;
  weekday: number;
  weekOfMonth: number;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  timeLabel: string;
  location: string;
  description: string;
  updatedAt?: string;
}

export interface FloorPlanItem {
  id: string;
  model: string;
  fileName: string;
  filePath: string;
  description: string;
  highlights: string[];
  sizeEstimate: string;
}

export interface SearchResult {
  id: string;
  title: string;
  category: "Document" | "Section" | "Announcement" | "Service" | "Governance" | "Page" | "Floor Plan";
  url: string;
  snippet: string;
  date?: string;
  docId?: string;
  docTitle?: string;
  sectionHeading?: string;
  pageStart?: number;
  pageEnd?: number;
  filePath?: string;
  format?: "pdf" | "docx" | "csv";
  score?: number;
  fullText?: string;
  matchedTerms?: string[];
  ocrUsed?: boolean;
}

export interface DocumentSectionChunk {
  id: string;
  docId: string;
  docTitle: string;
  docCategory: string;
  fileName: string;
  filePath: string;
  format: "pdf" | "docx" | "csv";
  date: string;
  tags: string[];
  sectionHeading: string;
  pageStart: number;
  pageEnd: number;
  ocrUsed: boolean;
  text: string;
}

export interface ExtractiveCitation {
  chunkId: string;
  docId: string;
  docTitle: string;
  sectionHeading: string;
  pageStart: number;
  pageEnd: number;
  filePath: string;
  format: "pdf" | "docx" | "csv";
  sentence: string;
  score: number;
}

export interface ExtractiveAnswer {
  citations: ExtractiveCitation[];
  confidence: "high" | "medium" | "low";
}

