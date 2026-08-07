import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "./auth.service";

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.path === "/api/health" || request.path.startsWith("/api/auth/")) {
      return true;
    }
    const token = request.cookies?.tc_session as string | undefined;
    const session = this.authService.getSession(token);
    if (!session) throw new UnauthorizedException("登录已失效，请重新登录");
    (request as Request & { user?: unknown }).user = session;
    return true;
  }
}
