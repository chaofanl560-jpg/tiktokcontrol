# 矩阵台（TikTokControl）

矩阵台是一个面向抖音多账号运营的管理中台。项目目标是在同一个工作台中完成账号授权、数据汇总、视频分析、评论与私信处理、固定话术管理和同步任务监控。

当前仓库实现的是第一阶段可运行原型：管理端和 API 已可本地启动，内置 3 个模拟账号以及视频、互动、话术和任务数据，不需要先安装数据库。抖音官方接口、OAuth 回调和 PostgreSQL 持久化已经预留边界，但尚未接入真实生产数据。

## 当前状态

### 已实现

- 管理员登录和基于 HttpOnly Cookie 的本地会话
- 响应式电脑端管理页面，兼容手机浏览器
- 数据总览：核心指标、趋势图、账号排名、待回复数量
- 账号管理：连接状态、Token 到期时间、能力状态、手动同步
- 视频分析：视频列表、播放/点赞/评论/分享数据
- 互动工作台：评论与企业号私信筛选、选择话术、人工确认回复
- 话术中心：分类、关键词、启停状态和新增话术
- 系统状态：运行模式、同步任务和操作审计
- 抖音接入 Provider 接口，隔离 Mock 与官方 SDK/HTTP 调用
- PostgreSQL 的 Prisma 数据模型和本地 Docker Compose
- 中文 OpenSpec 方案、详细设计、规格和实施清单

### 仍为模拟或预留

- 当前数据保存在 API 进程内存中，重启后恢复为初始模拟数据
- “授权账号”返回模拟结果，尚未实现真实 OAuth 跳转与回调
- “同步”和“回复”只更新模拟状态，不会操作真实抖音账号
- PostgreSQL 模型已经定义，但当前 API 还没有通过 Prisma 读写
- 完播率和收藏量未在通用开放能力中确认，页面显示“暂不可用”，不会伪装成 0
- 普通账号评论能力与企业号私信能力都要以开放平台审核和账号实际授权结果为准
- 微信小程序尚未创建，后续复用同一套 API 并精简功能

## 技术架构

项目采用 pnpm Monorepo。前后端放在同一个仓库，但保持独立应用边界，便于共享类型、统一开发，也可以在部署时分别扩容。

```mermaid
flowchart LR
  WEB["React 管理端<br/>apps/web"] --> API["NestJS API<br/>apps/api"]
  MINI["微信小程序（后续）"] --> API
  API --> PROVIDER["DouyinProvider<br/>Mock / Official"]
  PROVIDER --> DY["抖音开放平台"]
  API --> DB["PostgreSQL<br/>Prisma"]
  API --> JOB["同步任务 / Webhook"]
```

### 管理端

- React 19 + TypeScript + Vite
- Ant Design 作为基础组件库
- ECharts 展示趋势和排名
- lucide-react 提供界面图标
- React Router 管理页面路由
- Vite 将 `/api` 代理到 `http://localhost:3000`
- 900px 以下切换为移动导航和紧凑布局
- Dockerfile 构建静态产物后由 nginx 托管，`/api` 反向代理到 API 容器

### 服务端

- NestJS 11 + TypeScript
- REST API，统一使用 `/api` 前缀
- HttpOnly Cookie 会话
- Dockerfile 内完成 `pnpm install`、`prisma generate`、`nest build`，容器启动时自动执行 `prisma migrate deploy`（Mock 模式无数据库时自动跳过）
- 抖音能力按账号保存，不根据系统全局配置猜测
- `DouyinProvider` 抽象官方平台调用，业务层不直接依赖某一个 SDK
- 后续通过 Prisma 接入 PostgreSQL
- 同步、回复、Webhook 处理均预留幂等、重试和审计模型

### 数据存储

PostgreSQL 用来长期保存账号授权信息、加密 Token、视频、指标快照、评论/私信、回复记录、话术、任务状态和审计日志。数据库不是用来直接“实时通信”，而是作为中台可靠的业务记录。

当前阶段不使用 Redis。前期数据量小，任务队列和锁可以先基于 PostgreSQL 实现，减少一个需要部署和维护的服务。出现多实例并发、高频队列或缓存压力后，再引入 Redis/BullMQ。

### 同步与实时消息

- 视频指标适合定时增量同步，不需要每分钟全量抓取
- Token 刷新应在到期前由后台任务执行
- Webhook 能覆盖的事件优先由 Webhook 接收
- 评论事件若官方没有开放稳定 Webhook，则按权限允许的频率轮询
- 企业号私信依赖企业号能力和专项审核，不能假设所有账号都可用
- 回复请求先记录幂等键和发送状态，再调用官方接口，失败后按策略重试

## 目录结构

