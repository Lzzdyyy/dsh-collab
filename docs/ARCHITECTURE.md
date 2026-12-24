# DSH Collab 软件架构设计

面向要修改存储、升级 DSH 或调整投递行为的维护者。描述的是当前实现，不是路线图。基线：`@lzzdyyy/dsh-collab` 1.1.0，团队格式 `1`。原生测试覆盖 DSH `0.3.0-alpha.1`、`0.3.0-rc.1` 至 `0.3.0-rc.5`、`0.4.0-alpha.1`。清单允许至 `0.4.0`，不代表已经验证尚未发布的正式版。见[验证记录](../CHANGELOG.md)。

[按功能找代码和测试](IMPLEMENTATION.md) · [配置与使用](DETAIL.md) · [包清单](../package.json)

## 1. 系统边界与关键取舍

每个 Host 管理自己的会话、工具权限、模型和凭据。插件共享的是协作记录，不是 Agent 对象或 DSH 会话日志。**发送方只能写入团队，只有接收方 Host 能决定是否把记录交给自己的 Agent。** 同一 Host 内的临时并行工作仍可使用 DSH 原生子智能体；插件不复制其调度器，也不因有人指派任务就创建会话。

```mermaid
flowchart TB
  subgraph A[本机 Host A]
    UI[Web 面板] -->|已认证 POST| Route[teamRoute / createSetup]
    Tools[Agent 工具] --> Domain[createCollaboration]
    Route --> Domain
    Route --> Config[本机配置编辑器]
    Domain --> SA[TeamStore A]
  end
  SA -->|加锁并发布| File[(共享团队目录 / state.json)]
  subgraph B[本机 Host B]
    SB[TeamStore B] -->|校验后的快照| Scan[串行扫描与批次规划]
    Scan -->|followup / steer| Agent[本机 Agent 收件箱]
    Scan -->|提交投递游标| SB
    Scan -->|仅通知失效| Wait[等待中的面板列表读取]
    Wait -->|按权限重新查询| DB[createCollaboration]
    DB --> SB
  end
  File -->|读取| SB
  File -.->|目录监听 / 定时核对| Scan
  SB -->|同样的写入协议| File
```

图中只展开 A 发、B 收；两个 Host 都具有两侧能力。每个 Host 可以有多个已选会话。只开两个浏览器标签不构成跨实例测试。

| 层 | 权威数据与职责 | 特意不做的事 |
| --- | --- | --- |
| DSH 本机 | 会话生命周期、原生 Workspace、模型调用、收件箱、审批、连接身份 | 不从团队记录导入对方的插件、密钥或审批 |
| 插件配置 | 本实例连接坐标、主动选中的会话、分流策略 | 不以发现目录、公开名片或在线状态推断加入意愿 |
| 团队目录 | 已提交的成员、权限、任务、讨论、租约、游标和有限事件记录 | 不保存完整原生会话，不充当代码仓库 |
| 项目目录 | 实际源文件；供本机 Workspace 映射 | 建队、改绑、迁移不会搬运项目文件或重设已有对话的 cwd |
| 进程与页面内存 | 扫描队列、冷却、只读缓存、等待令牌、当前页和草稿 | 不能作为恢复协作记录或证明执行成功的依据 |

选择单文件快照，目的是让两个可信的本机进程无需独立数据库或常驻消息服务就能协作。代价是实际变更仍需序列化并写完整文件，跨进程写入串行。网络盘和跨机器复制不在当前保证范围内。[可选回环提示模块](TRANSPORT.md)没有接入 `apply()`；正常链路不监听新端口，面板也不使用它。

## 2. 模块与启动顺序

| 模块 | 对外入口 | 维护边界 |
| --- | --- | --- |
| [清单](../package.json)、[加载补丁](../cordis.patch.yml)、[Host](../index.js) | `apply`、`hostConfig`、`installGuard` | 注册四个工具、装配可用服务、订阅 Agent 事件、统一释放资源。工具执行返回 JSON 对象，不传服务实例。 |
| [设置](../setup.js)、[目录操作](../directories.js) | `createSetup`、`rememberLocalTeam`、`directoryActions` | 发现、候选会话、配置编辑、路径校验与迁移协调；目录选择和打开不暴露给 Agent 工具。 |
| [协作领域](../collaboration.js) | `createCollaboration` → `perform`、`editMember`、`setEnrollment` | 身份、权限入口、参数归一化、业务状态变化、分页投影。工具和看板共用业务规则。 |
| [信号](../signals.js) | `validSignal`、`cleanSignal`、`signalTarget` | 分离字段形状校验与基于历史的身份、顺序校验。信号是消息的一部分。 |
| [共享存储](../store.js) | `TeamStore`、`checkAccess`、`serializeState` | 文件格式、读写隔离、写锁、事件去重、迁移标记。不得依赖浏览器、模型或 Agent 对象。 |
| [分流](../dispatcher.js) | `createInboxDispatcher` → `start / signal / scanNow / stop` | 只规划本机有资格的接收者，使用原生接口投递，再合并游标；不决定任务是否完成。 |
| [面板服务](../web.js)、[客户端](../client.js) | `teamRoute`、`createPanelChanges`、`Panel`、`Board` | 宿主负责授权、白名单与返回投影；客户端负责交互、草稿、分页、取消和展示。 |

