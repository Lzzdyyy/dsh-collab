# DSH Collab 功能实现概述

从用户看到的功能定位到代码。函数名是搜索入口，不绑定易漂移的行号。修改一致性、权限或投递规则前，先看[软件架构设计](ARCHITECTURE.md)；操作参数和配置示例见[使用手册](DETAIL.md)。以下路径相对于插件包，测试命令从插件包根目录运行。

## 功能索引

| 要改什么 | 主要入口 | 优先运行的测试 |
| --- | --- | --- |
| 创建、发现、加入、断开团队 | [setup.js](../setup.js) `createSetup / localTeams / rememberLocalTeam / persist`；[directories.js](../directories.js) `directoryActions` | [设置](../test/setup.test.js)、[目录](../test/directories.test.js) |
| 选择会话、归档、标题、保存后进入 | [client.js](../client.js) `Panel / loadSessions / saveSessions`；[setup.js](../setup.js) `sessionChoices`；[collaboration.js](../collaboration.js) `setEnrollment / publishSelection` | [设置](../test/setup.test.js)、[客户端](../test/client.test.js)、[宿主](../test/host-delivery.test.js) |
| 成员在线状态、名片、分工和权限 | [index.js](../index.js) `apply / installGuard`；[collaboration.js](../collaboration.js) `refreshActivity / memberView / editMember / perform` | [宿主](../test/host-delivery.test.js)、[协作](../test/collaboration.test.js)、[面板接口](../test/web.test.js) |
| 任务、依赖、认领、转派、插话或追加 | [client.js](../client.js) `taskFields / taskPayload`；[collaboration.js](../collaboration.js) `taskRequest / taskPage / updateTaskWake`；[dispatcher.js](../dispatcher.js) `planBatch` | [协作](../test/collaboration.test.js)、[普通投递](../test/ordinary-delivery.test.js)、[原生运行时](../test/native-runtime.test.js) |
| 讨论、邀请、提及、收件箱和已读 | [collaboration.js](../collaboration.js) `talkRequest / makeMessage / resolveMessageTargets / readingState / advanceReading` | [协作](../test/collaboration.test.js)、[客户端](../test/client.test.js) |
| 请求确认、接受、拒绝和报告结果 | [signals.js](../signals.js) `signalTarget`；[collaboration.js](../collaboration.js) `confirmationSummary`；[client.js](../client.js) `signalControls` | [信号](../test/signals.test.js)、[原生运行时](../test/native-runtime.test.js) |
| 唤醒策略、限流和可选公共分流 | [dispatcher.js](../dispatcher.js) `wakeKinds / scanState / cooling / notifyAgent / commitCursors / triage` | [普通投递](../test/ordinary-delivery.test.js)、[宿主](../test/host-delivery.test.js)、[原生运行时](../test/native-runtime.test.js) |
| 任务板、成员表等自动更新和草稿保护 | [web.js](../web.js) `createPanelChanges / teamRoute / panelLabels`；[client.js](../client.js) `Board / fetchPage / load / callBoard` | [面板接口](../test/web.test.js)、[客户端](../test/client.test.js)、[原生运行时](../test/native-runtime.test.js) |
| 工作区映射、创建本机会话、建议锁 | [collaboration.js](../collaboration.js) `perform` 的 `team_workspace` 分支、`normalizeResourceScope / leasePage / leaseReply` | [协作](../test/collaboration.test.js)、[面板接口](../test/web.test.js) |
| 大历史、并发写、数据迁移与恢复 | [store.js](../store.js) `TeamStore`；[setup.js](../setup.js) `manageFolders` | [存储性能与隔离](../test/store-performance.test.js)、[迁移](../test/migration.test.js)、[协作](../test/collaboration.test.js) |

## 四个工具和面板的差别

工具声明在 [index.js](../index.js) 的 `tools`，执行进入 `collab.perform(tool, args, exec)`。面板不直接执行任意工具；[web.js](../web.js) 的 `actions` 是更小的白名单。增加一个 Agent 动作不代表应该同时在页面开放。

| 工具 | 面板 `perform` 允许的动作 | 另有的工具动作 |
| --- | --- | --- |
| `team_find` | `list`、`profile`、`set_profile`、`architecture`、`set_architecture`、`assign_role` | `templates`、`role_card` |
| `team_task` | `list`、`get`、`create`、`update`、`complete`、`reopen` | `claim` |
| `team_talk` | `threads`、`read`、`start`、`brainstorm`、`reply`、`mark_read` | `send`、`inbox`、`close` |
| `team_workspace` | `list`、`status` | `map`、`create_session`、`acquire`、`renew`、`release` |