```text
.
├─ apps/
│  ├─ api/                         # NestJS 服务端
│  └─ web/                         # React 管理端
├─ packages/
│  ├─ contracts/                   # 前后端共享 TypeScript 协议
│  └─ douyin-provider/             # 抖音接入抽象
├─ prisma/
│  └─ schema.prisma                # PostgreSQL 数据模型
├─ infra/local/
│  └─ docker-compose.yml           # 本地 PostgreSQL
├─ openspec/changes/
│  └─ plan-douyin-account-operations-platform/
│     ├─ proposal.md               # 项目提案
│     ├─ design.md                 # 详细架构设计
│     ├─ tasks.md                  # 实施任务
│     └─ specs/                    # 功能规格
├─ .env.example
├─ package.json
└─ pnpm-workspace.yaml
```

## 环境要求

- Node.js 22 或更高版本
- pnpm 11
- Docker Desktop（可选，仅在本地运行 PostgreSQL 时需要）

检查版本：

```bash
node --version
pnpm --version
```

## 快速启动

当前 Mock 模式不依赖 Docker 和 PostgreSQL。

### Windows PowerShell

```powershell
pnpm install
Copy-Item .env.example .env
pnpm dev
```

### macOS / Linux

```bash
pnpm install
cp .env.example .env
pnpm dev
```

启动后访问：

- 管理端：http://localhost:5173
- API 健康检查：http://localhost:3000/api/health

默认开发账号：

```text
账号：admin
密码：admin123
```

只启动一个应用：

```bash
pnpm dev:api
pnpm dev:web
```

## 可选：启动本地 PostgreSQL

当前页面演示不要求数据库。开始实现持久化后，再执行：

```bash
docker compose -f infra/local/docker-compose.yml up -d
pnpm db:generate
pnpm db:migrate -- --name init
```

本地默认连接：

```text
postgresql://tiktokcontrol:tiktokcontrol@localhost:5432/tiktokcontrol?schema=public
```

停止容器但保留数据：

```bash
docker compose -f infra/local/docker-compose.yml stop
```

`docker compose down` 会删除容器和网络，但默认仍保留命名数据卷。不要执行 `down -v`，除非明确要删除本地数据库数据。

## 本地 Docker 一体化部署

仓库已提供 API 与管理端的 Dockerfile，可以连同 PostgreSQL 一起在本机构建镜像，后续迁移服务器时只需把仓库和镜像带过去重新 `up`。

```powershell
# 构建并启动数据库 + API + 管理端
docker compose -f infra/local/docker-compose.yml --profile app up -d --build
```

启动后访问：

- 管理端：http://localhost:8080
- API：http://localhost:3000/api/health

常用操作：

```powershell
# 重新构建镜像（改代码后）
docker compose -f infra/local/docker-compose.yml --profile app build

# 查看全部容器日志
docker compose -f infra/local/docker-compose.yml --profile app logs -f

# 停止（数据卷保留）
docker compose -f infra/local/docker-compose.yml --profile app down
```

说明：

- `--profile app` 才会启动 api 和 web；不加则只启动 PostgreSQL，方便本地开发直连数据库。
- API 镜像启动时若配置了 `DATABASE_URL` 会自动执行 `prisma migrate deploy`；未配置时按 Mock 模式直接运行。
- 环境变量默认读取宿主机 `.env`（同 `.env.example` 的变量名），敏感值不会进入镜像。
- 本地 http 访问时保持 `COOKIE_SECURE=false`；配置域名和 HTTPS 后改为 `true`，否则浏览器会拒收会话 Cookie。
- 迁移到新服务器：`git clone` 仓库后执行上面的 `up -d --build` 即可；如需保留数据，先 `docker run --rm -v tiktokcontrol_postgres:/data -v 备份目录:/backup alpine tar czf /backup/postgres.tar.gz -C /data .` 备份数据卷。

## 环境变量

先从 `.env.example` 创建 `.env`。主要配置如下：

| 变量 | 用途 | 当前建议 |
| --- | --- | --- |
| `DOUYIN_MODE` | `mock` 或 `official` | 开发阶段使用 `mock` |
| `DOUYIN_CLIENT_KEY` | 抖音网站应用 Client Key | 申请通过后填写 |
| `DOUYIN_CLIENT_SECRET` | 抖音网站应用 Secret | 仅保存在服务端 |
| `DOUYIN_REDIRECT_URI` | OAuth 回调地址 | 必须与开放平台配置一致 |
| `DOUYIN_WEBHOOK_URL` | Webhook 公网地址 | 上线并通过 HTTPS 后填写 |
| `DOUYIN_REQUESTED_SCOPES` | 请求的权限集合 | 以审核通过项为准 |
| `DOUYIN_TOKEN_ENCRYPTION_KEY` | Token 加密密钥 | 正式环境必须使用强随机值 |
| `DEV_ADMIN_USERNAME` | 本地管理员账号 | 默认 `admin` |
| `DEV_ADMIN_PASSWORD` | 本地管理员密码 | 默认 `admin123` |
| `SESSION_SECRET` | 会话安全配置 | 正式环境必须更换 |
| `COOKIE_SECURE` | 会话 Cookie 是否走 HTTPS Secure | 仅 HTTPS 部署时设 `true` |
| `DATABASE_URL` | PostgreSQL 连接串 | Docker 默认值已提供 |

