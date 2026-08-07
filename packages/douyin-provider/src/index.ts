import type {
  CapabilityCode,
  DouyinAccount,
  Interaction,
  Video,
} from "@tiktokcontrol/contracts";

export interface TokenGrant {
  accessToken: string;
  refreshToken: string;
  openId: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
  grantedScopes: string[];
}

export interface ProviderPage<T> {
  items: T[];
  cursor?: string;
  hasMore: boolean;
}

export interface DouyinProvider {
  readonly mode: "mock" | "official";
  createAuthorizationUrl(state: string): Promise<string>;
  exchangeAuthorizationCode(code: string): Promise<TokenGrant>;
  refreshAccessToken(refreshToken: string): Promise<TokenGrant>;
  getAccount(openId: string): Promise<DouyinAccount>;
  listVideos(accountId: string, cursor?: string): Promise<ProviderPage<Video>>;
  listComments(accountId: string, cursor?: string): Promise<ProviderPage<Interaction>>;
  replyToComment(interactionId: string, content: string): Promise<{ providerReplyId: string }>;
  sendDirectMessage(interactionId: string, content: string): Promise<{ providerReplyId: string }>;
  supports(accountId: string, capability: CapabilityCode): Promise<boolean>;
}
