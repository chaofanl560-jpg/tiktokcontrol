import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type {
  AuditEntry,
  Capability,
  DashboardSummary,
  DouyinAccount,
  Interaction,
  JobSummary,
  ReplyTemplate,
  Video,
} from "@tiktokcontrol/contracts";

const covers = [
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1492724441997-5dc865305da7?auto=format&fit=crop&w=900&q=80",
];

const now = new Date("2026-08-06T10:00:00+08:00");
const iso = (daysAgo: number, hour = 10) => {
  const value = new Date(now);
  value.setDate(value.getDate() - daysAgo);
  value.setHours(hour, 0, 0, 0);
  return value.toISOString();
};

const capability = (
  code: Capability["code"],
  name: string,
  state: Capability["state"],
  reason?: string,
): Capability => ({ code, name, state, reason, lastVerifiedAt: iso(0, 9) });

@Injectable()
export class PlatformService {
  private readonly accounts: DouyinAccount[] = [
    {
      id: "account-brand",
      displayName: "拾光生活研究所",
      handle: "@shiguang_lab",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80",
      accountType: "enterprise",
      connectionState: "active",
      tokenExpiresAt: iso(-11, 18),
      lastSyncedAt: iso(0, 9),
      followers: 128400,
      capabilities: [
        capability("account_profile", "账号资料", "available"),
        capability("video_list", "视频列表", "available"),
        capability("video_metrics", "视频数据", "available"),
        capability("comment_read", "获取评论", "available"),
        capability("comment_reply", "回复评论", "available"),
        capability("comment_webhook", "评论事件推送", "pending", "当前应用仍需在控制台确认事件权限"),
        capability("direct_message", "企业号私信", "available"),
        capability("direct_message_webhook", "私信事件推送", "available"),
      ],
    },
    {
      id: "account-test",
      displayName: "城市慢镜头",
      handle: "@city_slowmo",
      avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80",
      accountType: "ordinary",
      connectionState: "expiring",
      tokenExpiresAt: iso(1, 18),
      lastSyncedAt: iso(0, 8),
      followers: 48300,
      capabilities: [
        capability("account_profile", "账号资料", "available"),
        capability("video_list", "视频列表", "available"),
        capability("video_metrics", "视频数据", "available"),
        capability("comment_read", "获取评论", "available"),
        capability("comment_reply", "回复评论", "available"),
        capability("comment_webhook", "评论事件推送", "unsupported", "当前按轮询方式同步评论"),
        capability("direct_message", "企业号私信", "unsupported", "普通账号未开通企业号私信能力"),
        capability("direct_message_webhook", "私信事件推送", "unsupported", "普通账号未开通企业号私信能力"),
      ],
    },
    {
      id: "account-local",
      displayName: "本地好物观察",
      handle: "@local_finds",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80",
      accountType: "enterprise",
      connectionState: "active",
      tokenExpiresAt: iso(-24, 18),
      lastSyncedAt: iso(0, 7),
      followers: 79200,
      capabilities: [
        capability("account_profile", "账号资料", "available"),
        capability("video_list", "视频列表", "available"),
        capability("video_metrics", "视频数据", "available"),
        capability("comment_read", "获取评论", "available"),
        capability("comment_reply", "回复评论", "available"),
        capability("comment_webhook", "评论事件推送", "pending", "等待应用审核结果"),
        capability("direct_message", "企业号私信", "pending", "企业私信能力申请中"),
        capability("direct_message_webhook", "私信事件推送", "pending", "企业私信事件申请中"),
      ],
    },
  ];

  private readonly videos: Video[] = [
    this.createVideo("video-1", "account-brand", "把一天的节奏，留给真正重要的事", 0, [142000, 11800, 2400, 980]),
    this.createVideo("video-2", "account-brand", "周末城市散步路线，收藏这一条就够了", 2, [98600, 7300, 1800, 610]),
    this.createVideo("video-3", "account-test", "阴天也值得出门的三个街角", 1, [76300, 5900, 1100, 420]),
    this.createVideo("video-4", "account-test", "拍摄一条日常视频的轻量流程", 5, [65200, 4700, 900, 330]),
    this.createVideo("video-5", "account-local", "夏日通勤包里真正会用到的东西", 3, [116800, 9100, 2100, 760]),
    this.createVideo("video-6", "account-local", "把本地小店的好味道带回家", 8, [82400, 6200, 1400, 510]),
  ];

