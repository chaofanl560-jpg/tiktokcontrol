import { Injectable } from "@nestjs/common";
import { randomBytes, randomUUID } from "node:crypto";
import type { UserSession } from "@tiktokcontrol/contracts";

interface StoredSession extends UserSession {
  token: string;
  expiresAt: number;
}

@Injectable()
export class AuthService {
  private readonly sessions = new Map<string, StoredSession>();

  login(username: string, password: string): { session: UserSession; token: string } | null {
    const expectedUsername = process.env.DEV_ADMIN_USERNAME ?? "admin";
    const expectedPassword = process.env.DEV_ADMIN_PASSWORD ?? "admin123";
    if (username !== expectedUsername || password !== expectedPassword) {
      return null;
    }

    const token = `${randomUUID()}-${randomBytes(12).toString("hex")}`;
    const session: StoredSession = {
      id: randomUUID(),
      username,
      displayName: "总控管理员",
      role: "super_admin",
      token,
      expiresAt: Date.now() + 1000 * 60 * 60 * 12,
    };
    this.sessions.set(token, session);
    return { session, token };
  }

  getSession(token?: string): UserSession | null {
    if (!token) return null;
    const stored = this.sessions.get(token);
    if (!stored || stored.expiresAt < Date.now()) {
      this.sessions.delete(token);
      return null;
    }
    return this.toUserSession(stored);
  }

  logout(token?: string) {
    if (token) this.sessions.delete(token);
  }

  private toUserSession(session: StoredSession): UserSession {
    return {
      id: session.id,
      username: session.username,
      displayName: session.displayName,
      role: session.role,
    };
  }
}
