export type MediaType = "audio" | "video";
export type MeetingSource = "seeded" | "manual" | "uploaded";
export type SummarySource = "seeded" | "mocked" | "heuristic" | "manual";
export type MeetingSort = "newest" | "oldest";
export type ActionItemStatusFilter = "all" | "pending" | "completed";

export interface ParticipantBrief {
  id: number;
  name: string;
  role: string | null;
  avatar_color: string | null;
}

export interface Participant {
  id: number;
  meeting_id: number;
  name: string;
  email: string | null;
  role: string | null;
  avatar_color: string | null;
  created_at: string;
  updated_at: string;
}

export interface TranscriptSegment {
  id: number;
  meeting_id: number;
  participant_id: number;
  speaker: ParticipantBrief;
  start_ms: number;
  end_ms: number;
  text: string;
  created_at: string;
  updated_at: string;
}

export interface MeetingSummary {
  id: number;
  meeting_id: number;
  overview: string;
  notes: string;
  source: SummarySource;
  created_at: string;
  updated_at: string;
}

export interface ActionItem {
  id: number;
  meeting_id: number;
  assignee_id: number | null;
  assignee: ParticipantBrief | null;
  description: string;
  is_completed: boolean;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MeetingChapter {
  id: number;
  meeting_id: number;
  title: string;
  description: string | null;
  start_ms: number;
  end_ms: number | null;
  created_at: string;
  updated_at: string;
}

export interface KeyTopic {
  id: number;
  meeting_id: number;
  name: string;
  description: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface MeetingListItem {
  id: number;
  title: string;
  description: string | null;
  meeting_date: string;
  duration_seconds: number;
  media_url: string | null;
  media_type: MediaType | null;
  source: MeetingSource;
  participants: Participant[];
  created_at: string;
  updated_at: string;
}

export interface MeetingListResponse {
  items: MeetingListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MeetingDetail {
  id: number;
  title: string;
  description: string | null;
  meeting_date: string;
  duration_seconds: number;
  media_url: string | null;
  media_type: MediaType | null;
  source: MeetingSource;
  participants: Participant[];
  transcript_segments: TranscriptSegment[];
  summary: MeetingSummary | null;
  action_items: ActionItem[];
  chapters: MeetingChapter[];
  key_topics: KeyTopic[];
  created_at: string;
  updated_at: string;
}

export interface MeetingsListParams {
  search?: string;
  participant?: string;
  topic?: string;
  source?: MeetingSource;
  date_from?: string;
  date_to?: string;
  sort?: MeetingSort;
  page?: number;
  page_size?: number;
}

export interface TopicDirectoryItem {
  topic: string;
  meeting_count: number;
}

export interface TopicDirectoryResponse {
  items: TopicDirectoryItem[];
  total: number;
}

export interface GlobalSearchTranscriptSnippet {
  segment_id: number;
  start_ms: number;
  end_ms: number;
  speaker_name: string | null;
  text: string;
}

export interface GlobalSearchResultItem {
  id: number;
  title: string;
  meeting_date: string;
  duration_seconds: number;
  source: MeetingSource;
  title_match: boolean;
  transcript_match_count: number;
  snippets: GlobalSearchTranscriptSnippet[];
  participants: ParticipantBrief[];
}

export interface GlobalSearchResponse {
  query: string;
  items: GlobalSearchResultItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ParticipantDirectoryItem {
  name: string;
  email: string | null;
  role: string | null;
  avatar_color: string | null;
  meeting_count: number;
}

export interface ParticipantDirectoryResponse {
  items: ParticipantDirectoryItem[];
  total: number;
}

export interface ApiValidationIssue {
  type?: string;
  loc: Array<string | number>;
  msg: string;
}

export interface ApiErrorResponse {
  detail: string | ApiValidationIssue[];
}

export interface MeetingSummaryUpdateRequest {
  overview?: string;
  notes?: string;
}

export interface IntelligenceRegenerateRequest {
  confirm_overwrite: boolean;
  include_new_action_items?: boolean;
}

export interface ActionItemCreateRequest {
  description: string;
  assignee_id?: number | null;
  due_date?: string | null;
}

export interface ActionItemUpdateRequest {
  description?: string;
  assignee_id?: number | null;
  due_date?: string | null;
  is_completed?: boolean;
}

export interface ActionItemsListParams {
  status?: ActionItemStatusFilter;
  assignee_id?: number;
}

export interface ActionItemFeedParams {
  status?: ActionItemStatusFilter;
  source?: MeetingSource;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ActionItemFeedItem extends ActionItem {
  meeting_title: string;
  meeting_date: string;
  meeting_source: MeetingSource;
}

export interface ActionItemFeedResponse {
  items: ActionItemFeedItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ParticipantCreateRequest {
  name: string;
  email?: string | null;
  role?: string | null;
  avatar_color?: string | null;
}

export interface ParticipantUpdateRequest {
  id?: number | null;
  name?: string;
  email?: string | null;
  role?: string | null;
  avatar_color?: string | null;
}

export interface MeetingCreateRequest {
  title: string;
  description?: string | null;
  meeting_date: string;
  duration_seconds?: number;
  media_url?: string | null;
  media_type?: MediaType | null;
  participants?: ParticipantCreateRequest[];
}

export interface MeetingUpdateRequest {
  title?: string;
  description?: string | null;
  meeting_date?: string;
  duration_seconds?: number;
  media_url?: string | null;
  media_type?: MediaType | null;
  participants?: ParticipantUpdateRequest[];
}

export interface TranscriptPasteImportRequest {
  title: string;
  description?: string | null;
  meeting_date: string;
  transcript_text: string;
}

export interface TranscriptSegmentCreateRequest {
  participant_id: number;
  start_ms: number;
  end_ms: number;
  text: string;
}

export interface TranscriptSegmentUpdateRequest {
  participant_id?: number;
  start_ms?: number;
  end_ms?: number;
  text?: string;
}
