# 详细设计：抖音多账号运营中台

## 1. 设计目标

第一阶段建设一个以总控为主要使用者的运营平台，后续可以增加运营人员、只读人员和微信小程序。抖音应用及权限尚未准备完成时，系统仍需通过模拟数据完成页面和业务开发。

整体设计遵循以下原则：

- 所有抖音能力均通过统一接入层调用，页面不直接依赖抖音 SDK。
- 每项能力都有独立状态，未获批权限不会影响其他功能。
- PostgreSQL 是第一阶段唯一必需的基础服务。
- 第一版按单个服务端实例设计，不提前引入 Redis 和分布式系统。
- 数据真实性优先，缺失数据不能当作 0 展示。
- 评论和私信发送第一版必须人工确认。

## 2. 项目目录规划

```text
apps/
  web/                 React 电脑端管理网站
  api/                 NestJS API 和后台定时任务
packages/
  contracts/           前后端共享的请求、响应、枚举和错误类型
  douyin-provider/     抖音接入接口、数据转换、模拟和官方实现
  ui/                  管理端公共组件和设计变量
  config/              环境变量校验和能力定义
infra/
  local/               本地 Docker Compose 和数据库启动配置
prisma/
  schema.prisma        数据模型和迁移
openspec/
  changes/             产品与工程规格
```

管理端只能访问自己的服务端 API。抖音密钥、Token 和官方接口地址不能出现在浏览器代码中。

## 3. 本地运行架构

```text
响应式管理端
      |
      | JSON API
      v
NestJS 服务端 ---------------- 抖音接入层
      |                           |
      |                           +-- 模拟抖音实现
      |                           +-- 官方抖音实现
      |
      +-- PostgreSQL
      +-- 服务内定时调度器
      +-- Webhook 接收接口
```

PostgreSQL 同时保存业务数据、Job 状态、幂等记录和审计日志。Job 通过数据库行锁、执行租约和重试时间实现可靠处理。单实例阶段不需要 Redis；以后出现多实例或大量消息时，可以只替换任务队列实现。

## 4. 管理端页面规划

### 4.1 页面框架

- 电脑端使用左侧导航，手机浏览器改为抽屉导航。
- 顶部显示当前工作空间、账号筛选、同步健康状态和用户菜单。
- 表单使用适合阅读的内容宽度，数据表格和图表可使用全宽区域。
- 手机端表格改为紧凑列表，或允许横向滚动并固定关键列。
- 图表使用 ECharts，不使用复杂三维效果。
- 所有动态区域预留固定尺寸，避免加载时页面明显跳动。

### 4.2 登录页

- 第一阶段使用中台自己的用户名和密码登录。
- 第一个账号为 `super_admin` 总控。
- 登录成功后使用安全的 HttpOnly Cookie 保存 Session。
- 显示登录失败、账号停用和 Session 过期状态。

### 4.3 数据总览

页面内容包括：

- 日期范围和抖音账号筛选。
- 账号健康状态：正常、即将过期、已过期、权限不足、同步失败。
- 数据摘要：视频数、播放量（接口支持时）、点赞、评论、分享、待回复数。
- 最近 7 天和 30 天趋势。
- 多账号数据对比表。
- 最近同步时间和数据来源说明。

所有指标必须有可用状态：

```text
available     已获取，可以显示数值
pending       权限申请中
denied        权限被拒绝
expired       授权已过期
unsupported   当前接口不支持
```

例如完播率接口没有确认时，页面显示“暂不可用”，不能显示 `0%`。

### 4.4 抖音账号管理

账号列表展示：

- 头像、昵称、账号类型和内部备注。
- 授权状态和已获得 Scope。
- Token 到期时间。
- 最近同步时间和同步错误。
- 视频、评论、回复、私信等能力状态。

主要操作：

- 添加模拟账号。
- 生成真实抖音 OAuth 授权链接。
- 查看账号能力详情。
- 手动触发同步。
- 重新授权。
- 停用账号但保留历史数据。

### 4.5 视频分析

视频列表支持：

- 按账号、发布时间、同步状态和数据能力筛选。
- 搜索视频标题或内部备注。
- 展示封面、标题、发布时间、已支持指标和最近更新时间。
- 进入详情查看指标变化、每日增量和关联评论。

视频详情包括：

- 基础信息和抖音原始链接。
- 累计指标和每日增长。
- 趋势折线图。
- 数据新鲜度。
- 与同账号近期视频的对比。
- 未支持指标说明。

### 4.6 互动工作台

互动工作台统一处理评论和企业号私信：

- 评论、私信来源分栏。
- 待回复、已回复、失败、已忽略状态。
- 按账号、视频、处理人和时间筛选。
- 左侧消息列表，右侧查看上下文和回复区域。
- 支持选择固定话术后编辑。
- 发送后显示处理中、成功、重试中或失败。

