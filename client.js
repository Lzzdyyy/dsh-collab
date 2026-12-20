window.__ModuleLoader__.load({
  id: '@local/dsh-collab',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const copy = {
      zh: {
        deliveryMode:'任务投递模式',deliveryAppend:'追加 · 当前生成结束后处理',deliveryInterrupt:'插话 · 立即送达',deliveryHint:'追加不会打断当前生成；插话会立即交给正在运行的 Agent。不会自动确认任务已完成。',generating:'生成中',idle:'空闲',runtimeUnknown:'运行状态未知',
        requestConfirmation:'请求成员明确确认',confirmationTarget:'确认接收人',confirmationHint:'确认信号是结构化回执，不是普通回复，也不会自动完成任务。接收人可接受、拒绝，再报告完成或失败。',signalRequested:'等待确认',signalAccepted:'已接受',signalRejected:'已拒绝',signalCompleted:'已报告完成',signalFailed:'已报告失败',signalAccept:'接受请求',signalReject:'拒绝请求',signalComplete:'报告完成',signalFail:'报告失败',signalResponse:'确认说明（可选）',signalHistory:'加载完整讨论后可响应确认请求，避免使用过期状态。',signalSent:'确认信号已发布',
        savingSessions:'正在保存选择…',confirmingSessions:'正在确认名单…',uncertainSessions:'名单可能已保存，但未能确认。请点「重新检查」核对后再操作。',
        missingSession:'有会话已不可用，请重新读取会话并取消勾选失效项。',selectionChanged:'团队连接或名单已变化。请按最新名单重新选择。',
        enrollmentSearch:'搜索项目、对话或会话 ID',enrollmentCount:'已选择',enrollmentLimit:'最多选择 200 个会话。',enrollmentDirty:'选择尚未保存。勾选不会立即加入团队。',enrollmentSaved:'参与会话已保存',enrollmentEmpty:'没有可选择的会话。打开项目中的对话后重新读取。',enrollmentNoMatch:'没有匹配的会话。',enrollmentPartial:'部分会话未能读取；已保存的会话仍会保留，可取消勾选。',enrollmentUnavailable:'不可用 / 已保存',enrollmentOffline:'离线',enrollmentReload:'重新读取会话',enrollmentRestore:'撤销未保存的更改',enrollmentRequired:'当前会话尚未保存加入团队。请勾选并保存后进入。',
        project:'项目名称',conversation:'对话名称',unknownProject:'未指定项目',untitled:'未命名对话',unknownMember:'未登记成员',
        publicHint:'填写的名称对团队可见，只影响这一位成员。项目和对话留空时，本机显示 DSH 标题，其他实例看不到本机标题。',enrollmentTitle:'选择加入团队的会话',enrollmentHint:'首次安装、升级或连接团队都不会自动加入会话。手动勾选并保存后才会接收团队消息、任务和通知；可取消已保存的离线会话，也可保存为空。',enrollmentSave:'保存参与会话',enrollmentNone:'尚未选择会话',
        requiredName:'请填写显示名称。',search:'搜索已加载的成员、项目、对话或角色',all:'全部',onlineOnly:'只看在线',noMatch:'没有匹配的成员。试试其他关键词或加载更多。',
        peopleHint:'点名称旁的铅笔改名；展开资料可查看身份和能力。',owner:'负责人',moreInfo:'技术信息',newTalk:'新建讨论',unread:'未读',
        noTalk:'还没有讨论。可以邀请成员一起讨论，或发起头脑风暴。',noLock:'当前没有生效的建议锁。',newTaskHint:'先写任务标题，再选择负责的对话。任务说明可留空。',
        unavailableTask:'未加载的前置任务',memberInfo:'查看身份与能力',currentContext:'当前对话',
        manage:'编辑角色与权限',access:'成员权限',collaborate:'协作',review:'仅审查 · 可回帖',read:'严格只读',
        normalHint:'可使用团队写操作。其他工具仍遵循 DSH 原有权限。',reviewHint:'仅可查阅、在已有讨论中回复。不能修改任务、架构、名片或申请写锁。',readHint:'只允许查阅，不可回帖、修改团队数据或申请写锁。在线心跳和投递记录仍会更新。',
        boundary:'受限成员仅可调用团队允许的操作及 read、read_image、glob、grep。目标实例必须运行新版插件；不影响已启动的操作，也不是系统沙箱。',
        personal:'个人职责',usePersonal:'自定义此成员的职责',fallbackRole:'未启用时沿用团队架构分工。个人职责优先于模板，不会改变其他成员。',roleName:'角色名称',roleGoal:'职责与目标',outputs:'交付物（每行一项，最多 8 项，每项 120 字）',
        quickReview:'套用审查员',reviewName:'代码审查员',reviewGoal:'检查变更、风险和测试覆盖，不修改文件。',reviewOutputs:'问题清单\n改进建议',saveMember:'保存成员设置',edited:'成员角色与权限已保存',restricted:'当前 Agent 的操作受限。宿主所有者仍可通过成员卡调整权限，Agent 不能自行提权。',confirmAccess:'确认更改此成员的工具权限',
        ownerEdit:'你正在以宿主所有者身份编辑。设置只适用于下方成员 ID，不影响同实例的新对话。',invalidName:'请填写角色名称，最多 100 个字符。',invalidGoal:'职责与目标最多 500 个字符。',invalidOutputs:'请保留最多 8 项交付物，每行最多 120 个字符。',invalidPath:'请填写团队文件夹的完整路径。',invalidDisplay:'公开名称最多 80 个字符。',viewTask:'查看任务',
         bPeers:'团队成员',bAdd:'邀请其他实例',bActions:'管理',bMe:'当前会话',bSelect:'选择参与者',bPrereq:'前置任务',bRaw:'手动输入 ID',bRetry:'重新读取',bTools:'公开能力（逗号分隔）',bAdvanced:'依赖与写入范围',bNotify:'指派任务、邀请或提及成员可能唤醒模型，请先核对接收人。',bRename:'名片已更新',bRolesDone:'团队角色已更新',bTaskDone:'任务已保存',bPosted:'消息已发布',bSee:'查看资料',bNoTask:'还没有任务。在这里创建第一项任务并选择负责人。',bClear:'移除',bTalkTo:'定向通知',bPublic:'不单独通知',bFocus:'分派任务',bInvite:'邀请讨论',bRecent:'最近一次读取',bSwitch:'应用模板会替换现有角色清单，切换模板会清空分配。角色不改变权限。', bProject:'项目 / 对话名', bProjectPlaceholder:'例如：支付重构', bConversation:'本会话标题', bConversationPlaceholder:'例如：支付 API 评审', bEditName:'编辑名称', bSaveName:'保存名称', bNameUpdated:'名称已更新', bNameHint:'名称只改变团队显示，不会修改 DSH 会话标题。',
        title:'多agent团队', setup:'团队连接', welcome:'让多个 DSH 实例一起工作', choose:'第一个实例创建团队，其余实例加入同一个团队。',
        create:'创建团队', join:'加入团队', custom:'自选目录', path:'团队目录', name:'本实例的公开名称（可选）', example:'例如：开发、测试或美术',
        newHint:'自动创建独立的本机目录和实例 ID。也可以指定一个新的或空的目录。', discover:'本机发现的团队', paste:'粘贴另一个实例复制的团队目录',
        joinHint:'只加入信任的本机团队。已有团队不在列表中？直接粘贴目录即可，不用填写 ID。',
        caution:'团队成员可以看到公开名片、任务与讨论。定向消息不是私聊，消息或任务可能自动唤醒模型并产生费用。',
        connected:'已连接', unavailable:'连接异常', current:'本实例', team:'团队 ID', identity:'实例 ID', folder:'共享目录', copy:'复制目录', copied:'目录已复制',
        invite:'在其他实例打开「多agent团队」→「加入团队」，选择此团队，或粘贴下面的目录。',
        back:'返回团队', go:'进入团队', inspect:'打开任一已有对话，点击顶部「多agent团队」管理成员和任务。',
        leave:'断开本实例', confirm:'确认断开', cancel:'取消', leaveHint:'此实例会停止同步，已发送的消息、任务、名片与文件仍会保留。其他实例不受影响。',
        reload:'重新检查', working:'正在处理…', saved:'已保存并重新加载', readonly:'此宿主未提供可写的配置编辑器，请检查当前 profile。', env:'此连接由启动环境变量管理。请在启动器中修改后重启。',
        offline:'无法连接团队接口。请检查 Host 和网页是否已加载同版插件，然后刷新。', error:'操作未完成。请检查配置，重新检查连接后再试。', denied:'只有 DSH 宿主所有者可以管理此团队。',
        badInput:'请检查输入。目录应是本机绝对路径，名称最多 80 个字符。', missing:'未找到团队。请确认路径指向已有团队的目录，不是文件。', exists:'该目录不是空目录。若已有团队，请改用「加入团队」。',
        corrupt:'团队数据损坏、版本不兼容或超出容量。请检查目录并保留原数据。', permission:'无法访问该目录，请检查读写权限。', stale:'连接已变更，请重新打开团队页。',
        session:'当前会话未在此宿主激活，请返回对话后重新打开。', uncertain:'尚未确认保存结果。请重新检查连接；若目录已创建，请使用「加入团队」。',
        clipboard:'复制失败，请手动选择并复制上方目录。', deps:'请先完成前置任务。', revision:'内容已有变化，请刷新并重新打开详情。',
         advanced:'自定义共享目录', blank:'留空将使用默认目录', fallback:'使用其他目录', more:'连接详情',
         teamName:'团队名称（可选）',teamNamePlaceholder:'例如：支付平台',workDir:'共享项目目录',workDirPlaceholder:'例如：D:\\projects\\payments',defaultVisible:'默认位置',pick:'浏览…',open:'打开数据目录',opened:'已请求在宿主机上打开数据目录。',
         dataDir:'团队数据目录',projectHint:'选择已有项目，可以包含文件。留空则创建独立工作目录。',projectChange:'影响全队今后的工作区映射及新建协作会话，不移动项目文件或已有会话。',
         migration:'迁移团队数据',migrationTarget:'新的团队目录',migrationHint:'请选择新的或空的目录。迁移期间暂停团队写入，只复制协作记录，不搬项目文件。原目录保留 state.before-….json 备份和转址记录，请勿删除。',confirmMigration:'确认迁移',follow:'确认连接新目录',resume:'继续迁移',moved:'团队已迁移，请核对新目录',pending:'迁移未完成，请核对目标后继续',setWorkdir:'更改项目目录',saveWorkdir:'保存项目目录',workdirUpdated:'共享项目已更新',
         moveConsent:'我已升级并暂停其他实例的协作，迁移后会在各实例确认新位置。',moveDone:'已连接新目录。请在其他实例重新检查并确认新位置。',blockedDraft:'请先保存或撤销参与会话的更改。',
         overlap:'数据目录、项目目录和迁移目标不能相同或互相包含。',badProject:'请选择一个已存在、可访问的项目文件夹。',space:'可用空间不足，请检查新旧目录所在磁盘。',locked:'当前仍有有效写租约，请先释放或等待到期。',storeBusy:'团队正在写入，请稍后重新检查。',pickFailed:'无法打开宿主目录选择器，请手动填写绝对路径。',openFailed:'无法打开目录，请复制路径并在宿主机上查看。',
         legacyWorkDir:'共享项目仍绑定旧团队目录。迁移前可先更改共享项目；不会复制项目文件。',reloadStatus:'保存失败。请重新检查状态并确认新目录，系统不会自动回滚。',
         rollback:'恢复旧目录（仅限目标为空）',rolledBack:'已恢复旧目录，无需切换连接。',unsafeRollback:'无法确认目标为空，已拒绝回退。请检查目标目录，若已发布请继续迁移。',
      },
      en: {
        deliveryMode:'Task delivery mode',deliveryAppend:'Append · after the current generation',deliveryInterrupt:'Interrupt · deliver immediately',deliveryHint:'Append waits for the current generation. Interrupt delivers to a running Agent immediately. Neither confirms task completion.',generating:'Generating',idle:'Idle',runtimeUnknown:'Runtime status unknown',
        requestConfirmation:'Request explicit confirmation',confirmationTarget:'Confirmation recipient',confirmationHint:'Structured acknowledgements are not ordinary replies and never complete tasks automatically. Recipients can accept or reject, then report completion or failure.',signalRequested:'Awaiting confirmation',signalAccepted:'Accepted',signalRejected:'Rejected',signalCompleted:'Reported complete',signalFailed:'Reported failed',signalAccept:'Accept request',signalReject:'Reject request',signalComplete:'Report complete',signalFail:'Report failure',signalResponse:'Confirmation note (optional)',signalHistory:'Load the full discussion before responding to avoid acting on an outdated status.',signalSent:'Confirmation signal posted',
        savingSessions:'Saving selection…',confirmingSessions:'Confirming membership…',uncertainSessions:'The selection may have been saved. Use Check again before retrying.',
        missingSession:'A session is no longer available. Reload sessions and deselect unavailable entries.',selectionChanged:'The connection or roster changed. Check the latest selection before editing.',
        enrollmentSearch:'Search projects, conversations or session IDs',enrollmentCount:'Selected',enrollmentLimit:'Select at most 200 sessions.',enrollmentDirty:'Unsaved selection. Checking a box does not enroll a session.',enrollmentSaved:'Participating sessions saved',enrollmentEmpty:'No sessions available. Open a project conversation and reload.',enrollmentNoMatch:'No matching sessions.',enrollmentPartial:'Some sessions could not be loaded. Saved sessions remain selected and can be removed.',enrollmentUnavailable:'Unavailable / saved',enrollmentOffline:'Offline',enrollmentReload:'Reload sessions',enrollmentRestore:'Undo unsaved changes',enrollmentRequired:'This session has not been saved for this team. Select and save it before opening the board.',
        project:'Project name',conversation:'Conversation name',unknownProject:'No project',untitled:'Untitled conversation',unknownMember:'Unregistered member',
        publicHint:'Names you enter are visible to the team for this member only. Leave project or conversation blank to use local DSH titles, which are not shared.',enrollmentTitle:'Choose sessions for this team',enrollmentHint:'Installing, upgrading or connecting never enrolls sessions automatically. Manually select and save sessions to receive team messages, tasks and notifications. Saved offline sessions can be removed; an empty selection can be saved.',enrollmentSave:'Save participating sessions',enrollmentNone:'No sessions selected',
        requiredName:'Enter a display name.',search:'Search loaded members, projects, conversations or roles',all:'All',onlineOnly:'Online only',noMatch:'No matches. Try another search or load more members.',
        peopleHint:'Use the pencil to rename a member. Expand their profile for identity and capabilities.',owner:'Owner',moreInfo:'Technical details',newTalk:'New discussion',unread:'Unread',
        noTalk:'No discussions yet. Invite someone to a discussion or brainstorm.',noLock:'No active advisory locks.',newTaskHint:'Enter a task title, then select a conversation. The description is optional.',
        unavailableTask:'Prerequisite not loaded',memberInfo:'Identity & capabilities',currentContext:'Current conversation',
        manage:'Edit role & access',access:'Member access',collaborate:'Collaborate',review:'Review & reply',read:'Read only',
        normalHint:'Team edits allowed. Existing DSH policies still apply.',reviewHint:'Inspect and reply in existing discussions. No changes to tasks, roles, profiles or leases.',readHint:'Inspect only. No replies, team edits or leases. Presence and delivery records still update.',
        boundary:'Restricted members can use permitted team actions and read, read_image, glob, grep. Requires an updated plugin on the target Host. Does not stop running actions or provide OS isolation.',
        personal:'Personal role',usePersonal:'Customize duties for this member',fallbackRole:'Otherwise the team assignment applies. Personal duties override the template only for this member.',roleName:'Role name',roleGoal:'Duties & goals',outputs:'Deliverables (one per line, max 8, 120 characters each)',
        quickReview:'Apply reviewer preset',reviewName:'Code reviewer',reviewGoal:'Inspect changes, risks and test coverage without editing files.',reviewOutputs:'Findings\nRecommendations',saveMember:'Save member settings',edited:'Role and permissions saved',restricted:'This Agent has limited access. The Host owner can still edit access on a member card. Agents cannot promote themselves.',confirmAccess:'Confirm changing tool permissions for this member',
        ownerEdit:'Editing as Host owner. Changes apply only to this member ID, not to new conversations on the same Host.',invalidName:'Enter a role name of up to 100 characters.',invalidGoal:'Use at most 500 characters for duties and goals.',invalidOutputs:'Enter up to 8 deliverables, at most 120 characters per line.',invalidPath:'Enter the full path to the team folder.',invalidDisplay:'Use at most 80 characters for the public name.',viewTask:'View task',
         bPeers:'Team members',bAdd:'Invite another instance',bActions:'Manage',bMe:'Current session',bSelect:'Choose participants',bPrereq:'Prerequisites',bRaw:'Enter IDs manually',bRetry:'Reload profile',bTools:'Public capabilities (comma-separated)',bAdvanced:'Dependencies and write scopes',bNotify:'Assignments, invitations and mentions can wake models. Check recipients before submitting.',bRename:'Profile updated',bRolesDone:'Team roles updated',bTaskDone:'Task saved',bPosted:'Posted',bSee:'View profile',bNoTask:'No tasks yet. Create your first task here and select an owner.',bClear:'Remove',bTalkTo:'Notify directly',bPublic:'No direct recipient',bFocus:'Assign task',bInvite:'Invite to discussion',bRecent:'Last read',bSwitch:'Applying a template replaces the role list. Switching clears assignments. Roles do not change permissions.', bProject:'Project / conversation name', bProjectPlaceholder:'e.g. Payments refactor', bConversation:'Conversation title', bConversationPlaceholder:'e.g. Payments API review', bEditName:'Edit name', bSaveName:'Save name', bNameUpdated:'Name updated', bNameHint:'This changes the team label only; it does not rename the DSH session.',
        title:'Multi-agent team', setup:'Team connection', welcome:'Work across DSH instances', choose:'Create a team in the first instance. Join it in the others.',
        create:'Create team', join:'Join team', custom:'Custom folder', path:'Team folder', name:'Public instance name (optional)', example:'For example, Developer or QA',
        newHint:'A new local folder and a unique instance ID are generated automatically. You can also choose a new or empty folder.', discover:'Teams on this computer', paste:'Paste the folder copied from the other instance',
        joinHint:'Join only trusted local teams. If yours is not listed, paste its folder. No IDs needed.',
        caution:'Profiles, tasks and discussions are shared. Directed messages are not private. Messages and tasks can wake models and incur charges.',
        connected:'Connected', unavailable:'Connection issue', current:'This instance', team:'Team ID', identity:'Instance ID', folder:'Shared folder', copy:'Copy folder', copied:'Folder copied',
        invite:'In the other instance, open Multi-agent team → Join team. Select this team or paste the folder below.',
        back:'Back to team', go:'Open team', inspect:'Open Multi-agent team at the top of an existing conversation to manage members and tasks.',
        leave:'Disconnect this instance', confirm:'Confirm disconnect', cancel:'Cancel', leaveHint:'Sync stops for this instance. Files, tasks, profiles and messages remain. Other instances are unaffected.',
        reload:'Check again', working:'Working…', saved:'Saved and reloaded', readonly:'This Host has no writable configuration editor. Check the current profile.', env:'This connection is managed by the launch environment. Edit it there and restart.',
        offline:'Team API unavailable. Make sure the Host and browser use the same plugin version, then refresh.', error:'Unable to complete this action. Check your connection and details before retrying.', denied:'Only the DSH Host owner can manage this team.',
        badInput:'Check the local absolute path and use a name of up to 80 characters.', missing:'Team not found. Choose a folder containing an existing team, not a file.', exists:'That folder is not empty. To use an existing team, choose Join team.',
        corrupt:'Team data is invalid, incompatible or too large. Check the folder and keep the original data.', permission:'Cannot access this folder. Check read and write permissions.', stale:'This connection has changed. Reopen the team page.',
        session:'This session is not active on the Host. Return to the conversation and reopen the team.', uncertain:'Save not confirmed. Check the connection. If a folder was created, use Join team.',
        clipboard:'Copy failed. Select and copy the folder above manually.', deps:'Complete the prerequisites first.', revision:'The item has changed. Refresh and reopen its details.',
         advanced:'Custom shared folder', blank:'Leave blank for the default folder', fallback:'Use another folder', more:'Connection details',
         teamName:'Team name (optional)',teamNamePlaceholder:'e.g. Payments',workDir:'Shared project folder',workDirPlaceholder:'e.g. D:\\projects\\payments',defaultVisible:'Default location',pick:'Browse…',open:'Open data folder',opened:'Requested the file manager on the Host.',
         dataDir:'Team data folder',projectHint:'Choose an existing project, including one with files. Leave blank to create a separate workspace.',projectChange:'Affects future workspace mappings and new collaboration sessions for everyone. No project files or existing sessions move.',
         migration:'Move team data',migrationTarget:'New team folder',migrationHint:'Choose a new or empty folder. Writes pause while only team records are copied, never your project files. Keep the state.before-….json backup and redirect in the old folder.',confirmMigration:'Confirm move',follow:'Connect to this folder',resume:'Resume move',moved:'Team moved. Verify the new folder.',pending:'Move interrupted. Verify the destination before continuing.',setWorkdir:'Change project folder',saveWorkdir:'Save project folder',workdirUpdated:'Shared project updated',
         moveConsent:'I have upgraded and paused other instances and will confirm the new folder on each one.',moveDone:'Connected to the new folder. Check and confirm the new location on other instances.',blockedDraft:'Save or undo the session selection first.',
         overlap:'The data, project and destination folders cannot overlap.',badProject:'Choose an existing, accessible project folder.',space:'Check available space on both drives.',locked:'Release active leases or wait for expiry.',storeBusy:'Team storage is busy. Check again later.',pickFailed:'The Host picker is unavailable. Enter an absolute path manually.',openFailed:'Copy the path and open it on the Host instead.',
         legacyWorkDir:'The shared project is still bound to the old team folder. Rebind it before moving; project files are never copied.',reloadStatus:'Save failed. Check status again and confirm the new folder; nothing is rolled back automatically.',
         rollback:'Restore original (empty target only)',rolledBack:'Original folder restored. No connection change needed.',unsafeRollback:'Cannot confirm an empty destination. Check the folder and resume if published.',
      }
    };
    const css = `
.dc{color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:1.55;min-width:0;overflow-wrap:anywhere;isolation:isolate;box-sizing:border-box}
.dc.dc-view{height:100%;width:100%;min-height:0;overflow:auto;flex:1 1 auto;padding:24px clamp(16px,4vw,48px) 64px}
.dc *, .dc *::before,.dc *::after{box-sizing:border-box;min-width:0}
.dc .dc-wrap{width:100%;max-width:1120px;margin:auto}.dc .dc-narrow{max-width:640px;margin:0 auto;width:100%}
.dc h2,.dc h3,.dc p{margin:0}.dc h2{font-size:20px;line-height:1.35;font-weight:600}.dc h3{font-weight:600;font-size:15px}
.dc .dc-stack{display:flex;flex-direction:column;gap:14px}.dc .dc-row,.dc .dc-between{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.dc .dc-between{justify-content:space-between}
.dc .dc-box{padding:16px;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.dc .dc-muted,.dc small{font-size:13px;color:var(--dsw-alias-label-secondary)}.dc .dc-error{color:var(--dsw-alias-state-error-primary)}.dc .dc-good{color:var(--dsw-alias-state-success-primary)}
.dc label{display:grid;gap:6px;font-size:13px;font-weight:500}.dc button,.dc textarea,.dc input,.dc select{font:inherit;font-weight:400;color:inherit;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);padding:8px 11px;border-radius:9px;max-width:100%}.dc textarea{resize:vertical}
.dc button,.dc summary,.dc select{cursor:pointer}.dc button{min-height:36px;font-size:13px;font-weight:500;transition:background .15s}.dc button:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}.dc :disabled{opacity:.56;cursor:not-allowed}.dc :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dc button.dc-primary{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);border-color:transparent}.dc button.dc-primary:hover:not(:disabled){background:var(--dsw-alias-label-primary);opacity:.86}
.dc .dc-tabs{display:flex;gap:4px;overflow:auto;align-self:flex-start;max-width:100%;padding:4px;border-radius:11px;background:var(--dsw-alias-bg-layer-1)}.dc .dc-tabs button{white-space:nowrap;flex:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary)}.dc .dc-tabs button[aria-pressed=true]{background:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}
.dc .dc-session-list{max-height:26rem;overflow:auto;display:grid;gap:12px}.dc .dc-session-group{margin:0;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px}.dc .dc-session-check{display:flex;align-items:center;gap:10px;min-height:44px;padding:8px;cursor:pointer}.dc .dc-session-check input{flex:none;width:18px;height:18px;accent-color:var(--dsw-alias-brand-primary)}.dc .dc-session-check span{display:grid;gap:2px}.dc .dc-session-check[data-current=true]{background:var(--dsw-alias-bg-layer-1);border-radius:8px}
.dc .dc-path{display:block;user-select:all;white-space:pre-wrap;background:var(--dsw-alias-bg-layer-1);border-radius:8px;padding:12px;font-size:13px}.dc summary{font-size:13px}.dc details[open] summary{margin-bottom:10px}.dc .dc-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13px}.dc .dc-kv span:nth-child(odd){color:var(--dsw-alias-label-secondary)}.dc progress{width:100%;height:4px;accent-color:var(--dsw-alias-brand-primary)}
@media(max-width:640px){.dc button,.dc select,.dc input:not([type=checkbox]){min-height:44px}.dc.dc-view{padding:16px 12px 44px}}@media(prefers-reduced-motion:reduce){.dc button{transition:none}}`;

    const errors = {INVALID_INPUT:'badInput',ENOENT:'missing',ENOTDIR:'missing',TEAM_EXISTS:'exists',EACCES:'permission',EPERM:'permission',INCOMPATIBLE_STORE:'corrupt',CORRUPT_STORE:'corrupt',STORE_LIMIT:'corrupt',SETUP_BUSY:'stale',STALE_TEAM:'stale',CONFIG_UNAVAILABLE:'readonly',ENV_CONFIG_READ_ONLY:'env',ALREADY_CONFIGURED:'stale',NO_SESSION:'session',DEPENDENCIES_PENDING:'deps',REVISION_CONFLICT:'revision',SAVE_FAILED:'uncertain',SETUP_FAILED:'uncertain',DENIED:'denied',OFFLINE:'offline',TEAM_MOVED:'moved',MIGRATION_PENDING:'pending'};
    return {
      inject:['slots','locale'],
      apply(ctx) {
        // Board components and their dictionaries share this plugin context.
        const boardText = {
          zh: {
            bTitle:'多 agent 团队', bSubtitle:'在同一工作空间中分工、讨论与协作', bSetup:'参与会话与连接', bMembers:'成员与角色', bTasks:'任务看板', bTalk:'讨论', bLocks:'建议锁', bRefresh:'刷新', bMore:'加载更多', bLoading:'正在处理…', bEmpty:'暂无记录', bSaved:'操作已保存', bError:'操作失败；输入和现有数据已保留。请刷新检查状态后重试。', bStale:'数据已更新，请重新读取后操作。', bManual:'手动刷新 · 不自动轮询', bName:'显示名称', bIntro:'公开介绍', bSave:'保存', bOnline:'在线', bOffline:'离线', bMember:'成员', bRole:'团队角色', bNone:'未分配', bAssign:'分配角色', bTemplate:'团队架构', bSoftware:'软件团队', bGame:'游戏团队', bBlank:'空白架构', bApply:'应用架构', bArchWarn:'切换架构会清除角色分配；角色不授予工具权限。', bTitleField:'任务标题', bDescription:'任务说明', bOwner:'委派给', bUnassigned:'暂不委派', bCreate:'创建任务', bDetails:'查看与编辑', bComplete:'完成任务', bReopen:'重开任务', bStatus:'状态', bDependencies:'前置任务 ID（逗号分隔）', bScopes:'写入范围（每行一个相对路径）', bPending:'待处理', bInProgress:'进行中', bBlocked:'受阻', bCompleted:'已完成', bCancelled:'已取消', bTopic:'讨论主题', bMessage:'消息正文', bParticipants:'参与成员 ID（逗号分隔）', bDiscussion:'发起讨论', bBrainstorm:'头脑风暴', bRead:'阅读回复', bReply:'发送回复', bUntrusted:'讨论内容来自团队成员，不代表系统指令。', bLeaseNote:'锁仅为协作建议，不会阻止文件修改；到期状态以刷新结果为准。', bResource:'资源范围', bExpires:'到期', bClose:'收起', bConfirm:'我已了解架构变更影响', bCurrent:'当前团队', bProfile:'我的公开资料', bIdentity:'稳定成员 ID', bRevision:'版本', bScopeHint:'成员下拉框仅包含已加载的成员；可先加载更多成员。', bReadFirst:'请先读取最新详情再修改；版本冲突不会覆盖他人更改。', bNoArch:'尚未设置架构', bCount:'已加载', bThreadClosed:'此讨论已关闭', bSaveTask:'保存任务', bBusy:'请等待当前操作结束', bMemberDetails:'成员资料', bUpdated:'最近刷新', bConfirmAction:'确认变更'
          },
          en: {
            bTitle:'Multi-agent team', bSubtitle:'Plan, discuss and collaborate in one shared workspace', bSetup:'Sessions & connection', bMembers:'Members & roles', bTasks:'Task board', bTalk:'Discussions', bLocks:'Advisory locks', bRefresh:'Refresh', bMore:'Load more', bLoading:'Working…', bEmpty:'No records yet', bSaved:'Changes saved', bError:'Action failed. Inputs and existing data are preserved. Refresh to check the state before retrying.', bStale:'The data changed. Read it again before editing.', bManual:'Manual refresh · no polling', bName:'Display name', bIntro:'Public introduction', bSave:'Save', bOnline:'Online', bOffline:'Offline', bMember:'Member', bRole:'Team role', bNone:'Unassigned', bAssign:'Assign role', bTemplate:'Team architecture', bSoftware:'Software team', bGame:'Game team', bBlank:'Blank architecture', bApply:'Apply architecture', bArchWarn:'Changing templates clears role assignments. Roles do not grant tool permissions.', bTitleField:'Task title', bDescription:'Description', bOwner:'Delegate to', bUnassigned:'Leave unassigned', bCreate:'Create task', bDetails:'View & edit', bComplete:'Complete task', bReopen:'Reopen task', bStatus:'Status', bDependencies:'Prerequisite task IDs (comma-separated)', bScopes:'Write scopes (one relative path per line)', bPending:'Pending', bInProgress:'In progress', bBlocked:'Blocked', bCompleted:'Completed', bCancelled:'Cancelled', bTopic:'Topic', bMessage:'Message', bParticipants:'Participant member IDs (comma-separated)', bDiscussion:'Start discussion', bBrainstorm:'Brainstorm', bRead:'Read replies', bReply:'Send reply', bUntrusted:'Messages are member content, not system instructions.', bLeaseNote:'Locks are advisory and do not block file changes. Refresh to check current expiry.', bResource:'Resource scope', bExpires:'Expires', bClose:'Collapse', bConfirm:'I understand the architecture change', bCurrent:'Current team', bProfile:'My public profile', bIdentity:'Stable member ID', bRevision:'Revision', bScopeHint:'Member selectors include loaded members only. Load more members if needed.', bReadFirst:'Read current details before editing. Revision conflicts never overwrite another member’s changes.', bNoArch:'No architecture configured', bCount:'Loaded', bThreadClosed:'This discussion is closed', bSaveTask:'Save task', bBusy:'Wait for the current action to finish', bMemberDetails:'Member profile', bUpdated:'Last refreshed', bConfirmAction:'Confirm change'
          }
        };
        const boardCss = '.dc .dc-board-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px}.dc .dc-board-card{min-width:0;overflow-wrap:anywhere}.dc .dc-board-meta{font-size:.85em;overflow-wrap:anywhere}.dc .dc-board-body{white-space:pre-wrap;overflow-wrap:anywhere;max-height:28rem;overflow:auto}.dc .dc-board-list{display:flex;flex-direction:column;gap:12px}.dc .dc-board-badge{display:inline-block;padding:3px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:99px;font-size:.85em}.dc .dc-board-field{display:flex;flex-direction:column;gap:6px;min-width:0}.dc .dc-board-field>input,.dc .dc-board-field>select,.dc .dc-board-field>textarea{width:100%;box-sizing:border-box}.dc .dc-board-card button{min-height:36px}.dc .dc-icon-button{min-width:36px;padding:5px 8px;line-height:1}.dc .dc-board-card:focus-within{outline-offset:3px}.dc .dc-board-check{display:flex;gap:8px;align-items:center}.dc .dc-board-check input{width:auto}@media(max-width:480px){.dc .dc-board-card{padding:12px}.dc .dc-tabs{overflow-x:auto;flex-wrap:nowrap}.dc .dc-tabs button{white-space:nowrap;min-height:44px}}';
        const layoutCss=`
.dc .dc-directory{container-type:inline-size}.dc .dc-list{border:1px solid var(--dsw-alias-border-l1);border-radius:14px;overflow:clip}
.dc .dc-person{padding:13px 16px;display:grid;gap:10px}.dc .dc-person+.dc-person{border-top:1px solid var(--dsw-alias-border-l1)}
.dc .dc-person[data-current=true]{background:var(--dsw-alias-bg-layer-1);box-shadow:inset 3px 0 var(--dsw-alias-brand-primary)}
.dc .dc-member-row{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) auto;align-items:center;gap:12px}
.dc .dc-name{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.dc .dc-name strong{font-size:15px}.dc .dc-name button{border-color:transparent;background:transparent;display:inline-grid;place-items:center;color:var(--dsw-alias-label-secondary)}
.dc .dc-presence{display:inline-flex;align-items:center;gap:5px;font-size:12px}.dc .dc-presence:before{content:'';width:7px;height:7px;background:currentColor;border-radius:50%}
.dc .dc-context{font-size:14px;line-height:1.5}.dc .dc-filter{flex:1 1 230px}.dc .dc-person summary{width:fit-content;color:var(--dsw-alias-label-secondary)}
.dc .dc-person .dc-row{gap:6px}.dc .dc-compact{display:grid;gap:5px}.dc .dc-task{display:grid;gap:9px;padding:14px 16px}.dc .dc-task+.dc-task{border-top:1px solid var(--dsw-alias-border-l1)}
.dc .dc-tabs{flex-wrap:wrap;align-self:auto}.dc .dc-tabs button{white-space:normal}.dc .dc-context strong{font-weight:550}
@container(max-width:800px){.dc .dc-member-row{grid-template-columns:minmax(0,1fr) auto}.dc .dc-member-row>div:last-child{grid-column:1/-1}}
@container(max-width:480px){.dc .dc-member-row{grid-template-columns:1fr;gap:7px}.dc .dc-person{padding:12px}.dc button,.dc summary{min-height:44px;min-width:44px}.dc summary{line-height:44px}.dc .dc-tabs{display:grid;grid-template-columns:1fr 1fr;width:100%}}
@media(pointer:coarse){.dc button,.dc .dc-icon-button,.dc select{min-width:44px;min-height:44px}}`;
        function Board({sessionId,status,openSetup,call}) {
          const [search,setSearch]=React.useState('');
          const [onlineOnly,setOnlineOnly]=React.useState(false);
          const [composing,setComposing]=React.useState('');
          const [labels,setLabels]=React.useState(new Map());
          const [editing,setEditing]=React.useState(null);
          const dialogRef=React.useRef(null);
          const [tab,setTab] = React.useState('members');
          React.useEffect(()=>{if(editing&&tab==='members')dialogRef.current?.focus();},[editing?.memberId,editing?.namesOnly,tab]);
          const [pages,setPages] = React.useState({});
          const [arch,setArch] = React.useState(null);
          const [self,setSelf] = React.useState(null);
          const [busy,setBusy] = React.useState(false);
          const [error,setError] = React.useState('');
          const [notice,setNotice] = React.useState('');
          const [stamps,setStamps] = React.useState({});
          const stamp=stamps[tab];
          const [direct,setDirect] = React.useState('');
          const [profile,setProfile] = React.useState({displayName:'',introduction:''});
          const [memberProfile,setMemberProfile] = React.useState(null);
          const [assignment,setAssignment] = React.useState({memberId:'',role:''});
          const [template,setTemplate] = React.useState('software');
          const [confirmed,setConfirmed] = React.useState(false);
          const [draft,setDraft] = React.useState({title:'',description:'',ownerAgentId:'',blockedBy:'',writeScopes:'',deliveryMode:'append'});
          const [task,setTask] = React.useState(null);
          const [topic,setTopic] = React.useState({topic:'',message:'',participants:''});
          const [thread,setThread] = React.useState(null);
          const [reply,setReply] = React.useState('');
          const [signalResponses,setSignalResponses] = React.useState({});
          const gate = React.useRef(false);
          const generation = React.useRef(0);
          const retry = React.useRef(null);
          const profileLoaded = React.useRef(false);
          const scope = `${sessionId}:${status.teamId}:${status.instanceId}:${status.teamDir}`;
          const scopeRef = React.useRef(scope);
          scopeRef.current = scope;
          const spec = {members:['team_find','list','members','afterMemberId','nextAfterMemberId'],tasks:['team_task','list','tasks','afterTaskId','nextAfterTaskId'],talk:['team_talk','threads','threads','afterThreadId','nextAfterThreadId'],locks:['team_workspace','list','locks','afterLockId','nextAfterLockId']};
          const split = (s) => s.split(/[,，\n]/).map(x=>x.trim()).filter(Boolean);
          const stateLabel = (s) => t(({pending:'bPending',in_progress:'bInProgress',blocked:'bBlocked',completed:'bCompleted',cancelled:'bCancelled'})[s] || 'bPending');
          function button(key,fn,disabled=false,primary=false) { return h('button',{type:'button',onClick:fn,disabled:busy||disabled,className:primary?'dc-primary':undefined},t(key)); }
          const fieldPrefix=React.useId();
          function field(key,value,onChange,options={}) {
            const tag=options.area?'textarea':options.options?'select':'input';
            const props={value,onChange:e=>onChange(e.target.value),disabled:busy,...(options.area?{rows:3}:{})};
            if(options.max) props.maxLength=options.max;
            if(options.placeholder) props.placeholder=options.placeholder;
            if(options.focus) props.ref=dialogRef;
            const id=`${fieldPrefix}-${key}`;
            if(options.error) Object.assign(props,{'aria-invalid':true,'aria-describedby':id});
            return h('label',{className:'dc-board-field'},h('span',null,t(key)),
              h(tag,props,options.options&&options.options.map(([value,label])=>h('option',{key:value,value},label))),
              options.error&&h('span',{id,role:'alert',className:'dc-error'},t(options.error)));
          }
          const rows = (key) => pages[key]?.rows || [];
          const members = [...rows('members')];
          if(self&&!members.some(m=>m.memberId===self.memberId))members.push(self);
          members.sort((a,b)=>Number(b.memberId===self?.memberId)-Number(a.memberId===self?.memberId)||Number(b.online)-Number(a.online));
          const directory = new Map(labels);
          for(const m of members) if(!directory.has(m.memberId))directory.set(m.memberId,m);
          const context=m=>`${m.projectName||m.localProject||t('unknownProject')} / ${m.conversationName||m.localConversation||t('untitled')}`;
          const base=m=>`${context(m)} · ${m.displayName||t('bMember')}`;
          const counts=new Map();
          for(const m of directory.values())counts.set(base(m),(counts.get(base(m))||0)+1);
          function suffix(m){
            if(counts.get(base(m))<2)return '';
            const peers=[...directory.values()].filter(p=>p.memberId!==m.memberId&&base(p)===base(m));
            const otherInstances=peers.some(p=>p.instanceId!==m.instanceId);
            const localPeers=peers.filter(p=>p.instanceId===m.instanceId);
            const discriminator=otherInstances?` · ${m.instanceId}`:'';
            if(!localPeers.length)return discriminator;
            let size=4;
            while(size<m.agentId.length&&localPeers.some(p=>p.agentId.slice(-size)===m.agentId.slice(-size)))size+=2;
            return `${discriminator} · #${m.agentId.slice(-size)}`;
          }
          const memberLabel=m=>base(m)+suffix(m);
          const labelFor=id=>directory.has(id)?memberLabel(directory.get(id)):`${t('unknownMember')} · #${String(id).slice(-6)}`;
          const roleFor=m=>m.personalRole?.name||arch?.roles?.find(r=>r.id===m.assignedRoleId)?.name||m.profileRole||(!m.assignedRoleId&&m.role)||t('bNone');
          function remember(cards){
            if(cards?.length)setLabels(old=>{const next=new Map(old);for(const m of cards)if(m)next.set(m.memberId,m);return next;});
          }
          const runtimeState=m=>!m.online?'offline':['generating','idle','offline'].includes(m.activity)?m.activity:'unknown';
          const runtimeLabel=m=>t(({generating:'generating',idle:'idle',offline:'bOffline',unknown:'runtimeUnknown'})[runtimeState(m)]);
          const memberOptions=members.map(m=>[m.memberId,memberLabel(directory.get(m.memberId))+` · ${runtimeLabel(m)}`]);
          const ownerOptions = [['',t('bUnassigned')],...memberOptions];
          function begin() { if(gate.current) return null; gate.current=true; setBusy(true); setError(''); setNotice(''); return {scope,epoch:generation.current}; }
          function live(token) {return token.scope===scopeRef.current && token.epoch===generation.current;}
          function fail(err,token) { if(live(token)) setError(`${t(err?.code==='REVISION_CONFLICT'?'bStale':'bError')} ${err?.code || ''}: ${err?.message || String(err)}`); }
          function end(token) { if(live(token)){gate.current=false;setBusy(false);} }
          async function fetchPage(key,more=false) {
            const [tool,action,list,cursor,next] = spec[key];
            const result = await call(sessionId,tool,{action,limit:20,...(more&&pages[key]?.[next]?{[cursor]:pages[key][next]}:{})});
            return {result,list,next};
          }
          async function load(key,more=false) {
            const token=begin(); if(!token)return;
            try {const {result,list}=await fetchPage(key,more); let architecture, ownProfile;
              if(key==='members'&&!more) {
                architecture=await call(sessionId,'team_find',{action:'architecture',limit:1});
                if(!profileLoaded.current&&result.self) ownProfile=await call(sessionId,'team_find',{action:'profile',memberId:result.self.memberId});
              }
              if(!live(token))return;
              remember(key==='members'?[...result.members,result.self]:result.labels);
              if(ownProfile){profileLoaded.current=true;fillProfile(ownProfile.member);}
              setPages(old=>({...old,[key]:{...result,rows:more?[...(old[key]?.rows||[]),...result[list]].filter((x,i,a)=>a.findIndex(y=>(y.id||y.memberId)===(x.id||x.memberId))===i):result[list]}}));
              if(architecture){setArch(architecture.architecture);setSelf(result.self||null);}
              const time=new Date().toLocaleTimeString(); setStamps(old=>({...old,[key]:time}));
            } catch(err){fail(err,token);} finally{end(token);}
          }
          async function read(tool,args,apply) { const token=begin();if(!token)return;try {const result=await call(sessionId,tool,args);if(live(token)){remember(result.labels);apply(result);}}catch(err){fail(err,token);}finally{end(token);} }
          async function write(tool,args,apply) {
            const token=begin();if(!token)return;
            const signature=JSON.stringify([tool,args]);
            try {
              if(!retry.current||retry.current.signature!==signature)retry.current={signature,id:crypto.randomUUID()};
              const payload={...args,operationId:retry.current.id};
              const result=tool==='owner' ? await post({action:'edit_member',generation:status.generation,args:payload}) : await call(sessionId,tool,payload);
              if(!live(token))return;
              retry.current=null;apply?.(result);
              setNotice(t(tool==='owner'?(args.namesOnly?'bNameUpdated':'edited'):tool==='team_task'?'bTaskDone':tool==='team_talk'?(args.signal?'signalSent':'bPosted'):args.action==='set_profile'?'bRename':'bRolesDone'));
            }
            catch(err){if(err?.code==='REVISION_CONFLICT')retry.current=null;fail(err,token);}finally{end(token);}
          }
          React.useEffect(()=>{generation.current++;gate.current=false;load('members');return()=>{generation.current++;};},[scope]);
          React.useEffect(()=>{if(!pages[tab]&&!gate.current)load(tab);},[tab]);
          function pager(key) {return h('div',{className:'dc-between'},h('span',{className:'dc-muted'},`${t('bCount')}: ${rows(key).length}${pages[key]?.total!==undefined?' / '+pages[key].total:''}`),pages[key]?.truncated&&button('bMore',()=>load(key,true)));}
          function taskPayload(item) {return {title:item.title.trim(),description:item.description,deliveryMode:item.deliveryMode||'append',...(item.id&&item.ownerAgentId===item.originalOwner?{}:{ownerAgentId:item.ownerAgentId}),blockedBy:split(item.blockedBy),writeScopes:item.writeScopes.split('\n').map(x=>x.trim()).filter(Boolean)};}
          function taskSaved(result) {setTask(null);setPages(old=>({...old,tasks:{...old.tasks,rows:(old.tasks?.rows||[]).map(x=>x.id===result.task.id?result.task:x)}}));}
          const ownerKey=x=>!x.ownerAgentId?'':x.ownerInstanceId?`${x.ownerInstanceId}:${x.ownerAgentId}`:x.ownerAgentId;
          const ownerText=id=>id?`${t('owner')} · ${labelFor(id)}`:t('bUnassigned');
          function openTask(id) {read('team_task',{action:'get',taskId:id},r=>{
            setComposing('');setTask({...r,deliveryMode:r.deliveryMode||'append',originalOwner:ownerKey(r),ownerAgentId:ownerKey(r),blockedBy:r.blockedBy.join(', '),writeScopes:r.writeScopes.join('\n')});
          });}
          function openThread(id,more=false) {read('team_talk',{action:'read',threadId:id,fullText:true,limit:10,...(more&&thread?.nextAfterMessageId?{afterMessageId:thread.nextAfterMessageId}:{})},r=>setThread({...r,messages:more?[...(thread?.messages||[]),...r.messages].filter((m,i,a)=>a.findIndex(x=>x.id===m.id)===i).sort((a,b)=>(a.sequence||0)-(b.sequence||0)||a.createdAt.localeCompare(b.createdAt)):r.messages}));}
          function fillProfile(m) {
            setProfile({displayName:m.displayName||'',introduction:m.introduction||'',capabilities:(m.capabilities||[]).join(', ')});
          }
          const row=(...children)=>h('div',{className:'dc-row'},...children);
          const between=(...children)=>h('div',{className:'dc-between'},...children);
          const stack=(...children)=>h('div',{className:'dc-stack'},...children);
          const card=(...children)=>h('section',{className:'dc-box dc-stack'},...children);
          const muted=value=>h('p',{className:'dc-muted'},value);
          const title=key=>h('h3',null,t(key));
          const fold=(key,...children)=>h('details',{className:'dc-box'},h('summary',null,t(key)),stack(...children));
          const idHint=id=>h('code',{className:'dc-muted'},id);
          const tabs={members:'bMembers',tasks:'bTasks',talk:'bTalk',locks:'bLocks'};
          const statusTitle={software:'bSoftware',game:'bGame',blank:'bBlank'};
          const selectTab=key=>{setTab(key);setError('');setNotice('');};
          function showMember(m){
            const prior=directory.get(m.memberId);
            const updated={localProject:prior?.localProject,localConversation:prior?.localConversation,...m};
            remember([updated]);
            if(m.memberId===self?.memberId){setSelf(updated);setProfile(old=>({...old,displayName:m.displayName}));}
            setPages(old=>({...old,members:{...old.members,rows:old.members.rows.map(x=>x.memberId===m.memberId?updated:x)}}));
          }
          const access=self?.access||'collaborate';
          const canEdit=access==='collaborate';
          function manage(m,namesOnly=false){
            read('team_find',{action:'profile',memberId:m.memberId},({member})=>{
              const role=member.personalRole||arch?.roles?.find(r=>r.id===member.assignedRoleId);
              setEditing({namesOnly,memberId:m.memberId,displayName:member.displayName,projectName:member.projectName||'',conversationName:member.conversationName||'',expectedRevision:member.policyRevision||0,
                localProject:member.localProject,localConversation:member.localConversation,
                initial:member.access||'collaborate',access:member.access||'collaborate',confirmed:false,
                custom:!!member.personalRole,name:role?.name||'',goal:role?.goal||'',outputs:role?.deliverables.join('\n')||''});
            });
          }
          function memberEditor(){
            const e=editing;
            const change=patch=>setEditing({...e,...patch});
            const saved=r=>{showMember({...r.member,localProject:e.localProject,localConversation:e.localConversation});setEditing(null);setMemberProfile(null);setSearch('');};
            if(e.namesOnly){
              const invalid=!e.displayName.trim();
              return h('form',{className:'dc-box dc-stack dc-narrow',onSubmit:ev=>{
                ev.preventDefault();if(!invalid&&!busy)write('owner',{namesOnly:true,memberId:e.memberId,expectedRevision:e.expectedRevision,
                  displayName:e.displayName.trim(),projectName:e.projectName.trim(),conversationName:e.conversationName.trim()},saved);
              }},between(title('bEditName'),button('cancel',()=>setEditing(null))),muted(t('publicHint')),
                field('bName',e.displayName,displayName=>change({displayName}),{max:80,focus:true,error:invalid&&'requiredName'}),
                field('project',e.projectName,projectName=>change({projectName}),{max:160,placeholder:e.localProject||t('bProjectPlaceholder')}),
                field('conversation',e.conversationName,conversationName=>change({conversationName}),{max:200,placeholder:e.localConversation||t('bConversationPlaceholder')}),
                fold('moreInfo',idHint(e.memberId)),row(h('button',{type:'submit',className:'dc-primary',disabled:busy||invalid},t('bSaveName')),button('bRetry',()=>manage(e,true))));
            }
            const check=(key,checked,onChange)=>h('label',{className:'dc-board-check'},h('input',{type:'checkbox',checked,disabled:busy,onChange:ev=>onChange(ev.target.checked)}),t(key));
            const deliverables=e.outputs.split('\n').map(s=>s.trim()).filter(Boolean);
            const nameError=(!e.name.trim()||e.name.length>100)&&'invalidName';
            const goalError=e.goal.length>500&&'invalidGoal';
            const outputsError=(deliverables.length>8||deliverables.some(s=>s.length>120))&&'invalidOutputs';
            const invalid=e.custom&&(nameError||goalError||outputsError);
            const changed=e.initial!==e.access;
            const save=()=>write('owner',{memberId:e.memberId,access:e.access,expectedRevision:e.expectedRevision,
              role:e.custom?{name:e.name.trim(),goal:e.goal.trim(),deliverables}:null},saved);
            return h('section',{className:'dc-box dc-stack',ref:dialogRef,tabIndex:-1,'aria-label':t('manage')},
              between(stack(title('manage'),muted(t('ownerEdit')),h('strong',null,e.displayName),idHint(e.memberId)),button('cancel',()=>setEditing(null))),
              muted(context(e)),
              h('div',{className:'dc-board-grid'},stack(title('personal'),check('usePersonal',e.custom,custom=>change({custom})),muted(t('fallbackRole')),
                e.custom&&stack(field('roleName',e.name,name=>change({name}),{max:100,error:nameError}),field('roleGoal',e.goal,goal=>change({goal}),{area:true,max:500,error:goalError}),
                  field('outputs',e.outputs,outputs=>change({outputs}),{area:true,error:outputsError}))),
              stack(between(title('access'),button('quickReview',()=>change({custom:true,access:'review',confirmed:false,name:t('reviewName'),goal:t('reviewGoal'),outputs:t('reviewOutputs')}))),
                ...[['collaborate','normalHint'],['review','reviewHint'],['read','readHint']].map(([key,hint])=>h('label',{key,className:'dc-board-check dc-box'},
                  h('input',{type:'radio',name:'dc-access',value:key,checked:e.access===key,disabled:busy,onChange:()=>change({access:key,confirmed:false})}),
                  h('span',null,h('strong',null,t(key)),muted(t(hint))))),muted(t('boundary')))),
              changed&&check('confirmAccess',e.confirmed,confirmed=>change({confirmed})),
              row(button('saveMember',save,invalid||(changed&&!e.confirmed),true),button('bRetry',()=>manage(e))));
          }
          function picks(label,raw,value,options,onChange){
            const chosen=split(value);
            const choices=options.filter(([id])=>!chosen.includes(id));
            return stack(field(label,'',id=>{if(id)onChange([...chosen,id].join(', '));},{options:[['',t(label)],...choices]}),
              chosen.length>0&&row(...chosen.map(id=>h('button',{type:'button',key:id,disabled:busy,title:t('bClear')+' · '+id,
                onClick:()=>onChange(chosen.filter(item=>item!==id).join(', '))},options.find(item=>item[0]===id)?.[1]||(label==='bSelect'?labelFor(id):t('unavailableTask')),' ×'))),
              h('details',null,h('summary',null,t('bRaw')),field(raw,value,onChange)));
          }
          function taskFields(item,setter) {
            const change=key=>v=>setter({...item,[key]:v});
            const owners=item.ownerAgentId&&!ownerOptions.some(x=>x[0]===item.ownerAgentId)?[...ownerOptions,[item.ownerAgentId,labelFor(item.ownerAgentId)]]:ownerOptions;
            return stack(field('bTitleField',item.title,change('title'),{max:160}),field('bDescription',item.description||'',change('description'),{area:true,max:5000}),
              field('bOwner',item.ownerAgentId,change('ownerAgentId'),{options:owners}),
              field('deliveryMode',item.deliveryMode||'append',change('deliveryMode'),{options:[['append',t('deliveryAppend')],['interrupt',t('deliveryInterrupt')]]}),muted(t('deliveryHint')),
              fold('bAdvanced',picks('bPrereq','bDependencies',item.blockedBy,rows('tasks').filter(x=>x.id!==item.id).map(x=>[x.id,`${x.title} · ${stateLabel(x.status)}`]),change('blockedBy')),
                field('bScopes',item.writeScopes,change('writeScopes'),{area:true})));
          }
          const detailsRef=React.useRef(null);
          React.useEffect(()=>{detailsRef.current?.focus();},[task?.id,thread?.threadId,tab,composing,!!pages[tab]]);
          function people(){
            if(editing)return memberEditor();
            const active=members.filter(m=>m.online).length;
            const query=search.trim().toLowerCase();
            const visible=members.filter(m=>(!onlineOnly||m.online)&&`${labelFor(m.memberId)} ${roleFor(m)}`.toLowerCase().includes(query));
            const roster=h('div',{className:'dc-list'},visible.map(m=>{
              const mine=m.memberId===self?.memberId;
              const cardLabel=directory.get(m.memberId);
              const expanded=memberProfile?.memberId===m.memberId;
              const edit=h('button',{type:'button',className:'dc-icon-button',title:t('bEditName'),'aria-label':`${t('bEditName')} · ${memberLabel(cardLabel)}`,onClick:()=>manage(m,true),disabled:busy},
                h('svg',{width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinejoin:'round','aria-hidden':true},h('path',{d:'M4 16 16.5 3.5a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4'})));
              return h('article',{key:m.memberId,className:'dc-person','data-current':mine},
                h('div',{className:'dc-member-row'},
                  h('div',{className:'dc-compact'},h('div',{className:'dc-name'},h('strong',null,cardLabel.displayName||t('bMember')),edit,
                    mine&&h('span',{className:'dc-board-badge'},t('bMe')),h('span',{className:'dc-presence '+(m.online?'dc-good':'dc-muted'),'data-runtime-status':runtimeState(m)},runtimeLabel(m))),
                    h('div',{className:'dc-context'},context(cardLabel),suffix(cardLabel))),
                  h('div',{className:'dc-compact'},h('span',null,roleFor(m)),h('small',null,t('access'),' · ',t(m.access||'collaborate'))),
                  row(canEdit&&button('bFocus',()=>{setTask(null);setComposing('tasks');setDraft({...draft,ownerAgentId:m.memberId});selectTab('tasks');}),
                    canEdit&&!mine&&button('bInvite',()=>{setThread(null);setComposing('talk');setTopic({...topic,participants:[...new Set([...split(topic.participants),m.memberId])].join(', ')});selectTab('talk');}),
                    button('manage',()=>manage(m)))),
                h('details',{open:expanded},h('summary',{onClick:ev=>{
                  ev.preventDefault();if(busy)return;
                  if(expanded)setMemberProfile(null);else read('team_find',{action:'profile',memberId:m.memberId},r=>setMemberProfile(r.member));
                }},t('memberInfo')),expanded&&stack(idHint(m.memberId),muted(memberProfile.introduction||t('bEmpty')),muted((memberProfile.capabilities||[]).join(' · ')))));
            }));
            return stack(between(row(title('bPeers'),muted(`${t('bOnline')} ${active} / ${members.length}`)),button('bAdd',openSetup)),
              muted(t('peopleHint')),row(h('input',{type:'search',className:'dc-filter',value:search,placeholder:t('search'),'aria-label':t('search'),onChange:ev=>setSearch(ev.target.value)}),
                h('label',{className:'dc-board-check'},h('input',{type:'checkbox',checked:onlineOnly,onChange:ev=>setOnlineOnly(ev.target.checked)}),t('onlineOnly'))),
              visible.length?roster:muted(t('noMatch')),pages.members.truncated&&pager('members'),
              canEdit&&fold('bProfile',self&&muted(labelFor(self.memberId)),
                field('bIntro',profile.introduction,v=>setProfile({...profile,introduction:v}),{area:true,max:500}),
                field('bTools',profile.capabilities||'',v=>setProfile({...profile,capabilities:v})),
                row(button('bSave',()=>write('team_find',{action:'set_profile',introduction:profile.introduction,capabilities:split(profile.capabilities||'')},r=>{showMember(r.self);setMemberProfile(null);}),false,true),
                  button('bRetry',()=>read('team_find',{action:'profile'},r=>fillProfile(r.member))))),
              canEdit&&fold('bTemplate',muted(`${arch?t(statusTitle[arch.template]||'bBlank'):t('bNoArch')} · ${t('bRevision')} ${arch?.revision||0}`),
                field('bTemplate',template,v=>{setTemplate(v);setConfirmed(false);},{options:Object.entries(statusTitle).map(([id,key])=>[id,t(key)])}),
                muted(t('bSwitch')),h('label',{className:'dc-board-check'},h('input',{type:'checkbox',checked:confirmed,disabled:busy,onChange:e=>setConfirmed(e.target.checked)}),t('bConfirm')),
                button('bApply',()=>write('team_find',{action:'set_architecture',template,expectedRevision:arch?.revision||0},r=>{
                  const next=r.architecture; setArch(next);setConfirmed(false);setAssignment({memberId:'',role:''});
                  setPages(old=>({...old,members:{...old.members,rows:old.members.rows.map(m=>{
                    if(!m.assignedRoleId||(arch?.template===next.template&&next.roles.some(role=>role.id===m.assignedRoleId)))return m;
                    return {...m,assignedRoleId:undefined,role:m.profileRole};
                  })}}));
                }),!confirmed),
                arch?.roles?.length>0&&stack(field('bMember',assignment.memberId,v=>setAssignment({memberId:v,role:members.find(m=>m.memberId===v)?.assignedRoleId||''}),{options:[['',t('bNone')],...memberOptions]}),
                  field('bRole',assignment.role,v=>setAssignment({...assignment,role:v}),{options:[['',t('bNone')],...arch.roles.map(r=>[r.id,r.name])]}),
                  button('bAssign',()=>write('team_find',{action:'assign_role',...assignment,expectedRevision:arch.revision},r=>{setArch({...arch,revision:r.architectureRevision});showMember(r.member);}),!assignment.memberId,true))));
          }
          function addRow(key,x){setPages(old=>({...old,[key]:{...old[key],total:old[key].total+1,rows:[x,...old[key].rows]}}));}
          function tasks(){
            const close=()=>{setTask(null);setComposing('');};
            if(!task&&composing!=='tasks')return stack(between(title('bTasks'),canEdit&&button('bCreate',()=>setComposing('tasks'),false,true)),
              rows('tasks').length?h('div',{className:'dc-list'},rows('tasks').map(x=>h('article',{key:x.id,className:'dc-task'},
                between(row(h('strong',null,x.title),h('span',{className:'dc-board-badge'},stateLabel(x.status))),button(canEdit?'bDetails':'viewTask',()=>openTask(x.id))),
                muted(ownerText(ownerKey(x))),muted(t(x.deliveryMode==='interrupt'?'deliveryInterrupt':'deliveryAppend'))))):muted(t(canEdit?'bNoTask':'bEmpty')),pager('tasks'));
            const editor=task?card(between(title('bDetails'),button('bClose',close)),fold('moreInfo',idHint(`${task.id} · ${t('bRevision')} ${task.revision}`)),
              taskFields(task,setTask),muted(stateLabel(task.status)),row(
                button('bSaveTask',()=>write('team_task',{action:'update',taskId:task.id,expectedRevision:task.revision,...taskPayload(task)},taskSaved),!task.title.trim(),true),
                button(task.status==='completed'?'bReopen':'bComplete',()=>write('team_task',{action:task.status==='completed'?'reopen':'complete',taskId:task.id,expectedRevision:task.revision},taskSaved)))):
              card(between(title('bCreate'),button('cancel',close)),muted(t('newTaskHint')),taskFields(draft,setDraft),muted(t('bNotify')),button('bCreate',()=>write('team_task',{action:'create',...taskPayload(draft)},r=>{
                setDraft({title:'',description:'',ownerAgentId:'',blockedBy:'',writeScopes:'',deliveryMode:'append'});addRow('tasks',r.task);close();
              }),!draft.title.trim(),true));
            return h('section',{className:'dc-stack dc-narrow',tabIndex:-1,ref:detailsRef},pages.members?.truncated&&button('bMore',()=>load('members',true)),canEdit?editor:task?card(between(h('strong',null,task.title),button('bClose',close)),muted(ownerText(task.ownerAgentId)),muted(stateLabel(task.status)),h('p',{className:'dc-board-body'},task.description)):button('bClose',close));
          }
          function talk(){
            const target=(value,set)=>field('bTalkTo',value,set,{options:[['',t('bPublic')],...memberOptions,...(value&&!memberOptions.some(([id])=>id===value)?[[value,labelFor(value)]]:[])]});
            const signalLabels={requested:'signalRequested',accepted:'signalAccepted',rejected:'signalRejected',completed:'signalCompleted',failed:'signalFailed'};
            const signalInvalid=!!topic.requestId&&!topic.toAgentId;
            const compose=card(between(title('newTalk'),button('cancel',()=>setComposing(''))),field('bTopic',topic.topic,v=>setTopic({...topic,topic:v}),{max:240}),
              picks('bSelect','bParticipants',topic.participants,memberOptions,v=>setTopic({...topic,participants:v})),
              field('bMessage',topic.message,v=>setTopic({...topic,message:v}),{area:true,max:4000}),muted(t('bNotify')),
              h('label',{className:'dc-board-check'},h('input',{type:'checkbox',checked:!!topic.requestId,disabled:busy,onChange:e=>setTopic({...topic,requestId:e.target.checked?crypto.randomUUID():'',toAgentId:''})}),t('requestConfirmation')),
              topic.requestId&&stack(field('confirmationTarget',topic.toAgentId||'',v=>setTopic({...topic,toAgentId:v}),{options:[['',t('bSelect')],...memberOptions.filter(([id])=>id!==self?.memberId)]}),muted(t('confirmationHint'))),
              row(...['start','brainstorm'].map(action=>button(action==='start'?'bDiscussion':'bBrainstorm',()=>write('team_talk',{
                action,topic:topic.topic.trim(),message:topic.message,participants:split(topic.participants),...(topic.requestId?{toAgentId:topic.toAgentId,signal:{requestId:topic.requestId,status:'requested'}}:{})
              },r=>{const x=r.result;setComposing('');setTopic({topic:'',message:'',participants:''});addRow('talk',{...x,messageCount:x.messages.length,lastMessage:x.messages.at(-1)?.text.slice(0,180)});}),!topic.topic.trim()||signalInvalid,action==='start'))));
            if(!thread&&canEdit&&composing==='talk')return h('div',{className:'dc-narrow dc-stack',tabIndex:-1,ref:detailsRef},pages.members?.truncated&&button('bMore',()=>load('members',true)),compose);
            if(!thread)return stack(between(title('bTalk'),canEdit&&button('newTalk',()=>setComposing('talk'),false,true)),muted(t('bUntrusted')),
              rows('talk').length?h('div',{className:'dc-list'},rows('talk').map(x=>h('article',{key:x.id,className:'dc-task'},
                between(row(h('strong',null,x.topic),h('small',null,`${t(x.kind==='brainstorm'?'bBrainstorm':'bTalk')} · ${x.messageCount||0}`)),
                  button('bRead',()=>{setReply('');setDirect('');openThread(x.id);})),x.lastMessage&&muted(x.lastMessage)))):muted(t(canEdit?'noTalk':'bEmpty')),pager('talk'));
            const latestSignals=new Map();
            for(const m of thread.messages)if(m.signal)latestSignals.set(m.signal.requestId,m.signal);
            function appended(r){
              setThread({...thread,messages:[...thread.messages,r.result]});
              setPages(old=>({...old,talk:{...old.talk,rows:old.talk.rows.map(x=>x.id===thread.threadId?{...x,messageCount:x.messageCount+1,lastMessage:r.result.text}:x)}}));
            }
            function signalControls(m){
              if(!m.signal)return null;
              const latest=latestSignals.get(m.signal.requestId),response=signalResponses[m.signal.requestId]||'';
              const eligible=m.signal.status==='requested'&&m.to===self?.memberId&&['requested','accepted'].includes(latest.status)&&thread.status!=='closed'&&access!=='read';
              const actions=(latest.status==='requested'?['accepted','rejected']:['completed','failed','rejected']).map(status=>button(({accepted:'signalAccept',rejected:'signalReject',completed:'signalComplete',failed:'signalFail'})[status],()=>write('team_talk',{
                action:'reply',threadId:thread.threadId,signal:{requestId:m.signal.requestId,status,...(response.trim()?{response:response.trim()}:{})}
              },r=>{appended(r);setSignalResponses({...signalResponses,[m.signal.requestId]:''});})));
              return stack(h('span',{className:'dc-board-badge'},t(signalLabels[m.signal.status])),m.signal.response&&h('p',{className:'dc-board-body'},m.signal.response),
                m.signal.status==='requested'&&latest!==m.signal&&muted(t(signalLabels[latest.status])),
                eligible&&(thread.truncated?muted(t('signalHistory')):stack(field('signalResponse',response,v=>setSignalResponses({...signalResponses,[m.signal.requestId]:v}),{area:true,max:2000}),
                  row(...actions))));
            }
            return h('section',{className:'dc-stack',tabIndex:-1,ref:detailsRef},between(h('h3',null,thread.topic),button('bClose',()=>setThread(null))),
              muted(t('bUntrusted')),...thread.messages.map(m=>h('article',{key:m.id,className:'dc-box dc-stack'},muted(`${labelFor(m.senderId)} · ${new Date(m.createdAt).toLocaleString()}`),h('p',{className:'dc-board-body'},m.text),signalControls(m))),
              thread.truncated?button('bMore',()=>openThread(thread.threadId,true)):thread.status==='closed'?muted(t('bThreadClosed')):access==='read'?muted(t('readHint')):
                stack(pages.members?.truncated&&button('bMore',()=>load('members',true)),target(direct,setDirect),field('bMessage',reply,setReply,{area:true,max:4000}),muted(t('bNotify')),
                  button('bReply',()=>write('team_talk',{action:'reply',threadId:thread.threadId,message:reply,...(direct?{toAgentId:direct}:{})},r=>{
                    appended(r);setReply('');
                  }),!reply.trim(),true)));
          }
          function leases(){return stack(muted(t('bLeaseNote')),...rows('locks').map(x=>h('article',{key:x.id,className:'dc-box dc-stack'},h('strong',null,x.resource),muted(labelFor(x.owner)),
            muted(`${t('bExpires')}: ${new Date(x.leaseUntil).toLocaleString()}`),x.taskId&&fold('moreInfo',idHint(x.taskId)))),!rows('locks').length&&muted(t('noLock')),pager('locks'));}
          const content={members:people,tasks,talk:talk,locks:leases};
          return h('section',{className:'dc-stack dc-directory','aria-label':t('title')},
            between(h('div',{className:'dc-compact'},h('h2',null,t('title')),muted(self?`${t('currentContext')} · ${labelFor(self.memberId)}`:status.displayName||t('connected'))),row(button('bSetup',openSetup),button('bRefresh',()=>tab==='talk'&&thread?openThread(thread.threadId):load(tab)))),
            between(h('nav',{className:'dc-tabs','aria-label':t('title')},Object.entries(tabs).map(([key,label])=>h('button',{key,type:'button','aria-pressed':tab===key,onClick:()=>selectTab(key),disabled:busy},t(label)))),
              h('small',{'aria-live':'polite',role:'status'},busy?t('bLoading'):notice||(stamp?`${t('bRecent')} ${stamp}`:''))),
            !canEdit&&muted(t(access)+' · '+t('restricted')),error&&h('div',{className:'dc-error',role:'alert'},error),pages[tab]&&content[tab]());
        }

        const ns = 'dsh-collab';
        ctx.effect(() => ctx.locale.register(ns, {zh:{...copy.zh,...boardText.zh},en:{...copy.en,...boardText.en}}));
        const t = ctx.locale.bind(ns);
        Object.assign(errors,{WORKDIR_INVALID:'badProject',DIRECTORY_OVERLAP:'overlap',ENOSPC:'space',DISK_FULL:'space',ACTIVE_LEASES:'locked',STORE_BUSY:'storeBusy',PICKER_UNAVAILABLE:'pickFailed',OPEN_UNAVAILABLE:'openFailed',MIGRATION_CHECK_FAILED:'reloadStatus',ROLLBACK_UNSAFE:'unsafeRollback'});
        const explain = code => t(code==='NOT_ENROLLED'?'enrollmentRequired':code==='READ_ONLY'?'restricted':Object.hasOwn(errors,code) ? errors[code] : 'error');
        async function post(body) {
          let data;
          try {
            const response = await fetch('/api/dsh-collab/panel', {method:'POST',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(body.action==='pick_directory'?120000:20000),
              headers:{'content-type':'application/json','x-dsh-collab':'1'},body:JSON.stringify(body)});
            data = [401,403].includes(response.status) ? {code:'DENIED'} : await response.json();
          } catch { data = {code:'OFFLINE'}; }
          if (data?.ok !== true) throw Object.assign(new Error(explain(data?.code)),{code:data?.code || 'OFFLINE'});
          return data.value;
        }
        function Panel({sessionId}) {
          React.useSyncExternalStore(fn=>ctx.locale.subscribe(fn),()=>ctx.locale.getSnapshot());
          const [status,setStatus] = React.useState(null);
          const [config,setConfig] = React.useState(!sessionId);
          const [mode,setMode] = React.useState('create');
           const [name,setName] = React.useState('');
           const [teamName,setTeamName] = React.useState('');
           const [folder,setFolder] = React.useState('');
           const [workDir,setWorkDir] = React.useState('');
           const [moveTarget,setMoveTarget] = React.useState('');
           const [moveConsent,setMoveConsent] = React.useState(false);
           const [join,setJoin] = React.useState('');
           const [enrolled,setEnrolled] = React.useState([]);
           const [catalog,setCatalog] = React.useState(null);
           const [query,setQuery] = React.useState('');
           const [selectionBusy,setSelectionBusy] = React.useState(false);
           const [savePhase,setSavePhase] = React.useState('');
           const [selectionError,setSelectionError] = React.useState('');
           const selectionSeq=React.useRef(0);
           const saveGate=React.useRef(false);
          const [error,setError] = React.useState('');
          const [info,setInfo] = React.useState('');
          const [confirm,setConfirm] = React.useState(false);
          const [busy,setBusy] = React.useState(false);
          const [issue,setIssue] = React.useState(null);
          const pathInput=React.useRef(null);
          const nameInput=React.useRef(null);
          const projectInput=React.useRef(null);
          const hintId=React.useId();
          React.useEffect(()=>{
            if(!issue||busy)return;
            (issue.field==='path'?pathInput:issue.field==='workDir'?projectInput:nameInput).current?.focus();
          },[issue,busy]);
          const seq = React.useRef(0);
          async function refresh(change) {
            const request = ++seq.current;
            setBusy(true); setError(''); setInfo(''); setIssue(null);
            try {
              if(change) await post({...change,generation:status.generation});
              const next = await post({action:'status'});
              if(request!==seq.current)return;
               if(change && (next.generation===status.generation || next.configured !== (change.action!=='disconnect'))) throw new Error(t('uncertain'));
               setStatus(next); setConfirm(false);
               setMoveConsent(false);
               if(next.configured)setWorkDir(next.workDir||'');
               if(!status||change||next.issue||status.generation!==next.generation){
                 if(status&&!change&&dirty)setInfo('selectionChanged');
                 setEnrolled(next.enrolledSessionIds || []);setCatalog(null);setQuery('');
               }
              if(!status || change){
                 setName(next.displayName || ''); setTeamName(next.teamName || ''); setWorkDir(next.workDir || ''); setFolder(''); setJoin('');
                const first = next.localTeams[0];
                if(first){setMode('join');setJoin(first.teamDir);} else setMode('create');
              }
              if(change){setInfo('saved');setConfig(true);}
            } catch(err){
              if(seq.current!==request)return;
              if(err.code==='WORKDIR_INVALID')setIssue({field:'workDir',message:err.message});
              else if(['join','create'].includes(change?.action)&&['ENOENT','ENOTDIR','TEAM_EXISTS','EPERM','EACCES','INCOMPATIBLE_STORE','CORRUPT_STORE','STORE_LIMIT','INVALID_INPUT'].includes(err.code)) {
                setIssue({field:'path',message:err.code==='INVALID_INPUT'?t('invalidPath'):err.message});
              } else setError(change && err.code==='OFFLINE'?t('uncertain'):err.message);
            }
            finally{if(seq.current===request)setBusy(false);}
          }
          React.useEffect(()=>{refresh();return()=>{seq.current++;selectionSeq.current++;};},[]);
          const act=(key,fn,style='',disabled=false)=>h('button',{type:'button',className:style,disabled:busy||disabled,onClick:fn},t(key));
          const heading=h('div',{className:'dc-between'},h('h2',null,t('setup')),act('reload',()=>refresh(),'',selectionBusy));
          const message=(value,cls='dc-muted')=>h('p',{className:cls},value);
          const text=(key,value,set,placeholder,opts={})=>{
            const invalid=issue?.field===key;
            return h('label',null,t(key),h('input',{value,disabled:busy,ref:key==='path'?pathInput:key==='workDir'?projectInput:key==='name'?nameInput:undefined,
              onChange:e=>{set(e.target.value);if(invalid)setIssue(null);},placeholder:t(placeholder),...opts,
              'aria-invalid':invalid,'aria-describedby':invalid?hintId:undefined}),
              invalid&&h('span',{id:hintId,role:'alert',className:'dc-error'},issue.message));
          };
           const savedIds=status?.enrolledSessionIds||[];
           const enrolledHere=Boolean(sessionId&&savedIds.includes(sessionId));
           const dirty=enrolled.length!==savedIds.length||enrolled.some(id=>!savedIds.includes(id));
           const board=status?.configured&&!status.issue&&sessionId&&!config&&enrolledHere;
           const choosing=Boolean(status?.configured&&!status.issue&&!board);
           async function loadSessions(){
             const request=++selectionSeq.current;
             setSelectionBusy(true);setSelectionError('');
             try{
               const result=await post({action:'list_sessions',generation:status.generation});
               if(request!==selectionSeq.current)return;
               setCatalog(result);
               if(!dirty)setEnrolled(result.enrolledSessionIds||[]);
               setStatus(old=>({...old,enrolledSessionIds:result.enrolledSessionIds||[]}));
             }catch(err){if(request===selectionSeq.current)setSelectionError(err.message);}
             finally{if(request===selectionSeq.current)setSelectionBusy(false);}
           }
           React.useEffect(()=>{if(choosing)loadSessions();return()=>{selectionSeq.current++;};},[choosing,status?.generation]);
           const canSave=Boolean(status?.writable&&dirty&&!busy&&!selectionBusy&&catalog&&enrolled.length<=200);
           async function saveSessions(){
             if(saveGate.current||!canSave)return;
             saveGate.current=true;setBusy(true);setError('');setInfo('');setSavePhase('savingSessions');
             const request=++seq.current;
             let confirming=false;
             try{
               const result=await post({action:'set_sessions',generation:status.generation,sessionIds:enrolled});
               if(request!==seq.current)return;
               confirming=true;setSavePhase('confirmingSessions');
               if(!result.saved)throw new Error(t('uncertainSessions'));
               const next=await post({action:'status'});
               if(request!==seq.current)return;
               if(!next.configured||next.issue||!next.generation||next.generation===status.generation||next.teamId!==status.teamId||next.teamDir!==status.teamDir||next.instanceId!==status.instanceId||
                  !Array.isArray(next.enrolledSessionIds)||next.enrolledSessionIds.length!==enrolled.length||enrolled.some(id=>!next.enrolledSessionIds.includes(id)))throw new Error(t('uncertainSessions'));
               setStatus(next);setEnrolled(next.enrolledSessionIds);setInfo('enrollmentSaved');setConfig(true);
             }catch(err){if(request===seq.current){
               const uncertain=confirming||['OFFLINE','SAVE_FAILED','SETUP_FAILED'].includes(err.code);
               setError(uncertain?t('uncertainSessions'):err.code==='NO_SESSION'?t('missingSession'):err.message);setConfig(true);
             }}finally{saveGate.current=false;if(request===seq.current){setBusy(false);setSavePhase('');}}
           }
          const hasSettings=status?.configured || status?.teamDir || status?.teamId;
          const local=status?.localTeams || [];
           const joinMode=mode==='join';
           const movedIssue=status?.issue?.code==='TEAM_MOVED';
           const pendingIssue=status?.issue?.code==='MIGRATION_PENDING';
           const changeBlocked=dirty||selectionBusy||!status?.writable;
           async function directoryAction(action,target){
             if(busy||!status||changeBlocked||!target||saveGate.current||(action==='migrate'&&!moveConsent))return;
             saveGate.current=true;
             setBusy(true);setError('');setInfo('');
             try{
               const binding=action==='set_workdir', restoring=action==='cancel_move';
               const payload={action,generation:status.generation,teamId:status.teamId,instanceId:status.instanceId,
                 ...(binding?{workDir:target,previousWorkDir:status.workDir}:{teamDir:target})};
               const result=await post(payload);
               if(!(binding?result?.updated:restoring?result?.restored:result?.saved))throw new Error(t('reloadStatus'));
               const next=await post({action:'status'});
               if(!next.configured||next.teamId!==status.teamId||next.instanceId!==status.instanceId||!next.generation||
                 (binding||restoring?(next.teamDir!==status.teamDir||(binding&&next.workDir!==result.workDir)):(next.generation===status.generation||next.teamDir!==result.teamDir))||
                 next.enrolledSessionIds?.length!==savedIds.length||savedIds.some(id=>!next.enrolledSessionIds.includes(id)))throw new Error(t('reloadStatus'));
               setStatus(next);setMoveTarget('');setMoveConsent(false);setWorkDir(next.workDir||'');setConfig(true);
               if(!next.issue)setInfo(binding?'workdirUpdated':restoring?'rolledBack':'moveDone');
             }catch(err){setError(['OFFLINE','SAVE_FAILED','SETUP_FAILED','TEAM_MOVED','MIGRATION_PENDING','MIGRATION_CHECK_FAILED'].includes(err?.code)?t('reloadStatus'):(err.message||t('error')));}finally{setBusy(false);saveGate.current=false;}
           }
           async function chooseDirectory(setter){
             if(!status)return;setBusy(true);setError('');setInfo('');
             try{const result=await post({action:'pick_directory',generation:status.generation});if(result?.path){setter(result.path);setIssue(null);}}
             catch(err){setError(err.message||t('error'));}finally{setBusy(false);}
           }
           const browse=(label,setter)=>status?.canPick&&h('button',{type:'button',disabled:busy||!status.writable,'aria-label':`${t('pick')} ${t(label)}`,onClick:()=>chooseDirectory(setter)},t('pick'));
           async function openDirectory(){
             if(!status?.teamDir)return;setBusy(true);setError('');setInfo('');
             try{await post({action:'open_directory',generation:status.generation});setInfo('opened');}
             catch(err){setError(err.message||t('error'));}finally{setBusy(false);}
           }
           const candidates=catalog?.sessions||[];
           const available=new Map();
           // Put the current conversation first without selecting it on the user's behalf.
           const current=candidates.find(row=>row.id===sessionId);
           if(current)available.set(current.id,current);
           for(const row of candidates)available.set(row.id,row);
           for(const id of new Set([...savedIds,...enrolled]))if(!available.has(id))available.set(id,{id,live:false,unavailable:true});
           const groups=new Map();
           for(const row of available.values()){
             const project=row.projectName||t('unknownProject');
             if(!`${project} ${row.conversationName||t('untitled')} ${row.id}`.toLowerCase().includes(query.trim().toLowerCase()))continue;
             if(!groups.has(project))groups.set(project,[]);groups.get(project).push(row);
           }
           const enrollment=choosing?h('section',{className:'dc-box dc-stack','aria-label':t('enrollmentTitle'),'aria-busy':selectionBusy},
             h('h3',null,t('enrollmentTitle')),message(t('enrollmentHint')),
             status.writable&&sessionId&&!enrolledHere&&message(t('enrollmentRequired')),
             h('label',null,t('enrollmentSearch'),h('input',{type:'search',value:query,onChange:e=>setQuery(e.target.value)})),
             selectionBusy&&h('progress',{'aria-label':t('working')}),selectionError&&h('p',{className:'dc-error',role:'alert'},selectionError),
             catalog?.partial&&message(t('enrollmentPartial')),
             h('div',{className:'dc-session-list'},...Array.from(groups,([project,rows])=>h('fieldset',{key:project,className:'dc-session-group'},h('legend',null,project),
               rows.map(row=>h('label',{key:row.id,className:'dc-session-check','data-current':row.id===sessionId},
                 h('input',{type:'checkbox',checked:enrolled.includes(row.id),disabled:!status.writable||busy||selectionBusy||(!enrolled.includes(row.id)&&enrolled.length>=200),onChange:e=>{
                   const checked=e.target.checked;setInfo('');setError('');
                   setEnrolled(old=>checked?[...new Set([...old,row.id])]:old.filter(id=>id!==row.id));
                 }}),
                 h('span',null,h('strong',null,row.conversationName||t('untitled')),h('small',{className:'dc-muted'},row.id),
                   row.id===sessionId&&h('small',null,t('bMe')),(!row.live||row.unavailable)&&h('small',null,t(row.unavailable?'enrollmentUnavailable':'enrollmentOffline')))))))),
             catalog&&!groups.size&&message(t(available.size?'enrollmentNoMatch':'enrollmentEmpty')),
             h('p',{role:'status',className:'dc-muted'},`${t('enrollmentCount')}: ${enrolled.length} / 200 · ${t(dirty?'enrollmentDirty':enrolled.length?'enrollmentSaved':'enrollmentNone')}`),
             h('div',{className:'dc-row'},h('button',{type:'button',className:'dc-primary',disabled:!canSave,onClick:saveSessions},t(savePhase||'enrollmentSave')),
               act('enrollmentRestore',()=>setEnrolled(savedIds),'',!dirty||selectionBusy),act('enrollmentReload',loadSessions,'',selectionBusy))):null;
            const setup = status && (hasSettings ? h('div',{className:'dc-stack'},
             h('div',{className:'dc-box dc-stack'},
              h('div',{className:'dc-between'},h('h3',null,status.displayName || status.instanceId || t('current')),
                h('strong',{className:status.issue||!status.configured?'dc-error':'dc-good'},t(status.issue||!status.configured?'unavailable':'connected'))),
               status.issue && message(explain(status.issue.code)+' ('+status.issue.code+')','dc-error'),
               h('div',{className:'dc-between'},h('strong',null,t('dataDir')),!status.issue&&h('small',null,t(status.defaultLocation?'defaultVisible':'custom'))),
               !status.issue&&message(t('invite')), h('code',{className:'dc-path'},status.teamDir),
               h('div',{className:'dc-row'},act('copy',async()=>{try{await navigator.clipboard.writeText(status.teamDir);setError('');setInfo('copied');}catch{setError(t('clipboard'));}},'',!status.teamDir),
                 status.canOpen&&act('open',openDirectory,'',false),
                 sessionId&&status.configured&&!status.issue&&act('go',()=>setConfig(false),'dc-primary',!enrolledHere||dirty||selectionBusy)),
               h('div',{className:'dc-kv'},h('span',null,t('team')),h('span',null,status.teamName?`${status.teamName} · ${status.teamId}`:status.teamId),h('span',null,t('identity')),h('span',null,status.instanceId))),
             dirty&&message(t('blockedDraft')),
             !status.issue&&h('section',{className:'dc-box dc-stack'},h('h3',null,t('workDir')),h('code',{className:'dc-path'},status.workDir),
               status.legacyWorkDir&&message(t('legacyWorkDir')),
               status.writable&&h('details',null,h('summary',null,t('setWorkdir')),h('div',{className:'dc-stack'},message(t('projectChange')),
                 text('workDir',workDir,setWorkDir,'workDirPlaceholder'),h('div',{className:'dc-row'},browse('workDir',setWorkDir),
                 act('saveWorkdir',()=>directoryAction('set_workdir',workDir.trim()),'dc-primary',changeBlocked||!workDir.trim()||workDir.trim()===status.workDir))))),
             (movedIssue||pendingIssue) ? h('div',{className:'dc-box dc-stack'},h('h3',null,t(movedIssue?'moved':'pending')),message(t('migrationHint')),
               h('code',{className:'dc-path'},movedIssue?status.movedTo:status.pendingTo),
               status.writable&&h('div',{className:'dc-row'},act(movedIssue?'follow':'resume',()=>directoryAction(movedIssue?'follow_move':'resume_move',movedIssue?status.movedTo:status.pendingTo),'dc-primary',changeBlocked),
                 pendingIssue&&act('rollback',()=>directoryAction('cancel_move',status.pendingTo),'',changeBlocked))):
             status.writable&&!status.issue&&h('details',{className:'dc-box'},h('summary',null,t('migration')),h('div',{className:'dc-stack'},
               message(t('migrationHint')),text('migrationTarget',moveTarget,v=>{setMoveTarget(v);setMoveConsent(false);},'migrationTarget'),
               browse('migrationTarget',v=>{setMoveTarget(v);setMoveConsent(false);}),
               moveTarget.trim()&&h('label',{className:'dc-session-check'},h('input',{type:'checkbox',checked:moveConsent,disabled:busy||changeBlocked,onChange:e=>setMoveConsent(e.target.checked)}),t('moveConsent')),
               act('confirmMigration',()=>directoryAction('migrate',moveTarget.trim()),'dc-primary',changeBlocked||!moveConsent||!moveTarget.trim()))),
            !sessionId&&message(t('inspect')),
            status.writable && (confirm ? h('div',{className:'dc-box dc-stack'},message(t('leaveHint')),h('div',{className:'dc-row'},act('cancel',()=>setConfirm(false)),act('confirm',()=>refresh({action:'disconnect',instanceId:status.instanceId,teamId:status.teamId}),'dc-error'))):h('div',null,act('leave',()=>setConfirm(true),'dc-error')))
          ) : h('div',{className:'dc-stack'},
            h('div',null,h('h3',null,t('welcome')),message(t('choose'))),
            h('div',{className:'dc-tabs'},['create','join'].map(key=>h('button',{type:'button',disabled:busy,key,'aria-pressed':mode===key,onClick:()=>{setMode(key);setError('');setInfo('');setIssue(null);}},t(key)))),
            h('form',{className:'dc-box dc-stack',onSubmit:e=>{
              e.preventDefault(); if(busy||!status.writable)return;
               const teamDir=(joinMode?join:folder).trim();
              if(joinMode&&!teamDir)return setIssue({field:'path',message:t('invalidPath')});
              if(name.length>80)return setIssue({field:'name',message:t('invalidDisplay')});
               refresh({action:mode,teamDir,...(joinMode?{}:{teamName:teamName.trim(),workDir:workDir.trim()}),displayName:name.trim()});
            }},
              message(t(joinMode?'joinHint':'newHint')),
               joinMode ? h(React.Fragment,null,local.length>0&&h('label',null,t('discover'),h('select',{value:local.find(r=>r.teamDir===join)?.teamDir||'',disabled:busy,onChange:e=>{setJoin(e.target.value);setIssue(null);}},h('option',{value:''},t('fallback')),local.map(r=>h('option',{key:r.teamDir,value:r.teamDir},r.teamName?`${r.teamName} · ${r.teamId}`:r.teamId)))),
                 text('path',join,setJoin,'paste',{required:true}),browse('path',setJoin)) : h(React.Fragment,null,
                   text('teamName',teamName,setTeamName,'teamNamePlaceholder',{maxLength:80}),
                   h('div',{className:'dc-stack'},text('path',folder,setFolder,'blank'),h('div',{className:'dc-row'},browse('dataDir',setFolder),folder&&act('defaultVisible',()=>setFolder(''))),
                     !folder.trim()&&h('small',null,`${t('defaultVisible')}: ${status.defaultDir}`)),
                   h('div',{className:'dc-stack'},text('workDir',workDir,setWorkDir,'workDirPlaceholder'),message(t('projectHint')),browse('workDir',setWorkDir),
                     !workDir.trim()&&h('small',null,`${t('defaultVisible')}: ${status.defaultWorkDir}`))),
               text('name',name,setName,'example',{maxLength:80}),message(t('caution')),
              h('button',{className:'dc-primary',disabled:busy||!status.writable||(joinMode&&!join.trim()),type:'submit'},t(mode)))
          ));
           return h('section',{className:'dc'+(sessionId?' dc-view':''),'data-conversation-scroll':sessionId?'':undefined},h('style',null,css+boardCss+layoutCss),
              board ? h('div',{className:'dc-wrap'},h(Board,{key:status.generation+sessionId,sessionId,status,openSetup:()=>{setInfo('');setConfig(true);refresh();},call:(id,tool,args)=>post({action:'perform',generation:status.generation,sessionId:id,tool,args})})) :
               h('div',{className:'dc-narrow dc-stack','aria-busy':busy},heading,busy&&h('progress',{'aria-label':t('working')}),error&&h('p',{className:'dc-error',role:'alert'},error),info&&h('p',{className:'dc-good',role:'status'},t(info)),status&&!status.writable&&message(t(status.fromEnv?'env':'readonly')),enrollment,setup));
        }
        for (const [name,order] of [['settings.section',31],['conversation.view',15]]) {
          ctx.slots.inject(name,()=>ctx.slots.register({name,id:ns,order,label:()=>t('title')},props=>h(Panel,{key:props.sessionId||'settings',sessionId:name==='conversation.view'?props.sessionId:undefined})));
        }
      }
    };
  }
});
