import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthController } from "./auth/auth.controller";
import { APP_GUARD } from "@nestjs/core";
import { AuthService } from "./auth/auth.service";
import { SessionGuard } from "./auth/session.guard";
import { PlatformController } from "./platform/platform.controller";
import { PlatformService } from "./platform/platform.service";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ["../../.env", ".env"],
    }),
  ],
  controllers: [AuthController, PlatformController],
  providers: [
    AuthService,
    PlatformService,
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
})
export class AppModule {}
