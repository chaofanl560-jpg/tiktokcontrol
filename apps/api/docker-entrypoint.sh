#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "[entrypoint] 执行数据库迁移 prisma migrate deploy"
  node_modules/.bin/prisma migrate deploy
else
  echo "[entrypoint] 未配置 DATABASE_URL，跳过数据库迁移（当前为 Mock 模式可直接运行）"
fi

exec node apps/api/dist/main.js
