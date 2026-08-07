import { Body, Controller, Get, HttpCode, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { AuthService } from "./auth.service";

const COOKIE_NAME = "tc_session";

function tokenFrom(request: Request) {
  return request.cookies?.[COOKIE_NAME] as string | undefined;
}

@Controller("api/auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  @HttpCode(200)
  login(
    @Body() body: { username?: string; password?: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = this.authService.login(body.username ?? "", body.password ?? "");
    if (!result) {
      return { ok: false, code: "INVALID_CREDENTIALS", message: "账号或密码不正确" };
    }
    response.cookie(COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 12,
      path: "/",
    });
    return { ok: true, session: result.session };
  }

  @Get("session")
  session(@Req() request: Request) {
    return { session: this.authService.getSession(tokenFrom(request)) };
  }

  @Post("logout")
  @HttpCode(200)
  logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.authService.logout(tokenFrom(request));
    response.clearCookie(COOKIE_NAME, { path: "/" });
    return { ok: true };
  }
}