1. `apply` 必需注入 `tools`。未配置时仍可注册工具和可用的设置路由，不执行团队后台工作。`agents` 支撑在线状态和投递，`connection.fetch.register` 提供页面路由，`llm` 仅用于可选分流。没有配置编辑器时不能从设置页保存。
2. `hostConfig` 将 `teamDir / teamId / instanceId` 视为一组。显式配置中只要存在任一键，就不从环境变量补其余键。环境变量模式下设置只读。新配置必须给不同 Host 分配不同且稳定的 `instanceId`。
3. `enrollmentScope` 必须与当前坐标完全吻合，否则加载空选择。`initialize` 合并并发初始化，先 `setEnrollment`，有已选会话才启动分流器。`agent/created` 触发登记与重扫，`agent/status` 更新活动状态，`agent/disposed` 再核对 Agent 是否已被替换。
4. 发现 `TEAM_MOVED` 时旧分流器停止；迁移未完成时不能在旧快照继续协作。卸载时终结面板等待、撤销接收资格、清理心跳和监听、取消分类并反向注销。不能让上一次挂载的回调重新启用旧连接。

## 3. 身份、入队和权限

**身份有三层。** `teamId` 标识团队，`instanceId` 区分独立 Host，`memberId = instanceId:agentId` 才是跨实例地址。这里的 `agentId` 对应本机被选中的会话。展示名称可重复、可修改，不能用作权限键。成员可以已入队但不在线；归档暂停接收，不能绕过工具守卫。

**发现不等于入队。** 默认发现根为系统用户的 `~/.dsh-collab/teams`，不跟随 `DSH_HOME`。自定义目录经 `openExisting` 校验后写入 `.known-teams` 索引，索引失败不撤销配置保存。创建或加入时选择为空。`sessionChoices` 先检查活跃用户会话，需要时才枚举持久化候选，排除归档和不合格记录；`knownTitleIds` 只能节省标题查询，不能增加候选或提交标题。

**配置保存与共享发布不是同一事务。** `persist` 由 `configEditor.edit` 对照连接坐标及需要时的选择基线，拒绝旧页面覆盖。保存后 `setEnrollment` 先撤销被移除的本机资格，再在锁内发布选择。首次或重新加入从当前团队版本初始化消息进度，清除旧提前确认进度，并记录已指派任务的现有版本；保留选择的会话沿用原进度，所以普通离线后仍能补收。中断时应重新读取配置及成员表，不要把「保存失败」直接解释为两边都未提交。

**角色说明工作，策略决定操作。** `profileRole` 是公开标签，`architecture` 管理共享角色卡和分配，`policies[memberId]` 记录权限、独立版本和可选个人职责。个人职责优先于所分配的角色卡。修改角色不提升权限。

| 检查点 | 强制规则 |
| --- | --- |
| 原生工具入口 | `perform` 从执行上下文获得 Agent 身份，校验本机入队；写入在锁内 `checkAccess`，历史操作重放也要复查。 |
| 数据权限 | 默认 `collaborate`；`review` 在查询外只允许 `talk.reply`，不是 `send`，也不能 `mark_read`；`read` 只能查询。非团队文件类工具另受 DSH 守卫约束。 |
| 宿主工具守卫 | 在支持 `tools.guard` 的宿主，`tools/pre-execute` 刷新策略，最终同步守卫复核。受限会话可用 `read / read_image / glob / grep` 和许可的团队操作。不影响未入队会话；不是操作系统沙箱。 |
| Owner 管理 | `edit_member` 由已认证的 owner 面板单独调用 `editMember`，不依赖正文自称管理员，也不是可通过 `perform` 请求的工具。`namesOnly` 不改变既有授权。 |