账号没有企业私信权限时，不显示可操作的私信入口，并明确说明所需权限。

第一版禁止无人工确认的自动发送。规则引擎只负责推荐话术和预填内容。

### 4.7 话术中心

- 创建通用话术和账号专属话术。
- 设置分类、标签、关键词和启用状态。
- 支持有限变量，例如账号名称和运营人员名称。
- 变量必须使用白名单，不能执行脚本。
- 提供规则匹配预览，但预览不能发送消息。
- 保存话术修改历史和使用次数。

### 4.8 系统管理

- 用户与角色管理。
- 定时任务状态和执行历史。
- 同步记录和错误诊断。
- Webhook 接收与处理记录。
- 抖音能力状态和拒绝原因。
- 操作日志：操作人、动作、对象、时间和结果。

## 5. 服务端模块规划

```text
AuthModule              登录、Session、密码加密
UsersModule             用户、角色、工作空间成员
DouyinAccountsModule    抖音账号和能力状态
DouyinOAuthModule       OAuth state、回调、Token 刷新
VideosModule            视频目录和数据查询
InteractionsModule      评论、私信、分配和回复
TemplatesModule         话术和匹配规则
WebhooksModule          回调校验、签名、事件入库
SyncModule              轮询、快照、补偿和对账
JobsModule              PostgreSQL Job 执行
AuditModule             不可修改的操作审计
HealthModule            数据库、调度器和接入层健康检查
```

控制器只负责参数校验和 HTTP 响应，业务规则放在 Service 中，数据库查询集中在 Repository 中。抖音返回字段必须先转换成内部数据结构，不能直接返回给管理端。

## 6. 抖音接入层

统一接入接口规划如下：

```ts
interface DouyinProvider {
  createAuthorizationUrl(input: AuthorizationRequest): Promise<string>;
  exchangeAuthorizationCode(code: string): Promise<TokenGrant>;
  refreshAccessToken(refreshToken: string): Promise<TokenGrant>;
  getAccount(token: AccountToken): Promise<DouyinAccountProfile>;
  listVideos(input: ListVideosInput): Promise<Page<DouyinVideo>>;
  getVideoMetrics(input: VideoMetricsInput): Promise<MetricSet>;
  listComments(input: ListCommentsInput): Promise<Page<DouyinComment>>;
  replyToComment(input: ReplyCommentInput): Promise<ReplyResult>;
  sendDirectMessage(input: SendMessageInput): Promise<ReplyResult>;
  verifyWebhook(input: WebhookRequest): Promise<VerifiedWebhook>;
}
```

每个方法声明所需能力。能力不可用时，服务端返回统一的 `CAPABILITY_NOT_AVAILABLE`，并附带适合页面显示的原因。

预留环境变量：

```text
DOUYIN_MODE=mock|official
DOUYIN_CLIENT_KEY=
DOUYIN_CLIENT_SECRET=
DOUYIN_REDIRECT_URI=
DOUYIN_WEBHOOK_URL=
DOUYIN_REQUESTED_SCOPES=
DOUYIN_HTTP_TIMEOUT_MS=5000
DOUYIN_TOKEN_ENCRYPTION_KEY=
```

模拟模式只返回固定测试数据，不调用抖音。官方模式必须校验所有必要配置，缺少密钥时服务端拒绝启动，但错误日志不能打印密钥内容。

## 7. 数据库规划

### 7.1 用户与权限

- `users`：中台用户、密码摘要和启用状态。
- `workspaces`：管理边界，第一阶段只有一个默认空间。
- `workspace_members`：总控、运营人员和只读人员角色。
- `sessions`：可以撤销的登录会话。

### 7.2 抖音账号

- `douyin_accounts`：抖音 Open ID、资料、账号类型、授权状态和最近同步时间。
- `douyin_tokens`：加密后的 access token、refresh token、到期时间和撤销时间。
- `account_capabilities`：每个账号的能力状态、来源、检查时间和原因。
- `oauth_states`：一次性 OAuth state、到期时间和使用状态。

### 7.3 视频与指标

- `videos`：视频 ID、账号、标题、封面、发布时间和源数据摘要。
- `video_metric_snapshots`：视频、采集时间、指标名称、数值和数据时间。
- `metric_catalog`：指标定义与支持状态，用于区分“没有数据”和“数值为 0”。

指标以快照形式追加，不能每次覆盖。只有这样才能计算每日播放增长、点赞增长和趋势。

### 7.4 评论、私信和回复

- `interactions`：评论或私信、抖音消息 ID、发送人、内容、收到时间和处理状态。
- `interaction_replies`：回复内容、操作人、结果、幂等键、尝试次数和时间。
- `reply_templates`：适用账号、分类、正文、变量、启用状态和版本。
- `reply_rules`：关键词条件、优先级、话术、账号范围和人工确认要求。

