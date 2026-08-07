import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import type { ReplyTemplate } from "@tiktokcontrol/contracts";
import { PlatformService } from "./platform.service";

@Controller("api")
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  @Get("health")
  health() {
    return { status: "ok", mode: process.env.DOUYIN_MODE ?? "mock", time: new Date().toISOString() };
  }

  @Get("dashboard/summary")
  dashboard(@Query("accountIds") accountIds?: string) {
    return this.platformService.getDashboard(accountIds ? accountIds.split(",") : undefined);
  }

  @Get("douyin/accounts")
  accounts() { return this.platformService.getAccounts(); }

  @Post("douyin/accounts/authorization")
  authorization() { return this.platformService.createAuthorization(); }

  @Get("douyin/accounts/:id/capabilities")
  capabilities(@Param("id") id: string) { return this.platformService.getCapabilities(id); }

  @Post("douyin/accounts/:id/sync")
  sync(@Param("id") id: string) { return this.platformService.syncAccount(id); }

  @Get("videos")
  videos(@Query("accountId") accountId?: string, @Query("query") query?: string) { return this.platformService.getVideos(accountId, query); }

  @Get("videos/:id")
  video(@Param("id") id: string) { return this.platformService.getVideo(id); }

  @Get("interactions")
  interactions(@Query("type") type?: "comment" | "direct_message", @Query("status") status?: "pending" | "replied" | "retrying" | "failed" | "ignored", @Query("accountId") accountId?: string) {
    return this.platformService.getInteractions(type, status, accountId);
  }

  @Post("interactions/:id/replies")
  reply(@Param("id") id: string, @Body() body: { content?: string }) {
    return this.platformService.replyToInteraction(id, body.content?.trim() ?? "");
  }

  @Get("reply-templates")
  templates() { return this.platformService.getTemplates(); }

  @Post("reply-templates")
  createTemplate(@Body() body: Partial<ReplyTemplate>) { return this.platformService.createTemplate(body); }

  @Get("system/jobs")
  jobs() { return this.platformService.getJobs(); }

  @Get("system/audit-logs")
  audits() { return this.platformService.getAudits(); }
}