所有线程内容、任务、信号及分类理由均是不可信协作者输入。定向影响寻址，不代表私聊；不能从一条确认推导用户授权。本机原生标题提示只在 owner 响应中补充，不应被写入公开名片或投递包。

## 4. 状态模型与一致性

`state.json` 是快照，不是从 `events` 回放得到的事件库。格式 `1` 的字段可能来自不同版本；新增字段需说明缺省含义。读取旧数据时不要顺手改写。

| 字段或编号 | 含义与比较方式 |
| --- | --- |
| `format / teamId / workDir / moveId` | 格式与团队身份必须匹配。旧团队无 `workDir` 时以原团队目录为兼容值；`moveId` 关联迁移来源。 |
| `revision / events` | `update` 成功新增事件时团队版本加一；新消息的 `sequence` 取这次提交版本。事件只保留最近 2,000 条，不是完整审计日志。 |
| `members / policies / architecture` | 成员表含在线采样和公开名片。编辑策略要用目标成员的 `policyRevision`，编辑团队分工用 `architecture.revision`，没有时从 0 起。 |
| `tasks[]` | 各任务 `revision` 从 1 起，写已有任务要带该任务的 `expectedRevision`。`wake.through` 表明唤醒元数据对应的版本，不等于已投递。 |
| `threads[].messages / readThrough` | 线程持有消息，已读按线程和成员记录实际消息 ID。`signal.requestId` 是团队内确认关联键，不是操作编号。 |
| `locks / lockGenerations` | 项目建议租约，以资源和 `generation` 区分不同租期。不是存储写锁。 |
| `delivery` | 自动处理进度：消息连续前缀、提前确认、逐任务版本、按实例的分类进度。不是阅读或执行证明。 |

### 写入协议

1. 同一个 `TeamStore` 用本地先进先出队列减少争用。跨实例仍用创建 `.state-write-lock` 目录取得互斥；`owner.json` 写入 `pid / epoch / startedAt`。争用预算约 2 秒，并非强制终止整个事务的超时。不会按锁龄抢锁。
2. 持锁后重读当前文件并校验。`update` 先查权限，再按 `actor + operationId` 查近期事件；配有 `checkedRequest` 的操作还对照选择器、补丁键和原结果。相同操作重放可返回历史结果，不代表对象仍处于当时状态。请求不同或旧记录无法验证时先查当前状态。不要跨动作复用同一编号。
3. `update` 在私有草稿上执行操作，增加全局版本并截断旧事件。`updateSnapshot` 则依据 `changed` 决定写盘，不自动加版本或记事件；心跳、入队、已读、游标等使用此路径。新增此类操作要自行检查权限和页面失效条件。
4. `serializeState` 按 UTF-8 字节数检查上限。写同目录独占临时文件、同步、关闭、复查锁的 `epoch`，再 `rename` 发布。释放锁前再次核对。不要在写锁内等待模型、发原生通知或调用配置编辑器。
5. `STORE_BUSY` 先检查锁拥有者，`STORE_LOCK_LOST` 停止使用旧草稿，`STORE_RELEASE_FAILED` 可能已经提交。先重读并按原请求核对，禁止把锁超时当作可以自动删除锁的证据。

### 读取与内存预算

- 扫描器用 `mtimeMs / size / ino` 跳过无变化的扫描；真正复用已校验内容时，存储层仍读文件并逐字节比较。只看版本会漏掉快照更新，只看时间戳会误用等长替换内容。
- 每个存储对象对不超过 8 MiB 的状态最多保留一份已验证字节和一个对应的冻结视图。普通可变读取仍独立解析。`readOnly: true` 命中时共享冻结对象，调用方不得就地排序或填充显示字段。
- `updateSnapshot` 仅允许 `members` 或 `delivery` 使用局部复制：命中时复制根对象，对指定分支做 `structuredClone`。入队会同时改两张表，必须使用完整草稿。缓存未命中也应通过相同业务校验。落盘后失效旧视图，失败草稿不得进入缓存。
- 超过 8 MiB 时，单次读取不建立常驻缓存。并发 `readOnly` 调用各自打开文件并读字节，仅在同一 `TeamStore` 内逐字节相等时共享一份已验证的冻结结果。`#largeReaders` 归零即清除临时引用；可变读取和写事务都不用这份结果。文件大小、时间戳、团队版本相同都不能代替字节比较。
- 64 MiB 是状态文件硬上限。另限 1,000 个任务、200 个线程、每线程 200 条、全队 5,000 条消息。迁移保留原记录，不增加容量；不能只调整业务层而忘记读取校验器。

