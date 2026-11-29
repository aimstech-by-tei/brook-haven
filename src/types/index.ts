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

export interface AnnouncementItem {
  id: string;
  slug: string;
  title: string;
  date: string;
  year: string;
  summary: string;
  paragraphs: string[];
  important?: boolean;
  category: "Meeting" | "Notice" | "Management" | "Election" | "Community";
}

export interface BoardMember {
  id: string;
  name: string;
  title: string;
  termStart: string;
  termEnd: string;
  email: string;
  phone?: string;
  active: boolean;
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
  iconName: string;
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

