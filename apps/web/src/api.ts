import type {
  AuditEntry,
  DashboardSummary,
  DouyinAccount,
  Interaction,
  JobSummary,
  ReplyTemplate,
  UserSession,
  Video,
} from "@tiktokcontrol/contracts";

interface RequestOptions extends RequestInit {
  query?: Record<string, string | undefined>;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const params = new URLSearchParams();
  Object.entries(options.query ?? {}).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const response = await fetch(`${path}${params.size ? `?${params}` : ""}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message ?? `请求失败：${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  getSession: () => request<{ session: UserSession | null }>("/api/auth/session"),
  login: (username: string, password: string) => request<{ ok: boolean; session?: UserSession; message?: string }>("/api/auth/login", { method: "POST", body: JSON.stringify({ username, password }) }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  health: () => request<{ status: string; mode: string; time: string }>("/api/health"),
  dashboard: (accountIds?: string[]) => request<DashboardSummary>("/api/dashboard/summary", { query: { accountIds: accountIds?.join(",") } }),
  accounts: () => request<DouyinAccount[]>("/api/douyin/accounts"),
  authorizeAccount: () => request<{ mode: string; authorizationUrl: string; message: string }>("/api/douyin/accounts/authorization", { method: "POST" }),
  syncAccount: (id: string) => request<{ message: string }>(`/api/douyin/accounts/${id}/sync`, { method: "POST" }),
  videos: (accountId?: string, query?: string) => request<Video[]>("/api/videos", { query: { accountId, query } }),
  interactions: (type?: string, status?: string, accountId?: string) => request<Interaction[]>("/api/interactions", { query: { type, status, accountId } }),
  reply: (id: string, content: string) => request<{ ok: boolean; message: string; interaction?: Interaction }>(`/api/interactions/${id}/replies`, { method: "POST", body: JSON.stringify({ content }) }),
  templates: () => request<ReplyTemplate[]>("/api/reply-templates"),
  createTemplate: (input: Partial<ReplyTemplate>) => request<ReplyTemplate>("/api/reply-templates", { method: "POST", body: JSON.stringify(input) }),
  jobs: () => request<JobSummary[]>("/api/system/jobs"),
  audits: () => request<AuditEntry[]>("/api/system/audit-logs"),
};