连接设置、选会话、迁移和 owner 的 `edit_member` 是独立面板动作，不属于上述工具。面板读取失败仅获得安全错误码，Agent 工具可能另有 `error.details`。排错时先确定是哪个入口，不要把工具回执格式直接套到面板请求。

## 关键功能如何工作

### 连接、成员和权限

- **列表为空**：先看 `status` 的 `configured / issue`、本机 `enrolledSessionIds`，再看 `agents.get(sessionId)`。已发现团队、已加入团队、已入队、当前在线是四种不同状态。设置页可选择合格的离线会话，不会为它启动模型。
- **候选列表慢**：活跃用户会话先从本地注册表取，保存时只验证新增 ID。需要离线候选才枚举历史；缺失标题按最多 50 个一批补查。侧栏已有标题时跳过相应冷读取。公开标签和本机补充标题不可混写。
- **状态变更**：`running → generating`，`idle → idle`，其他在线状态为 `unknown`。Host 每 25 秒核对；未变化时约 45 秒后才需续写，在线记录的默认有效期为 90 秒。过期或显式下线显示 `offline`。`refreshActivity` 只合并等待取锁期间的更新，锁内重新采样；已开始落盘的状态不能吞掉下一次变化。
- **职责和权限**：模板有 `software / game / blank`。同一模板编辑保留仍有效的分配，换模板清空原分配。`set_profile.role` 只改公开标签，`assign_role` 改团队分工，`edit_member` 才能改权限或个人职责。修改限制时同时测 Agent 工具、owner 管理入口和 DSH 守卫。

### 任务与投递