### 7.5 运行记录

- `jobs`：任务类型、参数、状态、租约、尝试次数、下次执行时间和错误。
- `webhook_events`：消息 ID、签名结果、事件类型、处理状态和去重键。
- `sync_runs`：账号、资源、游标、开始结束时间、同步数量和错误。
- `audit_logs`：操作人、动作、对象、修改摘要、请求 ID 和结果。

抖音对象 ID 可能与具体 `client_key` 相关，因此数据库唯一约束需要包含应用标识，不能假设所有应用之间的对象 ID 通用。

## 8. 关键业务流程

### 8.1 账号授权

1. 总控点击添加抖音账号。
2. 服务端创建短期、一次性的 OAuth state。
3. 抖音接入层生成扫码授权地址。
4. 用户扫码后，抖音将 code 和 state 回调到服务端。
5. 服务端校验并消费 state，使用 code 换 Token。
6. Token 加密保存，然后获取账号资料和实际授权 Scope。
7. 系统创建首次同步任务，页面显示授权结果。

### 8.2 视频同步

1. 调度器创建账号视频同步任务。
2. 检查 Token 和视频列表能力。
3. 使用上次游标增量获取视频。
4. 按抖音视频 ID 新增或更新视频。
5. 将支持的指标写入带时间的快照。
6. 保存游标、同步数量、数据时间和失败信息。

### 8.3 评论回复

1. 运营人员选择话术并编辑回复。
2. 服务端检查角色、账号、能力、内容和发送频率。
3. 创建带幂等键的待发送记录。
4. 立即调用抖音回复接口，不等待定时任务。
5. 保存成功或失败结果并更新收件箱。
6. 网络类错误创建延迟重试；权限错误不重复重试。

## 9. 不使用 Redis 的任务机制

- Job 保存在 PostgreSQL。
- Worker 使用数据库行锁领取任务。
- 每个任务有租约，服务崩溃后租约到期可重新领取。
- 重试采用逐步延迟，并限制最大次数。
- 回复和 Webhook 使用幂等键防止重复处理。

初始建议频率：

- 评论轮询：需要时每 1～3 分钟。
- 视频数据：每 30 分钟。
- Token 检查：每小时。
- 每日汇总：每天凌晨。
- 失败任务：根据错误类型延迟重试。

只有服务端部署多实例、任务明显堆积或 WebSocket 需要跨实例广播时，才引入 Redis。

## 10. 服务端 API 草案

```text
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/session

GET    /api/douyin/accounts
POST   /api/douyin/accounts/authorization
GET    /api/douyin/oauth/callback
POST   /api/douyin/accounts/:id/sync
GET    /api/douyin/accounts/:id/capabilities

GET    /api/dashboard/summary
GET    /api/videos
GET    /api/videos/:id
GET    /api/videos/:id/metrics

GET    /api/interactions
POST   /api/interactions/:id/replies
POST   /api/interactions/:id/ignore

GET    /api/reply-templates
POST   /api/reply-templates
PATCH  /api/reply-templates/:id

POST   /api/webhooks/douyin
GET    /api/system/jobs
GET    /api/system/sync-runs
GET    /api/system/audit-logs
GET    /api/health
```

列表接口统一使用稳定分页。服务端生成 OpenAPI 文档，并由管理端生成类型安全的 API 客户端。

## 11. 安全要求

- 密码使用 Argon2id 保存摘要。
- Web Session 使用 Secure、HttpOnly、SameSite Cookie。
- 修改数据的请求需要 CSRF 防护。
- OAuth state 随机、短期且只能使用一次。
- 抖音 Token 使用带认证的应用层加密。
- Webhook 必须校验签名并按消息 ID 去重。
- 回复接口必须检查角色、账号归属、频率和幂等键。
- 日志必须隐藏密钥、Token、授权 code 和不必要的私信正文。
- 正常业务 API 不能修改审计日志。

## 12. 测试与验证

- 单元测试：能力判断、指标转换、话术变量、重试策略和 Token 生命周期。
- 数据库集成测试：OAuth state、任务领取、事件去重和回复幂等。
- 接入层契约测试：模拟实现和官方实现返回同一内部结构。
- 组件测试：缺失指标、权限状态和错误提示。
- Playwright 流程：登录、添加模拟账号、筛选看板和回复评论。
- 每项真实抖音权限上线前必须进行人工接口验证。

## 13. 延后决定的事项

- 审核应用实际返回哪些视频指标。
- 评论采用 Webhook 还是轮询。
- 企业号私信具体 Scope 和账号资格。
- 微信小程序登录与消息提醒流程。
- Redis 和分布式 Worker 架构。
- 云厂商、域名、备案和正式部署。