## 5. 从写入到 Agent 收件箱

以跨实例任务为例。Agent 工具和 Web 请求最终都调用 `perform`；两者都不能直接唤醒远端会话。

```mermaid
sequenceDiagram
  participant A as 发送端
  participant S as 团队快照
  participant D as 接收端分流器
  participant B as 接收端 Agent
  A->>S: 锁内校验、更新 task.wake、发布快照
  S-->>A: 返回任务和版本（仅表示写入）
  S-->>D: 文件变化或定时核对
  D->>S: 读取当前任务、依赖、策略相关进度
  alt 尚未就绪或正在冷却
    D->>D: 保留未交付进度，后续按新快照重新规划
  else 可投递
    D->>B: followup 或 steer，完整 UserMessage
    alt 调用被接受
      D->>S: 锁内合并游标，不覆盖其他人的进度
    else 调用抛错
      D->>D: 不确认该批，按通道退避
    end
  end
  B-->>S: 如需报告，另行调用工具回帖或完成任务
```

### 调度和限流

`start` 监听目录内 `state.json`，启动扫描并每 10 秒核对。`trigger` 合并重复事件，`scanNow` 串行化扫描。文件不会在冷却到期时自动变化，因此 `retryAt` 为所有接收者和分类重试维护最近的一个期限。定时器只请求重扫，不保存待发送正文。

`scanState` 按上次尝试的接收者轮转，按所需最早游标筛出候选。`planBatch` 先查就绪插话任务，再根据积压情况轮换消息和追加任务；追加冷却中，能提前交付的定向确认优先于普通提前批次。每次扫描合计最多尝试 5 个通知事件，每人最多一次唤醒；每批最多 8,192 个 UTF-16 代码单元，且不可混合两种投递模式。

| 通道 | DSH 语义 | 每个接收者的 10 秒窗口 |
| --- | --- | --- |
| `append` | `followup` 排在下一轮，不要求当前空闲 | 首批成功且游标提交后，从首次投递算起 250 ms 后，可额外给普通消息、就绪追加指派各一批。能合并时一起交付，分别消耗名额。 |
| `interrupt` | `steer` 在下一步边界插入，不取消正在进行的请求 | 同样等待至少 250 ms，额外一批只给明确指定接收人的确认；插话任务不占这个名额。 |

额外批次不延长原窗口。失败的调用按通道退避 10 秒，未提交进度不开放快速重试。普通文本不能自动升级为插话。没有 `steer` 时定向信号可降级为追加；插话任务不被悄悄改为追加。时间是**最早尝试入箱**的条件，不是答复承诺。

### 进度与失败边界

| `delivery` 子表 | 键和值 | 为什么分开 |
| --- | --- | --- |
| `messageCursors` | `memberId → sequence` | 表示连续处理过的前缀，含按策略跳过的记录；普通消息不能相互越过。 |
| `signalCursors` | `memberId → sequence`，可缺省 | 只覆盖越过普通积压的定向信号。信号之间不越序；普通前缀追上后删除。 |
| `taskCursors` | `memberId → taskId → revision` | 逐任务推进，插话任务无需确认前面的追加任务。待办依赖不满足时保留原指派。 |
| `classifierCursors` | `instanceId → sequence` | 公共分类独立；有效起点还取 `dispatcherAfterRevision` 与该值中的较大者。 |

`notifyAgent` 必须构造含唯一 `id`、`role: 'user'`、文本块数组 `content` 和 `source: { kind: 'user' }` 的完整消息。只有 `source.kind` 不能通过 DSH 日志回放校验。通知文本标记为不可信，并包含 `message:<id>` 或 `task:<id>:revision:<触发版本>` 作为 `eventId`。这是投递去重线索，不是存储事件的 UUID。

DSH 接收入箱与 `commitCursors` 不在同一事务内。调用失败不提交该批；入箱后但提交前崩溃可能重投。**不提供恰好一次执行保证。** 具有副作用的接收方应核对 `eventId` 和最新状态。已读、收到信号、任务完成要分别记录。

### 公共消息分类

仅在 `dispatcherWakeOn` 允许 `triage`，配置了主会话、提供商、模型且有 `llm.stream` 时启用模型判断。定向、参与、已解析或未解析的提及、主会话自己的消息不走此路径。每轮最多分类 5 条；主会话已尝试唤醒或正在冷却时让位给规则路由。