1. `list` 返回摘要；`get` 取完整描述与 `unmetDependencies`。`claimableOnly` 只筛选未分配或归调用者、状态为 `pending` 且直接前置均 `completed` 的任务。列表不预留任务。
2. `create` 默认 `pending + append`。`claim` 进入 `in_progress`，`complete` 到 `completed`，`reopen` 回 `pending`；`update` 还可设 `blocked / cancelled` 等状态。已有任务修改要传该任务的 `expectedRevision`；直接前置重开不一定改变本任务版本，必须在写锁内再检查依赖。`blockedBy` 是依赖关系，`blocked` 是显式任务状态。
3. `updateTaskWake` 记录他人指派、转派、重新打开、切到阻塞等触发原因。修改标题或说明不是重新通知的开关；`writeScopes` 也不会自动申请租约。依赖未满足的待办保留指派进度；下一次扫描按最新负责人和状态决定是否通知。
4. `deliveryMode: 'interrupt'` 要求 `steer`，`'append'` 走 `followup`；旧参数 `interruption` 若同时出现必须一致。看板显示已创建只证明存储提交，不证明接收方已开始。修改限流前看[调度和限流](ARCHITECTURE.md#调度和限流)。

### 讨论、已读与结构化确认

`start` 和 `brainstorm` 共用线程模型。明确目标用 `toAgentId: memberId`，邀请名单用 `participants`。`@` 解析使用已入队成员和词边界；有歧义时不要猜收件人。`inbox` 汇总定向、提及及参与线程，`read` 查看线程。二者不会隐式标记已读。

| 动作 | 改变什么 | 不改变什么 |
| --- | --- | --- |
| `mark_read(threadId, messageId)` | 当前成员、指定线程内的已收进度，只前进 | 待确认请求、自动投递游标、任务状态 |
| `signal.status = requested` | 新建全队唯一 `requestId`，必须明确指向另一位成员 | 对方权限、任务负责人 |
| `accepted` | 表示已接单，结束“待首次答复”计数，仍可继续报告结果 | 不等于已完成 |
| `rejected / completed / failed` | 终结同一请求，不接受后续状态覆盖 | 不自动完成或取消任务，不证明外部动作已发生 |

响应必须在原线程，由原接收人发给原请求者。可直接给出终态，也可先 `accepted`，不能重复 `accepted`。每次新动作使用新的 `operationId`，沿用同一 `requestId`。只有明确收件人的结构化信号有插话资格；旁观者和普通文字不升级。`confirmationSummary` 从消息推导，不要再维护一套可漂移的确认表。

例如，A 的请求和 B 的回执分别调用 `team_talk`。下面的成员 ID、线程 ID 和编号都是占位示例；第二步应取第一步实际返回的 `result.id`。

```json
{"action":"start","topic":"接口复查","toAgentId":"review:session-b","operationId":"a-1","signal":{"requestId":"review-42","status":"requested"}}
```

```json
{"action":"reply","threadId":"<第一步返回的线程 ID>","operationId":"b-1","signal":{"requestId":"review-42","status":"completed","response":"已核对接口字段"}}
```

### 看板、工作区和租约

- `Board` 依据当前列表的 `changeToken` 发条件读取。正常显示「有变化时」；旧宿主或降级时显示「约 5 秒」。检查暂停原因后再判断是否漏更新：编辑、阅读线程、展开历史、追加分页、隐藏页面都可能暂停。列表更新不能清除输入，也不能重放写请求。
- 任务草稿与讨论草稿分开保存。讨论筛选只依据已加载的主题、预览、`unreadCount` 和确认摘要；筛选不改已读。仅 `canMarkRead` 为真且有已加载的未读来信时显示操作，提交最后一条这样的来信 ID；权限在 Host 写事务中再次校验。
- 列表继续加载使用响应的 `nextAfter…`；任务和线程面板还带 `nextPriority → afterPriority`，避免锚点刚完成或刚被回复后跳过下一组数据。不要用本地数组长度充当分页位置。
- `map` 只在当前 Host 解析或创建原生 Workspace。旧版读取 `workspace.path`，有 `defaultEnvironmentId` 时改用 `workspaceRegistry.environments.mainDirectory(id)`，目录不是绝对路径则拒绝创建会话。`create_session` 显式新建会话并在支持时调用 `workspace.attachSession(session.id)`，不发消息、不自动入队、不改默认会话。若创建成功但归属未确认，返回 `attachment: 'unconfirmed'` 和会话 ID，先核对，不直接重试。
- 建议锁把路径分隔符统一为 `/`、转小写、禁止绝对路径和 `..`，父子范围冲突。`acquire` 同一有效租约不会自动延长；`renew / release` 要带原代次 `expectedGeneration`。默认 90 秒，可配置 15–3,600 秒。编辑器和外部命令不受建议锁强制约束。

## 修改时如何选择测试

| 改动 | 同步核对 | 必做反例 |
| --- | --- | --- |
| 增加任务字段 | `tools` schema → `taskRequest` → 创建和更新 → 存储校验 → 列表与详情 → `taskPayload` 与双语文案；如需入箱再改 `taskEnvelope` | 旧记录缺字段；同一 `operationId` 不同值；旧版页面更新不抹掉新字段 |
| 增加确认状态 | `SIGNAL_STATUSES`、`signalTarget`、`confirmationSummary`、`signalLabel`、`signalControls` 和工具枚举 | 非接收人响应、跨线程、终态后再写、普通文字冒充确认 |
| 修改调度或分类 | `wakeKinds`、`taskWakeTrigger`、`planBatch`、冷却和游标；实际 Host 输入必须保留合法 `UserMessage` | 空闲与生成中各测一次；普通积压中夹确认；投递失败、重启、取消、归档、静默策略 |
| 改共享结构或缓存 | `TeamStore.#read`、`update / updateSnapshot`、写入上限、旧格式样例、迁移恢复和 `observe` | 同版本等长替换；失败草稿不可泄漏；文件大于 8 MiB；过期锁和并发写 |
| 增加面板动作 | `actions` 与 `readOnly` 分类、入队检查、请求取消、中文和英文提示、可见性与旧 Host 降级 | guest 拒绝；旧 `generation` 不可写；切换团队后迟到结果不得覆盖草稿 |

## 故障定位

| 现象 | 先检查 | 避免 |
| --- | --- | --- |
| `NO_SESSION / NOT_ENROLLED` | 当前浏览器对应哪一个 Host；原对话是否已成功加载；本机选择和 `enrollmentScope` 是否匹配 | 为消除错误自动加入所有会话 |
| `STALE_TEAM / SETUP_BUSY` | 先保留输入，重新获取 `status`，核对团队和实例，再重新打开面板 | 把旧草稿静默写入新团队 |
| `REVISION_CONFLICT` | 重读目标，区分任务、架构、成员策略和租约的编号 | 用团队总版本覆盖局部版本 |
| `OPERATION_CONFLICT / OPERATION_UNVERIFIED` | 核对原写入结果、调用者和参数。仅完全相同的请求才重用原编号 | 直接换新编号重复不可逆操作 |
| 已有消息却没有回复 | 分开看团队写入、接收资格与策略、投递游标、DSH 入箱、模型处理和明确回执 | 把已读或游标前进当成执行完成 |
| `STORE_BUSY / STORE_RELEASE_FAILED` | 核实写进程与当前快照；释放失败时写入可能已经生效 | 自动删锁或重复执行 |
| `MIGRATION_PENDING / TEAM_MOVED` | 核对原目录、目标和迁移编号，按[迁移与恢复](DETAIL.md#安全迁移团队数据)操作 | 手工复制回旧目录制造双写 |
| `STORE_LIMIT / TEAM_LIMIT / THREAD_LIMIT` | 区分字节、团队记录、单线程上限；先备份，单线程满可新开线程 | 期望迁移原团队后容量重置 |

## 回归与验收

**第一层：快速本地回归。** Node.js 22，无需额外测试框架。以下命令从插件根目录运行，可先跑相关文件再跑全量。没有原生安装路径时，原生测试会标为跳过。

```sh
node --test test/ordinary-delivery.test.js test/signals.test.js
node --test test/client.test.js test/web.test.js
node --test test/store-performance.test.js test/large-store.test.js test/migration.test.js
node --test --test-reporter=spec "test/*.test.js"
```

**第二层：原生 DSH 契约。** [原生夹具](../test/native-runtime.test.js) 加载真实 Cordis、AgentLoop、收件箱、工作区和连接处理器，使用隔离目录、内存会话与可控模型。`DSH_INSTALL_DIR` 要指向包名为 `@deepseek-ai/dsh` 的目录，不是版本根目录或用户 profile。逐版运行时同时更换路径和 `DSH_TEST_VERSION`，使用符合该版本要求的 Node.js。以下为 PowerShell 示例：

```powershell
$env:DSH_INSTALL_DIR = 'C:\<版本目录>\node_modules\@deepseek-ai\dsh'
$env:DSH_TEST_VERSION = '0.3.0-rc.1'
node --test --test-reporter=spec test/native-runtime.test.js
$env:DSH_COLLAB_BENCH = '1' # 可选：另测 5,000 条长消息、单读与六路并发的中位耗时
node --test --test-reporter=spec "test/*.test.js"
npm.cmd pack --dry-run --ignore-scripts
```

检查失败数和跳过数，特别注意原生用例是否真的运行。`pack --dry-run` 仅检查分发文件范围，不发布。仓库的测试文件不在插件包 `files` 清单中，应在源码树运行。

**第三层：双实例手工验收。** 使用隔离测试团队或经授权的测试会话。先让两个 Host 都加载本次代码，再刷新两端页面。记录唯一测试编号，避免与历史事件混淆。不要把成千上万条压力数据写进日常团队。

| 场景 | 做法 | 验收点 |
| --- | --- | --- |
| 普通消息与确认 | 同一收件人先发普通 A，约 200 ms 后发普通 B，紧跟定向确认 Q；分别在空闲和生成中测试 | 普通消息不越序；名额可用时 B 不必等完整 10 秒。生成时 Q 可在下一步接入，B 在下一轮；原请求不被取消。 |
| 任务和依赖 | 追加指派一个有前置的待办，再完成前置；另测插话任务 | 依赖满足前不消耗指派；满足后送给最新负责人。旧版本更新被拒绝。 |
| 面板同步 | 两端打开当前列表，另一端改任务、活动状态或已读；再在本端编辑、翻页、隐藏、返回 | 支持变化通知时无需等固定轮询；纯游标提交不触发刷新循环。草稿不被覆盖，旧页面不能跨团队写入。 |
| 断开与恢复 | 保留入队选择，关闭接收对话、发送一条定向消息，再打开；分开测试撤销后重新加入 | 普通离线可补收；重新加入不自动补发加入前积压。核对线程、任务和独立事件 ID。 |

**计时分段。** 用同一事件 ID 关联发送提交、DSH 入箱、模型首次处理和回执写入；页面以另一端提交到可见列表实际变化单独计时。不要用模型回复时间替代入箱时间，也不要把接口响应当成浏览器绘制时间。性能对照应固定历史大小、消息间隔、运行状态、冷热缓存和样本数，报告中位数与异常情况。
