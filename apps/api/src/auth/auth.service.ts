import { Injectable } from "@nestjs/common";
import { randomBytes, randomUUID } from "node:crypto";
import type { UserSession } from "@tiktokcontrol/contracts";

interface StoredSession extends UserSession {
  token: string;
  expiresAt: number;
}

interface FailedAttempt {
  count: number;
  windowStartedAt: number;
  lockedUntil: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const FAILED_WINDOW_MS = 5 * 60 * 1000;
const LOCK_MS = 5 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly sessions = new Map<string, StoredSession>();
  private readonly failedAttempts = new Map<string, FailedAttempt>();

  login(username: string, password: string): { session: UserSession; token: string } | { locked: true } | null {
    const attempt = this.failedAttempts.get(username);
    if (attempt && attempt.lockedUntil > Date.now()) {
      return { locked: true };
    }

    const expectedUsername = process.env.DEV_ADMIN_USERNAME ?? "admin";
    const expectedPassword = process.env.DEV_ADMIN_PASSWORD ?? "admin123";
    if (username !== expectedUsername || password !== expectedPassword) {
      const now = Date.now();
      const current = attempt && now - attempt.windowStartedAt < FAILED_WINDOW_MS
        ? attempt
        : { count: 0, windowStartedAt: now, lockedUntil: 0 };
      current.count += 1;
      if (current.count >= MAX_FAILED_ATTEMPTS) {
        current.lockedUntil = now + LOCK_MS;
      }
      this.failedAttempts.set(username, current);
      return null;
    }
    this.failedAttempts.delete(username);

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