  private interactions: Interaction[] = [
    this.interaction("interaction-1", "comment", "pending", "account-brand", "video-1", "林小满", "这个节奏感太舒服了，背景音乐是什么？", 0, 18),
    this.interaction("interaction-2", "comment", "pending", "account-brand", "video-2", "阿禾", "请问路线里有适合带孩子的吗？", 0, 42),
    this.interaction("interaction-3", "comment", "replied", "account-test", "video-3", "周末见", "已经按你的路线走完了，真的很出片。", 1, 15, "感谢你的反馈，期待你下次也带着相机出发～"),
    this.interaction("interaction-4", "comment", "failed", "account-local", "video-5", "小麦穗", "想了解一下通勤包的价格。", 0, 55),
    this.interaction("interaction-5", "direct_message", "pending", "account-brand", undefined, "Mia", "你好，想合作推广你们的周末路线内容。", 0, 7),
    this.interaction("interaction-6", "comment", "pending", "account-local", "video-6", "清风徐来", "这个店可以线上下单吗？", 0, 93),
    this.interaction("interaction-7", "direct_message", "pending", "account-local", undefined, "南风品牌合作", "你好，想咨询一下本地探店内容的合作方式。", 0, 31),
  ];

  private readonly templates: ReplyTemplate[] = [
    { id: "template-1", name: "感谢互动", category: "通用", content: "感谢你的喜欢和留言，我们会继续分享更多实用内容～", keywords: ["谢谢", "喜欢", "舒服"], enabled: true, usageCount: 38, updatedAt: iso(1, 16) },
    { id: "template-2", name: "路线咨询", category: "内容咨询", content: "这条路线适合慢慢走，也可以根据当天体力灵活调整。我们已经把详细路线整理在置顶内容里啦。", keywords: ["路线", "带孩子", "怎么走"], enabled: true, usageCount: 21, updatedAt: iso(3, 14) },
    { id: "template-3", name: "商品价格", category: "商品咨询", content: "你好，具体价格和库存以商品页实时信息为准，点击主页置顶商品卡即可查看。", keywords: ["价格", "多少钱", "怎么买"], enabled: true, usageCount: 17, updatedAt: iso(2, 11) },
    { id: "template-4", name: "合作咨询", category: "商务", content: "你好，感谢关注。请留下品牌名称、合作方向和联系方式，我们会尽快安排同事与你沟通。", keywords: ["合作", "推广", "商务"], enabled: true, usageCount: 6, updatedAt: iso(5, 10) },
  ];

  private readonly jobs: JobSummary[] = [
    { id: "job-1", type: "视频数据同步", accountName: "拾光生活研究所", status: "succeeded", lastRunAt: iso(0, 9), nextRunAt: iso(0, 10), attempts: 1 },
    { id: "job-2", type: "评论增量同步", accountName: "城市慢镜头", status: "running", lastRunAt: iso(0, 9), nextRunAt: iso(0, 9), attempts: 1 },
    { id: "job-3", type: "Token有效期检查", status: "succeeded", lastRunAt: iso(0, 8), nextRunAt: iso(0, 11), attempts: 1 },
    { id: "job-4", type: "评论增量同步", accountName: "本地好物观察", status: "retrying", lastRunAt: iso(0, 8), nextRunAt: iso(0, 10), attempts: 2, lastError: "接口响应超时，等待退避重试" },
  ];