不要提交 `.env`、Client Secret、Access Token、Refresh Token 或用户私信内容。`.gitignore` 已忽略所有目录下的 `.env` 系列文件（仅保留 `.env.example`），`.dockerignore` 同样排除，敏感配置不会进入镜像。

## 安全机制

当前原型阶段已内置的安全防护：

- **会话 Cookie**：HttpOnly + SameSite=Lax，前端无法读取；`COOKIE_SECURE=true` 时强制 HTTPS 传输
- **登录防爆破**：同一账号 5 分钟内失败 5 次后锁定 5 分钟
- **CORS**：仅允许 `WEB_ORIGIN` 配置的来源携带凭证
- **nginx 安全头**：`X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy: strict-origin-when-cross-origin`
- **前端无 XSS 注入点**：不使用 `dangerouslySetInnerHTML` / `eval`，凭证不存 `localStorage`

已知局限（接入真实数据前需补齐）：

- 会话存内存，进程重启后失效（后续随 Prisma 持久化）
- 无 CSRF Token，依赖 SameSite=Lax 缓解
- `SESSION_SECRET`、`DOUYIN_TOKEN_ENCRYPTION_KEY` 已预留，正式接入 OAuth 时必须使用强随机值

## 常用命令

```bash
pnpm dev            # 同时启动 API 和管理端
pnpm build          # 构建全部应用
pnpm test           # 运行测试
pnpm typecheck      # TypeScript 类型检查
pnpm db:validate    # 校验 Prisma Schema
pnpm db:format      # 格式化 Prisma Schema
pnpm db:generate    # 生成 Prisma Client
pnpm db:migrate     # 创建并执行开发迁移
```

## 主要页面

| 路由 | 页面 | 用途 |
| --- | --- | --- |
| `/` | 数据总览 | 跨账号核心指标、趋势和排名 |
| `/accounts` | 账号管理 | 授权、连接状态、能力和同步 |
| `/videos` | 视频分析 | 视频指标检索和账号筛选 |
| `/interactions` | 互动工作台 | 评论/私信处理和话术回复 |
| `/templates` | 话术中心 | 管理固定回复内容和关键词 |
| `/system` | 系统状态 | 任务运行情况和审计记录 |

## 当前 API

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| `POST` | `/api/auth/login` | 管理员登录 |
| `GET` | `/api/auth/session` | 获取当前会话 |
| `POST` | `/api/auth/logout` | 退出登录 |
| `GET` | `/api/health` | 健康检查 |
| `GET` | `/api/dashboard/summary` | 看板汇总 |
| `GET` | `/api/douyin/accounts` | 账号列表 |
| `POST` | `/api/douyin/accounts/authorization` | 创建授权请求 |
| `POST` | `/api/douyin/accounts/:id/sync` | 手动同步账号 |
| `GET` | `/api/videos` | 视频列表 |
| `GET` | `/api/interactions` | 评论/私信列表 |
| `POST` | `/api/interactions/:id/replies` | 人工确认回复 |
| `GET/POST` | `/api/reply-templates` | 查询或创建话术 |
| `GET` | `/api/system/jobs` | 后台任务 |
| `GET` | `/api/system/audit-logs` | 操作审计 |

## 接入真实抖音开放平台

真实接入不能只把 `DOUYIN_MODE` 改成 `official`，还需要按顺序完成：

1. 使用满足要求的企业或个体工商户主体创建网站应用。
2. 申请账号信息、视频数据、评论读取/回复等实际需要的 Scope。
3. 每个被管理的抖音账号分别完成 OAuth 授权，不能只登录开发者账号一次。
4. 实现 `OfficialDouyinProvider`，完成授权 URL、code 换 Token、刷新 Token、视频/评论同步和回复。
5. Token 加密后按账号保存，记录授权 Scope、过期时间和撤销状态。
6. 增加 OAuth `state` 校验、回调处理、Webhook challenge/签名验证和消息 ID 去重。
7. 将 `PlatformService` 的内存数组替换为 Prisma Repository。
8. 根据平台限流设置增量同步频率、退避重试和告警。
9. 使用测试账号逐项验证收藏量、完播率、评论和私信的真实可用性。
10. 在生产环境使用 HTTPS、独立密钥、数据库备份和最小权限账号。

个人开发者账号可以用于前期调研和开发，但网站应用及部分数据/互动权限可能要求企业主体。私信能力通常受企业号和专项审核限制，最终以抖音开放平台控制台当前显示和审核结果为准。

## 后续实施顺序

1. 接入 Prisma Repository，让账号、话术和操作记录真正持久化。
2. 完成 OAuth state、回调、Token 加密和刷新任务。
3. 实现 `OfficialDouyinProvider` 的账号、视频和评论能力。
4. 增加数据库任务队列、轮询同步、Webhook 和幂等回复。
5. 完善权限角色、日志脱敏、限流、监控和备份。
6. 增加端到端测试和真实权限验收清单。
7. 创建微信小程序，优先提供看板、待回复列表和人工回复。

更细的产品边界、数据模型、时序和验收场景见 `openspec/changes/plan-douyin-account-operations-platform/`。