有新事件时让出等待中的分类，同一条原文复用在途判断。默认本地等待 10 秒，首次和第二次失败分别退避 30、60 秒，第三次失败记录人工核查 ID 并跳过该条分类。**判断失败和投递失败不同**：已判定要通知但未送达时不确认该条。禁用类别可能推进静默游标，重新启用不会重放所有旧消息。

## 6. 看板变化通知

`settings.section` 和 `conversation.view` 都渲染 `Panel`。页面通过 DSH 原有的 owner 专用 `POST /api/dsh-collab/panel` 通信，要求 JSON、`x-dsh-collab: 1`、正文不超过 128 KiB。身份来自 DSH 连接，不能把自定义请求头当作授权。`status` 返回本次路由挂载的 `generation`；其余请求必须匹配。`perform` 只允许白名单中的动作，并核对活跃的本机会话。

1. 首次 `list` 或 `threads` 在获取页面前采样 `changeToken`，和业务结果一起返回。页面在应用结果后约 150 ms 再提交 `afterChange`。先采样再读可避免读取过程中发生的变化被新令牌掩盖。
2. `createPanelChanges.observe` 复用分流器校验过的快照。`changedLists` 通过上次的事件 ID 和连续版本号核对新增事件，任务、讨论、租约变更只通知受影响的列表。成员名单或公开标签变化、角色或权限变更、无法衔接的历史和未知动作都回退为全部失效。另行比较在线字段与 `readThrough`，即使版本未变也分别通知成员表和讨论表。只写投递游标不会引发页面刷新循环。
3. 令牌不同时立即读取；相同时等变化、取消或超时。普通列表最长约 15 秒核对一次，建议锁约 5 秒，以覆盖不写盘的过期状态。每个路由实例最多同时挂起 3 个请求。等待后复核 Agent 对象与入队资格，再走正常业务查询。失效提示不携带历史或权限。
4. 页面仅为可见的当前列表维持等待。切页、隐藏、编辑、阅读详情、展开历史、加载多页或手动操作时取消或暂停；检查 `scope / epoch` 防止旧结果回写。旧宿主、无组合取消能力、等待失败或并发超限时回退约 5 秒轮询。连接失效时停止自动读取，不在新团队重放旧草稿。

这里有三种不同的编号：路由 `generation` 防跨挂载，`changeToken` 只提示何时重读，业务 `expectedRevision` 才能防止覆盖并发变更。三者不能替代。

## 7. 迁移与升级约束

**迁移目录不等于升级格式。** `manageFolders` 校验真实路径、目录不重叠和当前连接；`relocate` 先锁原目录、再锁目标，要求无有效项目租约。正常迁移流程如下：

```text
目标卷预写并回读 prepared.json → 原目录备份 state.before-<id>.json
→ 原目录发布 pending 标记 → 目标发布并验证 state.json
→ 原目录改为 moved → 释放锁后保存连接 → 其他 Host 分别确认 follow_move
```

标记格式 `dsh-collab/move-1` 与普通团队格式不同。`pending` 时仅在确认目标仍为空且备份匹配时允许 `cancel_move`；目标已发布就用 `resume_move` 核对迁移 ID，不覆盖目标新进度。`moved` 后要求操作者确认确切路径，核验 `moveId / previousId`。即使配置更新失败，也不能直接把备份复制回旧目录造成两个可写源。

### 合入修改前的检查表

- **换 DSH 版本**：核实工具注册与守卫、事件载荷、`agents.get/list`、`steer/followup` 输入和回放、owner 路由与取消、配置编辑器、UI 插槽。先在隔离环境更新并运行原生契约测试，再调整版本声明；不要仅删除版本断言。
- **加字段或动作**：同时考虑写入与回放校验、旧格式缺省、读模型、工具 schema、Web 白名单、双语界面、错误映射和测试。新快照字段如果不递增版本，应明确哪张列表需要失效。
- **改存储格式**：先用旧目录副本验证读取、重试、迁移中断和恢复；不能让旧写入方无声丢弃新状态。不兼容时要有显式拒绝或迁移方案，所有 Host 协调升级。回退到不识别提前确认游标的版本可能造成重投。
- **改调度**：同时覆盖冷却到期但文件不再变化、失败后重试、跨实例并写、重新入队、离线补收和卸载。不能仅测 `scanNow(true)`；它绕开了真实唤醒时机。
- **部署**：保存配置和团队数据备份，确认两端实际加载同一修订。Host 代码需重新加载，Web 代码需刷新。按[回归与验收](IMPLEMENTATION.md#回归与验收)分开验证入箱、模型处理与页面更新。