  private readonly audits: AuditEntry[] = [
    { id: "audit-1", actorName: "总控管理员", action: "触发视频同步", target: "拾光生活研究所", result: "success", createdAt: iso(0, 9) },
    { id: "audit-2", actorName: "总控管理员", action: "回复评论", target: "城市慢镜头 / 周末见", result: "success", createdAt: iso(1, 15) },
    { id: "audit-3", actorName: "总控管理员", action: "刷新授权状态", target: "本地好物观察", result: "success", createdAt: iso(1, 10) },
  ];

  getAccounts() {
    return this.accounts;
  }

  getAccount(id: string) {
    const account = this.accounts.find((item) => item.id === id);
    if (!account) throw new NotFoundException("账号不存在");
    return account;
  }

  getCapabilities(id: string) {
    return this.getAccount(id).capabilities;
  }

  createAuthorization() {
    return {
      mode: "mock",
      authorizationUrl: "https://open.douyin.com/platform/oauth/connect?mock=1",
      state: "mock-state-20260806",
      message: "当前为模拟模式，配置抖音网站应用后再切换 official 模式。",
    };
  }

  syncAccount(id: string) {
    const account = this.getAccount(id);
    account.lastSyncedAt = new Date().toISOString();
    return { account, jobId: `sync-${Date.now()}`, message: "同步任务已创建，模拟数据已更新" };
  }

  getDashboard(accountIds?: string[]): DashboardSummary {
    const selected = accountIds?.length ? this.accounts.filter((item) => accountIds.includes(item.id)) : this.accounts;
    const selectedVideoIds = new Set(this.videos.filter((video) => selected.some((account) => account.id === video.accountId)).map((video) => video.id));
    const selectedVideos = this.videos.filter((video) => selectedVideoIds.has(video.id));
    const pendingReplies = this.interactions.filter((item) => item.status === "pending" && selected.some((account) => account.id === item.accountId)).length;
    const sum = (metric: keyof Video["metrics"]) => selectedVideos.reduce((total, video) => total + (video.metrics[metric].value ?? 0), 0);
    return {
      updatedAt: now.toISOString(),
      range: { from: iso(29, 0), to: now.toISOString() },
      kpis: {
        videos: { status: "available", value: selectedVideos.length, change: 2 },
        plays: { status: "available", value: sum("plays"), change: 13.6 },
        likes: { status: "available", value: sum("likes"), change: 8.4 },
        comments: { status: "available", value: sum("comments"), change: 6.1 },
        shares: { status: "available", value: sum("shares"), change: 12.8 },
        pendingReplies: { status: "available", value: pendingReplies },
      },
      trend: Array.from({ length: 7 }, (_, index) => ({
        date: iso(6 - index, 9).slice(5, 10),
        plays: Math.round(sum("plays") * (0.08 + index * 0.018)),
        likes: Math.round(sum("likes") * (0.08 + index * 0.015)),
        comments: Math.round(sum("comments") * (0.08 + index * 0.014)),
        shares: Math.round(sum("shares") * (0.08 + index * 0.016)),
      })),
      accountRanking: selected.map((account) => {
        const accountVideos = this.videos.filter((video) => video.accountId === account.id);
        const plays = accountVideos.reduce((total, video) => total + (video.metrics.plays.value ?? 0), 0);
        const likes = accountVideos.reduce((total, video) => total + (video.metrics.likes.value ?? 0), 0);
        return { accountId: account.id, accountName: account.displayName, plays, engagementRate: Number(((likes / Math.max(plays, 1)) * 100).toFixed(2)), pendingReplies: this.interactions.filter((item) => item.accountId === account.id && item.status === "pending").length };
      }).sort((a, b) => b.plays - a.plays),
    };
  }

  getVideos(accountId?: string, query?: string) {
    return this.videos.filter((video) => (!accountId || video.accountId === accountId) && (!query || video.caption.includes(query)));
  }

  getVideo(id: string) {
    const video = this.videos.find((item) => item.id === id);
    if (!video) throw new NotFoundException("视频不存在");
    return video;
  }

  getInteractions(type?: Interaction["type"], status?: Interaction["status"], accountId?: string) {
    return this.interactions.filter((item) => (!type || item.type === type) && (!status || item.status === status) && (!accountId || item.accountId === accountId));
  }

