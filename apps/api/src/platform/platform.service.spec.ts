import { describe, expect, it } from "vitest";
import { PlatformService } from "./platform.service";

describe("PlatformService", () => {
  it("returns a dashboard with supported and unavailable metrics", () => {
    const service = new PlatformService();
    const dashboard = service.getDashboard();
    expect(dashboard.kpis.videos.value).toBe(6);
    expect(dashboard.accountRanking).toHaveLength(3);
    expect(service.getVideo("video-1").metrics.completionRate.status).toBe("unsupported");
  });

  it("replies to comments and records the interaction", () => {
    const service = new PlatformService();
    const result = service.replyToInteraction("interaction-1", "感谢你的留言");
    expect(result.ok).toBe(true);
    expect(service.getInteractions(undefined, "replied")).toHaveLength(2);
    expect(service.getAudits()[0]?.action).toBe("回复评论");
  });

  it("allows private messages for an enterprise account with the capability", () => {
    const service = new PlatformService();
    const result = service.replyToInteraction("interaction-5", "你好");
    expect(result).toMatchObject({ ok: true });
  });
});

  it("blocks private messages while the account capability is pending", () => {
    const service = new PlatformService();
    const result = service.replyToInteraction("interaction-7", "你好");
    expect(result).toMatchObject({ ok: false, code: "CAPABILITY_NOT_AVAILABLE" });
  });

  it("rejects an empty reply", () => {
    const service = new PlatformService();
    expect(() => service.replyToInteraction("interaction-1", "")).toThrow(
      "回复内容不能为空",
    );
  });
