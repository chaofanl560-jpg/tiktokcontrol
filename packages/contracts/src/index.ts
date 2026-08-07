export type CapabilityState =
  | "available"
  | "pending"
  | "denied"
  | "expired"
  | "unsupported";

export type CapabilityCode =
  | "account_profile"
  | "video_list"
  | "video_metrics"
  | "comment_read"
  | "comment_reply"
  | "comment_webhook"
  | "direct_message"
  | "direct_message_webhook";

export interface Capability {
  code: CapabilityCode;
  name: string;
  state: CapabilityState;
  reason?: string;
  lastVerifiedAt: string;
}

export type ConnectionState = "active" | "expiring" | "expired" | "disabled";

export interface DouyinAccount {
  id: string;
  displayName: string;
  handle: string;
  avatarUrl: string;
  accountType: "ordinary" | "enterprise";
  connectionState: ConnectionState;
  tokenExpiresAt: string;
  lastSyncedAt: string;
  followers: number;
  capabilities: Capability[];
}

export interface MetricValue {
  status: CapabilityState;
  value?: number;
  change?: number;
  reason?: string;
}

export interface TrendPoint {
  date: string;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
}

export interface DashboardSummary {
  updatedAt: string;
  range: { from: string; to: string };
  kpis: {
    videos: MetricValue;
    plays: MetricValue;
    likes: MetricValue;
    comments: MetricValue;
    shares: MetricValue;
    pendingReplies: MetricValue;
  };
  trend: TrendPoint[];
  accountRanking: Array<{
    accountId: string;
    accountName: string;
    plays: number;
    engagementRate: number;
    pendingReplies: number;
  }>;
}

export interface VideoMetrics {
  plays: MetricValue;
  likes: MetricValue;
  comments: MetricValue;
  shares: MetricValue;
  favorites: MetricValue;
  completionRate: MetricValue;
}

export interface Video {
  id: string;
  accountId: string;
  accountName: string;
  caption: string;
  coverUrl: string;
  publishedAt: string;
  providerUrl: string;
  lastSyncedAt: string;
  metrics: VideoMetrics;
  trend: TrendPoint[];
}

export type InteractionType = "comment" | "direct_message";
export type InteractionStatus = "pending" | "replied" | "retrying" | "failed" | "ignored";

export interface Interaction {
  id: string;
  type: InteractionType;
  status: InteractionStatus;
  accountId: string;
  accountName: string;
  videoId?: string;
  videoCaption?: string;
  senderName: string;
  content: string;
  receivedAt: string;
  reply?: {
    content: string;
    sentAt: string;
    operatorName: string;
  };
}

export interface ReplyTemplate {
  id: string;
  name: string;
  category: string;
  content: string;
  keywords: string[];
  accountId?: string;
  enabled: boolean;
  usageCount: number;
  updatedAt: string;
}

export interface JobSummary {
  id: string;
  type: string;
  accountName?: string;
  status: "pending" | "running" | "succeeded" | "retrying" | "failed";
  lastRunAt: string;
  nextRunAt: string;
  attempts: number;
  lastError?: string;
}

export interface AuditEntry {
  id: string;
  actorName: string;
  action: string;
  target: string;
  result: "success" | "failed";
  createdAt: string;
}

export interface UserSession {
  id: string;
  username: string;
  displayName: string;
  role: "super_admin" | "operator" | "viewer";
}

export interface ApiErrorPayload {
  statusCode: number;
  code: string;
  message: string;
}