  replyToInteraction(id: string, content: string) {
    const item = this.interactions.find((interaction) => interaction.id === id);
    if (!item) throw new NotFoundException("互动消息不存在");
    if (!content) throw new BadRequestException("回复内容不能为空");
    if (content.length > 300) throw new BadRequestException("回复内容不能超过300字");
    const capabilityCode = item.type === "comment" ? "comment_reply" : "direct_message";
    const capabilityState = this.getAccount(item.accountId).capabilities.find(
      (capability) => capability.code === capabilityCode,
    )?.state;
    if (capabilityState !== "available") {
      return { ok: false, code: "CAPABILITY_NOT_AVAILABLE", message: item.type === "comment" ? "该账号尚未开通评论回复能力" : "该账号尚未开通企业号私信能力" };
    }
    item.status = "replied";
    item.reply = { content, sentAt: new Date().toISOString(), operatorName: "总控管理员" };
    this.audits.unshift({ id: `audit-${Date.now()}`, actorName: "总控管理员", action: item.type === "comment" ? "回复评论" : "回复私信", target: `${this.getAccount(item.accountId).displayName} / ${item.senderName}`, result: "success", createdAt: new Date().toISOString() });
    return { ok: true, interaction: item, message: "模拟回复已发送" };
  }

  getTemplates() {
    return this.templates;
  }

  createTemplate(input: Partial<ReplyTemplate>) {
    const template: ReplyTemplate = {
      id: `template-${Date.now()}`,
      name: input.name?.trim() || "未命名话术",
      category: input.category?.trim() || "通用",
      content: input.content?.trim() || "",
      keywords: input.keywords ?? [],
      accountId: input.accountId,
      enabled: input.enabled ?? true,
      usageCount: 0,
      updatedAt: new Date().toISOString(),
    };
    this.templates.unshift(template);
    return template;
  }

  getJobs() { return this.jobs; }
  getAudits() { return this.audits; }

  private createVideo(id: string, accountId: string, caption: string, daysAgo: number, values: [number, number, number, number]): Video {
    const [plays, likes, comments, shares] = values;
    return {
      id, accountId, accountName: this.accounts.find((account) => account.id === accountId)?.displayName ?? "未知账号", caption,
      coverUrl: covers[Number(id.split("-")[1]) % covers.length] ?? covers[0] ?? "", publishedAt: iso(daysAgo, 18), providerUrl: `https://www.douyin.com/video/${id}`, lastSyncedAt: iso(0, 9),
      metrics: {
        plays: { status: "available", value: plays, change: 8.2 }, likes: { status: "available", value: likes, change: 6.8 }, comments: { status: "available", value: comments, change: 4.5 }, shares: { status: "available", value: shares, change: 9.1 },
        favorites: { status: "unsupported", reason: "当前模拟接入未提供收藏量字段" }, completionRate: { status: "unsupported", reason: "当前模拟接入未提供完播率字段" },
      },
      trend: Array.from({ length: 7 }, (_, index) => ({ date: iso(6 - index, 9).slice(5, 10), plays: Math.round(plays * (0.06 + index * 0.02)), likes: Math.round(likes * (0.06 + index * 0.018)), comments: Math.round(comments * (0.06 + index * 0.016)), shares: Math.round(shares * (0.06 + index * 0.017)) })),
    };
  }

  private interaction(id: string, type: Interaction["type"], status: Interaction["status"], accountId: string, videoId: string | undefined, senderName: string, content: string, daysAgo: number, minutesAgo: number, replyContent?: string): Interaction {
    return { id, type, status, accountId, accountName: this.getAccount(accountId).displayName, videoId, videoCaption: videoId ? this.getVideo(videoId).caption : undefined, senderName, content, receivedAt: new Date(now.getTime() - daysAgo * 86400000 - minutesAgo * 60000).toISOString(), reply: replyContent ? { content: replyContent, sentAt: iso(daysAgo, 16), operatorName: "总控管理员" } : undefined };
  }
}
