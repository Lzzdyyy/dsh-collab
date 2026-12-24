window.__ModuleLoader__.load({
  id: '@lzzdyyy/dsh-collab',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const copy = {
      zh: {
        deliveryMode:'任务投递模式',deliveryAppend:'追加 · 下一轮处理',deliveryInterrupt:'插话 · 下一步处理',deliveryHint:'插话不会取消正在执行的步骤。',offlineHint:'对方离线，重新上线后才能接收通知。',editHint:'仅更改投递模式不会重发已送出的通知。',generating:'生成中',idle:'空闲',runtimeUnknown:'运行状态未知',
        saveAndOpen:'保存并进入团队',needsReply:'待我确认',awaitingReply:'等对方确认',
        triageNewCost:'启用或更换监听设置后，仅分类此后的新公共消息。接收会话在线时会将消息前 1,200 个字符、来源、主题和事件 ID 发给服务商，可能产生费用。',
        archivedSaved:'已归档的参与记录',archivedNote:'归档不会自动退队。取消勾选并保存可移除记录；要重新选择，请先在 DSH 取消归档。',onlySelected:'只看已选',noSelection:'当前没有已选的可用会话。',archivedTarget:'原提醒会话已归档。可选择其他会话，或移除原参与记录。',
        sendRequest:'发送确认请求',requestHint:'向选中的成员插话请求确认，不会自动完成任务。',refreshPeople:'刷新成员状态',resolvedTasks:'已结束的任务',
        discardChanges:'放弃修改',confirmDiscard:'确定放弃修改？',saveFirst:'请先保存修改，再变更任务状态。',
        savedDraft:'已返回原草稿，未更改收件人。请先发送、保存或取消。',discardSetup:'放弃草稿并进入设置？',draftHint:'有未保存的草稿',
        talkSearch:'搜索已加载的主题和最新消息',talkFilter:'筛选已加载的讨论',talkNone:'已加载的讨论中没有匹配项。',clearFilters:'清除筛选',
        refreshThread:'刷新讨论',refreshThreadHint:'阅读时暂停自动更新。刷新从首页读取，保留回复草稿。',sharedNotice:'定向通知不是私聊，团队成员仍可查看。',
        markRead:'将已加载的消息标为已读',markedRead:'已更新阅读进度',readHintOnly:'标为已读不会发送确认或完成任务。',
        requestConfirmation:'请求成员明确确认',confirmationTarget:'确认接收人',confirmationHint:'确认信号是结构化回执，不是普通回复，也不会自动完成任务。接收人可接受、拒绝，再报告完成或失败。',signalRequested:'等待确认',signalAccepted:'已接受',signalRejected:'已拒绝',signalCompleted:'已报告完成',signalFailed:'已报告失败',signalAccept:'接受请求',signalReject:'拒绝请求',signalComplete:'报告完成',signalFail:'报告失败',signalResponse:'确认说明（可选）',signalHistory:'加载完整讨论后可响应确认请求，避免使用过期状态。',signalSent:'确认信号已发布',
        savingSessions:'正在保存设置…',confirmingSessions:'正在核对设置…',uncertainSessions:'设置可能已保存，但未能确认。请点「重新检查」核对后再操作。',
        triageTitle:'公共消息分流（监听模型）',triageHint:'只看未指定收件人、未 @ 成员且未指定参与者的公共消息，判断是否需要提醒。定向消息、任务和确认回执不依赖监听模型。',
        readingSessions:'正在读取本机会话…',updatingSessions:'正在更新会话，已保留当前选择…',unverifiedSession:'新增会话暂时无法核实，请重新读取或取消勾选后再保存。',triagePaused:'目标已归档',triageClear:'清除监听设置',triageIncomplete:'请选择服务商和模型',triageStopping:'保存后将关闭监听',
        triageTarget:'提醒哪个本机会话',triageOff:'关闭',triageFirst:'请先在上方勾选会话。',triageProvider:'模型服务商',triageModel:'监听模型',triageChoose:'请选择',triagePolicy:'本实例的唤醒策略不允许公共消息分流。',triageRestart:'请重启本实例并刷新页面后设置监听模型。',
        triageCost:'保存后，所选会话在线时会把公共消息前 1,200 个字符、来源、主题和事件 ID 发给服务商，可能包含历史消息并产生费用。',triageUnavailable:'暂无可用模型。请检查 DSH 模型服务商设置并重新读取。',triageSave:'保存会话与分流设置',triageSaved:'会话与分流设置已保存',triageDirty:'分流设置尚未保存。',triageRetry:'重新读取模型',
        missingSession:'有会话已不可用，请重新读取会话并取消勾选失效项。',selectionChanged:'团队连接或名单已变化。请按最新名单重新选择。',
        enrollmentSearch:'搜索项目、对话或会话 ID',enrollmentCount:'已选择',enrollmentLimit:'最多选择 200 个会话。',enrollmentDirty:'选择尚未保存。勾选不会立即加入团队。',enrollmentSaved:'参与会话已保存',enrollmentEmpty:'没有可选择的会话。打开项目中的对话后重新读取。',enrollmentNoMatch:'没有匹配的会话。',enrollmentPartial:'部分会话未能读取；已保存的会话仍会保留，可取消勾选。',enrollmentUnavailable:'不可用 / 已保存',enrollmentOffline:'离线',enrollmentReload:'重新读取会话',enrollmentRestore:'撤销未保存的更改',enrollmentRequired:'当前会话尚未保存加入团队。请勾选并保存后进入。',
        project:'项目名称',conversation:'对话名称',unknownProject:'未指定项目',untitled:'未命名对话',unknownMember:'未登记成员',
        publicHint:'填写的名称对团队可见，只影响这一位成员。项目和对话留空时，本机显示 DSH 标题，其他实例看不到本机标题。',enrollmentTitle:'选择加入团队的会话',enrollmentHint:'首次安装、升级或连接团队都不会自动加入会话。手动勾选并保存后才会接收团队消息、任务和通知；可取消已保存的离线会话，也可保存为空。',enrollmentSave:'保存参与会话',enrollmentNone:'尚未选择会话',
        requiredName:'请填写显示名称。',search:'搜索已加载的成员、项目、对话或角色',all:'全部',onlineOnly:'只看在线',noMatch:'没有匹配的成员。试试其他关键词或加载更多。',
        peopleHint:'点名称旁的铅笔改名；展开资料可查看身份和能力。',owner:'负责人',moreInfo:'技术信息',newTalk:'新建讨论',unread:'未读',
        noTalk:'还没有讨论。可以邀请成员一起讨论，或发起头脑风暴。',noLock:'当前没有生效的建议锁。',newTaskHint:'先写任务标题，再选择负责的对话。任务说明可留空。',
        unavailableTask:'未加载的前置任务',memberInfo:'查看身份与能力',currentContext:'当前对话',
        manage:'编辑角色与权限',access:'成员权限',collaborate:'协作模式',review:'审查模式（可回帖）',read:'只读模式',
        noDuty:'未分配职责(使用默认)',defaultHint:'没有额外的团队职责，沿用此会话原有的 Agent 设置。',profileTag:'名片标签',sessionCard:'当前会话的团队名片',cardHint:'介绍这位 Agent 擅长什么，方便团队成员分派任务。内容仅用于团队名片，不是项目介绍，也不会改变职责或权限。',
        unsavedRoles:'尚未保存',replaceRoles:'保存将替换现有职责内容。保留同一职责的成员分配。',replaceConsent:'确认替换现有职责内容',
        editingDuty:'正在编辑的职责',newDuty:'新职责',needsFix:'需修改',fixRole:'定位到首个错误',invalidSkills:'能力标签最多 20 项，每项最多 80 个字符。',reloadDiscard:'放弃修改并重新读取？',
        architectureTitle:'团队架构与职责分配',source:'选择方案',currentRoles:'当前团队的职责',startBlank:'空白 · 自定义',emptyRoles:'还没有职责。添加第一项，或选用软件、游戏团队的预设。',
        roleHelp:'先保存职责清单，再为成员分配职责。不会自动分派任务或更改权限。',editRoles:'编辑职责',addRole:'添加职责',removeRole:'移除职责',saveRoles:'保存职责清单',roleLimit:'最多添加 30 项职责。',duplicateRole:'职责名称重复，请换一个名称。',
        roleOutputs:'交付物',keepRoles:'同一方案中，修改名称或内容会保留成员分配。',resetRoles:'切换方案会清空所有团队职责分配。个人职责不受影响。',dropRoles:'保存后，以下职责的成员分配将被撤销：',confirmRoles:'我确认撤销上述分配',staleRoles:'团队分工已更新。请保留需要的内容，取消本次修改后重新编辑。',
        chooseMember:'请选择成员',assignDuty:'分配团队职责',clearDuty:'撤销团队职责',personalFirst:'此成员设置了个人职责。团队分配会保留，关闭个人职责后才生效。',previewRoles:'预览职责',cancelRoles:'取消修改',
        lead:'领队 / 整合|协调方向与整合交付|决策|整合结果',analyst:'需求分析|澄清需求和验收标准|需求摘要|验收条件',developer:'实现工程师|实现和维护代码|代码变更|实现说明',tester:'测试 / 审查|验证行为并发现风险|测试结果|审查发现',
        producer:'制作 / 统筹|统筹目标与依赖|计划|决策记录',designer:'玩法策划|设计玩法与体验|玩法方案|平衡假设',artist:'美术 / 视觉|定义视觉方向和资源需求|视觉说明|资源清单',gameDeveloper:'程序|实现游戏系统|代码变更|技术说明',gameTester:'测试|验证玩法和系统质量|测试结果|问题列表',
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
        deliveryMode:'Task delivery mode',deliveryAppend:'Append · next turn',deliveryInterrupt:'Interrupt · next step',deliveryHint:'Interrupt does not cancel the running step.',offlineHint:'Offline. Notifications wait for this member to come online.',editHint:'Changing the mode alone does not resend a delivered notification.',generating:'Generating',idle:'Idle',runtimeUnknown:'Runtime status unknown',
        saveAndOpen:'Save and open team',needsReply:'Needs my response',awaitingReply:'Awaiting their response',
        sendRequest:'Send confirmation request',requestHint:'Ask the selected member at their next step. This never completes a task.',refreshPeople:'Refresh member status',resolvedTasks:'Finished tasks',
        discardChanges:'Discard edits',confirmDiscard:'Confirm discard?',saveFirst:'Save edits before changing task status.',
        savedDraft:'Resumed your draft without changing recipients. Send, save or cancel it first.',discardSetup:'Discard drafts and open settings?',draftHint:'Unsaved draft',
        talkSearch:'Search loaded topics and latest messages',talkFilter:'Filter loaded discussions',talkNone:'No matches in loaded discussions.',clearFilters:'Clear filters',
        refreshThread:'Refresh discussion',refreshThreadHint:'Updates pause while reading. Refresh returns to the first page and keeps your draft.',sharedNotice:'Direct notifications are not private. Team members can still read the message.',
        markRead:'Mark loaded messages as read',markedRead:'Reading progress updated',readHintOnly:'Marking as read does not send confirmation or complete a task.',
        requestConfirmation:'Request explicit confirmation',confirmationTarget:'Confirmation recipient',confirmationHint:'Structured acknowledgements are not ordinary replies and never complete tasks automatically. Recipients can accept or reject, then report completion or failure.',signalRequested:'Awaiting confirmation',signalAccepted:'Accepted',signalRejected:'Rejected',signalCompleted:'Reported complete',signalFailed:'Reported failed',signalAccept:'Accept request',signalReject:'Reject request',signalComplete:'Report complete',signalFail:'Report failure',signalResponse:'Confirmation note (optional)',signalHistory:'Load the full discussion before responding to avoid acting on an outdated status.',signalSent:'Confirmation signal posted',
        archivedSaved:'Archived memberships',archivedNote:'Archiving does not remove membership. Uncheck and save to remove it. Restore the session in DSH before selecting it again.',onlySelected:'Selected only',noSelection:'No available sessions selected.',archivedTarget:'The previous listener target was archived. Choose another session or remove its membership.',
        savingSessions:'Saving settings…',confirmingSessions:'Checking settings…',uncertainSessions:'Settings may have been saved. Use Check again before retrying.',
        triageNewCost:'Enabling or changing the listener only classifies new public posts from that point. While the session is online, up to 1,200 characters, sender, topic and event ID go to the provider and may incur charges.',
        triageTitle:'Public message triage (listener model)',triageHint:'Only reviews public posts without recipients, mentions or participants. Direct messages, tasks and confirmations do not need a listener.',
        readingSessions:'Loading local sessions…',updatingSessions:'Updating sessions, keeping your selection…',unverifiedSession:'New selections could not be verified. Reload sessions or uncheck them before saving.',triagePaused:'Target archived',triageClear:'Clear listener settings',triageIncomplete:'Choose a provider and model',triageStopping:'Saving will turn off the listener',
        triageTarget:'Local session to notify',triageOff:'Off',triageFirst:'Select a session above first.',triageProvider:'Model provider',triageModel:'Listener model',triageChoose:'Choose…',triagePolicy:'The wake policy on this instance does not allow public triage.',triageRestart:'Restart this instance and refresh to configure a listener.',
        triageCost:'After saving, while the session is online, up to 1,200 characters per public post plus sender, topic and event ID go to this provider. This may include past posts and incur charges.',triageUnavailable:'No models available. Check DSH provider settings and reload.',triageSave:'Save sessions and triage',triageSaved:'Sessions and triage saved',triageDirty:'Unsaved triage changes.',triageRetry:'Reload models',
        missingSession:'A session is no longer available. Reload sessions and deselect unavailable entries.',selectionChanged:'The connection or roster changed. Check the latest selection before editing.',
        enrollmentSearch:'Search projects, conversations or session IDs',enrollmentCount:'Selected',enrollmentLimit:'Select at most 200 sessions.',enrollmentDirty:'Unsaved selection. Checking a box does not enroll a session.',enrollmentSaved:'Participating sessions saved',enrollmentEmpty:'No sessions available. Open a project conversation and reload.',enrollmentNoMatch:'No matching sessions.',enrollmentPartial:'Some sessions could not be loaded. Saved sessions remain selected and can be removed.',enrollmentUnavailable:'Unavailable / saved',enrollmentOffline:'Offline',enrollmentReload:'Reload sessions',enrollmentRestore:'Undo unsaved changes',enrollmentRequired:'This session has not been saved for this team. Select and save it before opening the board.',
        project:'Project name',conversation:'Conversation name',unknownProject:'No project',untitled:'Untitled conversation',unknownMember:'Unregistered member',
        publicHint:'Names you enter are visible to the team for this member only. Leave project or conversation blank to use local DSH titles, which are not shared.',enrollmentTitle:'Choose sessions for this team',enrollmentHint:'Installing, upgrading or connecting never enrolls sessions automatically. Manually select and save sessions to receive team messages, tasks and notifications. Saved offline sessions can be removed; an empty selection can be saved.',enrollmentSave:'Save participating sessions',enrollmentNone:'No sessions selected',
        requiredName:'Enter a display name.',search:'Search loaded members, projects, conversations or roles',all:'All',onlineOnly:'Online only',noMatch:'No matches. Try another search or load more members.',
        peopleHint:'Use the pencil to rename a member. Expand their profile for identity and capabilities.',owner:'Owner',moreInfo:'Technical details',newTalk:'New discussion',unread:'Unread',
        noTalk:'No discussions yet. Invite someone to a discussion or brainstorm.',noLock:'No active advisory locks.',newTaskHint:'Enter a task title, then select a conversation. The description is optional.',
        unavailableTask:'Prerequisite not loaded',memberInfo:'Identity & capabilities',currentContext:'Current conversation',
        manage:'Edit role & access',access:'Member access',collaborate:'Collaboration mode',review:'Review & reply',read:'Read only',
        noDuty:'No assigned role (default)',defaultHint:'No extra team duties. The conversation keeps its existing Agent settings.',profileTag:'Profile label',sessionCard:'Team profile for this conversation',cardHint:'Tell teammates what this Agent can help with. This is not a project description and does not change duties or permissions.',
        unsavedRoles:'Not saved',replaceRoles:'This will replace the role descriptions and retain assignments for matching roles.',replaceConsent:'Confirm replacing existing role descriptions',
        editingDuty:'Role to edit',newDuty:'New role',needsFix:'Needs changes',fixRole:'Go to first error',invalidSkills:'Enter up to 20 capabilities, each up to 80 characters.',reloadDiscard:'Discard edits and reload?',
        architectureTitle:'Team structure & assignments',source:'Choose a starting point',currentRoles:'Current team roles',startBlank:'Blank · custom',emptyRoles:'Add a role or start from the software or game team preset.',
        roleHelp:'Save the roles first, then assign them to members. This does not assign tasks or change permissions.',editRoles:'Edit roles',addRole:'Add role',removeRole:'Remove role',saveRoles:'Save roles',roleLimit:'Up to 30 roles.',duplicateRole:'Choose a unique role name.',
        roleOutputs:'Deliverables',keepRoles:'Editing existing roles keeps their assignments.',resetRoles:'Switching templates clears all team role assignments. Personal roles are unaffected.',dropRoles:'Assignments will be removed for:',confirmRoles:'Confirm removal of these assignments',staleRoles:'Team roles have changed. Copy any edits you need, cancel and start again.',
        chooseMember:'Choose a member',assignDuty:'Assign team role',clearDuty:'Unassign team role',personalFirst:'This member has a personal role. The team assignment takes effect when the personal override is turned off.',previewRoles:'Role preview',cancelRoles:'Cancel changes',
        lead:'Lead / integration|Coordinate direction and delivery|Decisions|Integrated work',analyst:'Analyst|Clarify requirements and acceptance criteria|Requirements|Acceptance criteria',developer:'Developer|Implement and maintain code|Code changes|Implementation notes',tester:'QA / review|Verify behavior and find risks|Test results|Review findings',
        producer:'Producer|Coordinate goals and dependencies|Plan|Decision log',designer:'Game designer|Design gameplay and experience|Gameplay design|Balance assumptions',artist:'Artist|Define visual direction and asset needs|Visual brief|Asset list',gameDeveloper:'Programmer|Build game systems|Code changes|Technical notes',gameTester:'QA|Verify gameplay and system quality|Test results|Issue list',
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
.dc.dc-view{height:100%;width:100%;min-height:0;overflow:auto;flex:1 1 auto;padding:24px clamp(16px,4vw,48px) 64px;isolation:auto}
/* Only actual controls take precedence over the transcript resize handles. */
.dc.dc-view :is(button,input,select,textarea,summary,label){position:relative;z-index:1;scroll-margin-block-end:calc(var(--dsh-composer-height,0px) + 16px)}
.dc *, .dc *::before,.dc *::after{box-sizing:border-box;min-width:0}
.dc .dc-wrap{width:100%;max-width:1120px;margin:auto}.dc .dc-narrow{max-width:640px;margin:0 auto;width:100%}
.dc h2,.dc h3,.dc p{margin:0}.dc h2{font-size:20px;line-height:1.35;font-weight:600}.dc h3{font-weight:600;font-size:15px}
.dc .dc-stack{display:flex;flex-direction:column;gap:14px}.dc .dc-row,.dc .dc-between{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.dc .dc-between{justify-content:space-between}
.dc .dc-box{padding:16px;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.dc .dc-muted,.dc small{font-size:13px;color:var(--dsw-alias-label-secondary)}.dc .dc-error{color:var(--dsw-alias-state-error-primary)}.dc .dc-good{color:var(--dsw-alias-state-success-primary)}
.dc label{display:grid;gap:6px;font-size:13px;font-weight:500}.dc button,.dc textarea,.dc input,.dc select{font:inherit;font-weight:400;color:inherit;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);padding:8px 11px;border-radius:9px;max-width:100%}.dc textarea{resize:vertical}
.dc button,.dc summary,.dc select{cursor:pointer}.dc button{min-height:36px;font-size:13px;font-weight:500;transition:background .15s}.dc button:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}.dc :disabled{opacity:.56;cursor:not-allowed}.dc :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dc button.dc-primary{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);border-color:transparent}.dc button.dc-primary:hover:not(:disabled){background:var(--dsw-alias-label-primary);opacity:.86}
.dc .dc-tabs{display:flex;gap:4px;max-width:100%;padding:4px;border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent)}
.dc .dc-tabs button{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.dc .dc-tabs button[aria-pressed=true]{background:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);font-weight:650;box-shadow:0 1px 3px color-mix(in srgb,currentColor 10%,transparent)}
.dc .dc-draft-dot{width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.dc .dc-session-list{max-height:clamp(10rem,30vh,20rem);overflow:auto;display:grid;gap:12px}.dc .dc-session-group{margin:0;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px}.dc .dc-session-check{display:flex;align-items:center;gap:10px;min-height:44px;padding:8px;cursor:pointer}.dc .dc-session-check input{flex:none;width:18px;height:18px;accent-color:var(--dsw-alias-brand-primary)}.dc .dc-session-check span{display:grid;gap:2px}.dc .dc-session-check[data-current=true]{background:var(--dsw-alias-bg-layer-1);border-radius:8px}
.dc .dc-triage summary{padding-block:10px;border-top:1px solid var(--dsw-alias-border-l1);font-weight:500}
.dc .dc-path{display:block;user-select:all;white-space:pre-wrap;background:var(--dsw-alias-bg-layer-1);border-radius:8px;padding:12px;font-size:13px}.dc summary{font-size:13px}.dc details[open] summary{margin-bottom:10px}.dc .dc-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13px}.dc .dc-kv span:nth-child(odd){color:var(--dsw-alias-label-secondary)}.dc progress{width:100%;height:4px;accent-color:var(--dsw-alias-brand-primary)}
@media(max-width:640px){.dc button,.dc select,.dc input:not([type=checkbox]){min-height:44px}.dc.dc-view{padding:16px 12px 44px}}@media(prefers-reduced-motion:reduce){.dc button{transition:none}}`;

    const errors = {INVALID_INPUT:'badInput',ENOENT:'missing',ENOTDIR:'missing',TEAM_EXISTS:'exists',EACCES:'permission',EPERM:'permission',INCOMPATIBLE_STORE:'corrupt',CORRUPT_STORE:'corrupt',STORE_LIMIT:'corrupt',SETUP_BUSY:'stale',STALE_TEAM:'stale',CONFIG_UNAVAILABLE:'readonly',ENV_CONFIG_READ_ONLY:'env',ALREADY_CONFIGURED:'stale',NO_SESSION:'session',DEPENDENCIES_PENDING:'deps',REVISION_CONFLICT:'revision',SAVE_FAILED:'uncertain',SETUP_FAILED:'uncertain',DENIED:'denied',OFFLINE:'offline',TEAM_MOVED:'moved',MIGRATION_PENDING:'pending'};
    return {
      inject:['slots','locale'],
      apply(ctx) {
        // Board components and their dictionaries share this plugin context.
        const boardText = {
          zh: {
            bNoActiveTasks:'当前没有待处理任务',bNoLoadedActiveTasks:'已加载的记录中没有待处理任务；可加载更多查看。',
            bOnChange:'自动更新 · 有变化时',bAuto:'自动更新 · 约 5 秒',bAutoToggle:'自动更新',bAutoHidden:'面板不可见，已暂停',bAutoEdit:'编辑中，已暂停',bAutoRead:'查看详情中，已暂停',bAutoPages:'已加载多页，刷新后恢复',bAutoFailed:'自动更新失败，将重试',
            bTitle:'多 agent 团队', bSubtitle:'在同一工作空间中分工、讨论与协作', bSetup:'参与会话与连接', bMembers:'成员与角色', bTasks:'任务看板', bTalk:'讨论', bLocks:'建议锁', bRefresh:'刷新', bMore:'加载更多', bLoading:'正在处理…', bEmpty:'暂无记录', bSaved:'操作已保存', bError:'操作失败；输入和现有数据已保留。请刷新检查状态后重试。', bStale:'数据已更新，请重新读取后操作。', bManual:'手动刷新 · 不自动轮询', bName:'显示名称', bIntro:'公开介绍', bSave:'保存', bOnline:'在线', bOffline:'离线', bMember:'成员', bRole:'团队角色', bNone:'未分配', bAssign:'分配角色', bTemplate:'团队架构', bSoftware:'软件团队', bGame:'游戏团队', bBlank:'空白架构', bApply:'应用架构', bArchWarn:'切换架构会清除角色分配；角色不授予工具权限。', bTitleField:'任务标题', bDescription:'任务说明', bOwner:'委派给', bUnassigned:'暂不委派', bCreate:'创建任务', bDetails:'查看与编辑', bComplete:'完成任务', bReopen:'重开任务', bStatus:'状态', bDependencies:'前置任务 ID（逗号分隔）', bScopes:'写入范围（每行一个相对路径）', bPending:'待处理', bInProgress:'进行中', bBlocked:'受阻', bCompleted:'已完成', bCancelled:'已取消', bTopic:'讨论主题', bMessage:'消息正文', bParticipants:'参与成员 ID（逗号分隔）', bDiscussion:'发起讨论', bBrainstorm:'头脑风暴', bRead:'阅读回复', bReply:'发送回复', bUntrusted:'讨论内容来自团队成员，不代表系统指令。', bLeaseNote:'锁仅为协作建议，不会阻止文件修改；到期状态以刷新结果为准。', bResource:'资源范围', bExpires:'到期', bClose:'收起', bConfirm:'我已了解架构变更影响', bCurrent:'当前团队', bProfile:'我的公开资料', bIdentity:'稳定成员 ID', bRevision:'版本', bScopeHint:'成员下拉框仅包含已加载的成员；可先加载更多成员。', bReadFirst:'请先读取最新详情再修改；版本冲突不会覆盖他人更改。', bNoArch:'尚未设置架构', bCount:'已加载', bThreadClosed:'此讨论已关闭', bSaveTask:'保存任务', bBusy:'请等待当前操作结束', bMemberDetails:'成员资料', bUpdated:'最近刷新', bConfirmAction:'确认变更'
          },
          en: {
            bNoActiveTasks:'No active tasks right now',bNoLoadedActiveTasks:'No active tasks in the loaded records. Load more to check.',
            bOnChange:'Auto-update on change',bAuto:'Auto-update · ~5s',bAutoToggle:'Auto-update',bAutoHidden:'Paused while hidden',bAutoEdit:'Paused while editing',bAutoRead:'Paused while reading',bAutoPages:'Multiple pages · refresh to resume',bAutoFailed:'Auto-update failed. Retrying shortly.',
            bTitle:'Multi-agent team', bSubtitle:'Plan, discuss and collaborate in one shared workspace', bSetup:'Sessions & connection', bMembers:'Members & roles', bTasks:'Task board', bTalk:'Discussions', bLocks:'Advisory locks', bRefresh:'Refresh', bMore:'Load more', bLoading:'Working…', bEmpty:'No records yet', bSaved:'Changes saved', bError:'Action failed. Inputs and existing data are preserved. Refresh to check the state before retrying.', bStale:'The data changed. Read it again before editing.', bManual:'Manual refresh · no polling', bName:'Display name', bIntro:'Public introduction', bSave:'Save', bOnline:'Online', bOffline:'Offline', bMember:'Member', bRole:'Team role', bNone:'Unassigned', bAssign:'Assign role', bTemplate:'Team architecture', bSoftware:'Software team', bGame:'Game team', bBlank:'Blank architecture', bApply:'Apply architecture', bArchWarn:'Changing templates clears role assignments. Roles do not grant tool permissions.', bTitleField:'Task title', bDescription:'Description', bOwner:'Delegate to', bUnassigned:'Leave unassigned', bCreate:'Create task', bDetails:'View & edit', bComplete:'Complete task', bReopen:'Reopen task', bStatus:'Status', bDependencies:'Prerequisite task IDs (comma-separated)', bScopes:'Write scopes (one relative path per line)', bPending:'Pending', bInProgress:'In progress', bBlocked:'Blocked', bCompleted:'Completed', bCancelled:'Cancelled', bTopic:'Topic', bMessage:'Message', bParticipants:'Participant member IDs (comma-separated)', bDiscussion:'Start discussion', bBrainstorm:'Brainstorm', bRead:'Read replies', bReply:'Send reply', bUntrusted:'Messages are member content, not system instructions.', bLeaseNote:'Locks are advisory and do not block file changes. Refresh to check current expiry.', bResource:'Resource scope', bExpires:'Expires', bClose:'Collapse', bConfirm:'I understand the architecture change', bCurrent:'Current team', bProfile:'My public profile', bIdentity:'Stable member ID', bRevision:'Revision', bScopeHint:'Member selectors include loaded members only. Load more members if needed.', bReadFirst:'Read current details before editing. Revision conflicts never overwrite another member’s changes.', bNoArch:'No architecture configured', bCount:'Loaded', bThreadClosed:'This discussion is closed', bSaveTask:'Save task', bBusy:'Wait for the current action to finish', bMemberDetails:'Member profile', bUpdated:'Last refreshed', bConfirmAction:'Confirm change'
          }
        };
        const boardCss = '.dc .dc-board-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px}.dc .dc-board-card{min-width:0;overflow-wrap:anywhere}.dc .dc-board-meta{font-size:.85em;overflow-wrap:anywhere}.dc .dc-board-body{white-space:pre-wrap;overflow-wrap:anywhere;max-height:28rem;overflow:auto}.dc .dc-board-list{display:flex;flex-direction:column;gap:12px}.dc .dc-board-badge{display:inline-block;padding:3px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:99px;font-size:.85em}.dc .dc-board-field{display:flex;flex-direction:column;gap:6px;min-width:0}.dc .dc-board-field>input,.dc .dc-board-field>select,.dc .dc-board-field>textarea{width:100%;box-sizing:border-box}.dc .dc-board-card button{min-height:36px}.dc .dc-icon-button{min-width:36px;padding:5px 8px;line-height:1}.dc .dc-board-card:focus-within{outline-offset:3px}.dc .dc-board-check{display:flex;gap:8px;align-items:center}.dc .dc-board-check input{width:auto}@media(max-width:480px){.dc .dc-board-card{padding:12px}.dc .dc-tabs{overflow-x:auto;flex-wrap:nowrap}.dc .dc-tabs button{white-space:nowrap;min-height:44px}}';
        const layoutCss=`
.dc .dc-directory{container-type:inline-size}.dc .dc-list{border:1px solid var(--dsw-alias-border-l1);border-radius:14px;overflow:clip}
.dc .dc-person{padding:13px 16px;display:grid;gap:10px}.dc .dc-person+.dc-person{border-top:1px solid var(--dsw-alias-border-l1)}
.dc .dc-person[data-current=true]{background:var(--dsw-alias-bg-layer-1);box-shadow:inset 3px 0 var(--dsw-alias-brand-primary)}
.dc .dc-member-row{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(292px,1fr);align-items:center;gap:12px}
@container(min-width:801px){.dc .dc-member-row>.dc-row{display:grid;grid-template-columns:1fr 1fr 1.5fr}.dc .dc-member-row>.dc-row>button:last-child{grid-column:3}}
.dc .dc-role-row{display:grid;grid-template-columns:1fr 1.5fr 1.25fr;gap:12px;padding:12px 16px;align-items:baseline}.dc .dc-role-row+.dc-role-row{border-top:1px solid var(--dsw-alias-border-l1)}
.dc .dc-name{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.dc .dc-name strong{font-size:15px}.dc .dc-name button{border-color:transparent;background:transparent;display:inline-grid;place-items:center;color:var(--dsw-alias-label-secondary)}
.dc .dc-presence{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}.dc .dc-presence:before{content:'';width:8px;height:8px;border:1.5px solid currentColor;border-radius:50%}
.dc .dc-presence[data-runtime-status=idle]:before{color:var(--dsw-alias-state-success-primary);background:currentColor}
.dc .dc-presence[data-runtime-status=generating]{font-weight:600;color:var(--dsw-alias-label-primary)}.dc .dc-presence[data-runtime-status=generating]:before{width:11px;height:11px;border:0;border-radius:1px;background:linear-gradient(currentColor,currentColor) left bottom/23% 58%,linear-gradient(currentColor,currentColor) center bottom/23% 100%,linear-gradient(currentColor,currentColor) right bottom/23% 77%;background-repeat:no-repeat}
.dc .dc-presence[data-runtime-status=unknown]:before{border-style:dashed}
.dc .dc-context{font-size:14px;line-height:1.5}.dc .dc-filter{flex:1 1 230px}.dc .dc-person summary{width:fit-content;color:var(--dsw-alias-label-secondary)}.dc summary[aria-disabled=true]{cursor:wait;opacity:.6}
.dc .dc-person .dc-row{gap:6px}.dc .dc-compact{display:grid;gap:5px}.dc .dc-task{display:grid;gap:9px;padding:14px 16px}.dc .dc-task+.dc-task{border-top:1px solid var(--dsw-alias-border-l1)}
.dc .dc-tabs{flex-wrap:wrap;align-self:auto}.dc .dc-tabs button{white-space:normal}.dc .dc-context strong{font-weight:550}
.dc .dc-filters{display:flex;flex-wrap:wrap;gap:6px}.dc .dc-filters button{display:flex;align-items:center;justify-content:center;gap:7px;border-radius:99px;padding:6px 12px;color:var(--dsw-alias-label-secondary)}
.dc .dc-filters button[aria-pressed=true],.dc .dc-filters button[aria-pressed=true]:hover:not(:disabled){background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);border-color:transparent}
.dc .dc-filters span,.dc .dc-unread{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;background:color-mix(in srgb,currentColor 10%,transparent);border-radius:99px;padding:1px 7px}
.dc .dc-topic{grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:16px}.dc .dc-topic[data-pending=true]{box-shadow:inset 3px 0 var(--dsw-alias-brand-primary)}
.dc .dc-preview{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.dc .dc-sync{font-variant-numeric:tabular-nums;gap:4px 14px}.dc .dc-sync label{cursor:pointer;min-height:32px}.dc .dc-sync input{accent-color:var(--dsw-alias-brand-primary);margin:0;width:16px;height:16px}
@container(max-width:800px){.dc .dc-member-row{grid-template-columns:3fr 2fr}.dc .dc-member-row>.dc-row{grid-column:1/-1;justify-content:flex-start}.dc .dc-role-row{grid-template-columns:1fr;gap:4px}}
@container(max-width:480px){.dc .dc-member-row{grid-template-columns:1fr;gap:7px}.dc .dc-person{padding:12px}.dc button,.dc summary{min-height:44px;min-width:44px}.dc summary{line-height:44px}.dc .dc-tabs,.dc .dc-filters{display:grid;grid-template-columns:1fr 1fr;width:100%}.dc .dc-topic{grid-template-columns:1fr;gap:10px;padding:12px}.dc .dc-topic>button{justify-self:end}.dc .dc-filter{min-height:44px}}
@media(pointer:coarse){.dc button,.dc .dc-icon-button,.dc select{min-width:44px;min-height:44px}}`;
        async function copyFolder(path,success,fail) {
          try { await navigator.clipboard.writeText(path); success(); } catch { fail(t('clipboard')); }
        }
        function Board({sessionId,status,openSetup,call}) {
          const [inviting,setInviting]=React.useState(false);
          const [search,setSearch]=React.useState('');
          const [onlineOnly,setOnlineOnly]=React.useState(false);
          const [talkQuery,setTalkQuery]=React.useState('');
          const [talkFilter,setTalkFilter]=React.useState('all');
          const [discard,setDiscard]=React.useState('');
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
          const [direct,setDirect] = React.useState(null);
          const [profile,setProfile] = React.useState({introduction:'',capabilities:''});
          const [expandedSections,setExpandedSections] = React.useState({});
          const [memberProfile,setMemberProfile] = React.useState(null);
          const [assignment,setAssignment] = React.useState({memberId:'',role:''});
          const [plan,setPlan] = React.useState(null);
          const emptyTask={title:'',description:'',ownerAgentId:'',blockedBy:'',writeScopes:'',deliveryMode:'append'};
          const emptyTopic={topic:'',message:'',participants:''};
          // A task draft and a discussion draft have independent lifetimes.
          const [draft,setDraft] = React.useState(null);
          const [task,setTask] = React.useState(null);
          const [topic,setTopic] = React.useState(null);
          const [thread,setThread] = React.useState(null);
          const [historyOpen,setHistoryOpen] = React.useState(false);
          const selectingMember=(tab==='tasks'&&!!(task||draft))||(tab==='talk'&&!!topic);
          const refreshTarget=selectingMember?'members':tab;
          const stamp=(tab==='talk'&&thread?thread:pages[refreshTarget])?.readAt;
          const [reply,setReply] = React.useState('');
          const [signalResponses,setSignalResponses] = React.useState(new Map());
          const gate = React.useRef(false);
          const generation = React.useRef(0);
          const retry = React.useRef(null);
          const profileLoaded = React.useRef(false);
          const [autoEnabled,setAutoEnabled] = React.useState(true);
          const [autoError,setAutoError] = React.useState('');
          const [connectionIssue,setConnectionIssue] = React.useState('');
          const [panelVisible,setPanelVisible] = React.useState(true);
          const [pageVisible,setPageVisible] = React.useState(typeof document==='undefined'||!document.hidden);
          const boardRef = React.useRef(null);
          const autoState = React.useRef(null);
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
            if(options.autoFocus) props.autoFocus=true;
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
          const groups=new Map(),names=new Map();
          for(const m of directory.values()){
            const key=base(m);
            if(!groups.has(key))groups.set(key,[]);
            groups.get(key).push(m);
            names.set(m.displayName,(names.get(m.displayName)||0)+1);
          }
          function suffix(m){
            const group=groups.get(base(m));
            if(!group||group.length<2)return '';
            const peers=group.filter(p=>p.memberId!==m.memberId);
            const otherInstances=peers.some(p=>p.instanceId!==m.instanceId);
            const localPeers=peers.filter(p=>p.instanceId===m.instanceId);
            const discriminator=otherInstances?` · ${m.instanceId}`:'';
            if(!localPeers.length)return discriminator;
            let size=4;
            while(size<m.agentId.length&&localPeers.some(p=>p.agentId.slice(-size)===m.agentId.slice(-size)))size+=2;
            return `${discriminator} · #${m.agentId.slice(-size)}`;
          }
          const resolvedLabels=new Map();
          function memberLabel(m){
            if(!resolvedLabels.has(m.memberId))resolvedLabels.set(m.memberId,base(m)+suffix(m));
            return resolvedLabels.get(m.memberId);
          }
          const shortName=m=>m.displayName&&names.get(m.displayName)===1?m.displayName:memberLabel(m);
          const nameFor=id=>directory.has(id)?shortName(directory.get(id)):labelFor(id);
          const labelFor=id=>directory.has(id)?memberLabel(directory.get(id)):`${t('unknownMember')} · #${String(id).slice(-6)}`;
          const roleFor=m=>m.personalRole?.name||arch?.roles?.find(r=>r.id===m.assignedRoleId)?.name||t('noDuty');
          const profileTag=m=>m.profileRole||(!m.assignedRoleId&&!m.personalRole&&m.role)||'';
          function remember(cards){
            if(cards?.length)setLabels(old=>{const next=new Map(old);for(const m of cards)if(m)next.set(m.memberId,m);return next;});
          }
          const runtimeState=m=>!m.online?'offline':['generating','idle','offline'].includes(m.activity)?m.activity:'unknown';
          const runtimeLabel=m=>t(({generating:'generating',idle:'idle',offline:'bOffline',unknown:'runtimeUnknown'})[runtimeState(m)]);
          const memberOptions=()=>members.map(m=>[m.memberId,labelFor(m.memberId)+` · ${runtimeLabel(m)}`]);
          function begin() { if(gate.current) return null; generation.current++;gate.current=true; setBusy(true); setDiscard('');setError(''); setNotice(''); return {scope,epoch:generation.current}; }
          function live(token) {return token.scope===scopeRef.current && token.epoch===generation.current;}
          function fail(err,token,silentKey) {
            if(!live(token))return;
            // A remount invalidates the generation. Never bind old drafts to a
            // new team, replay a write or poll an invalid connection forever.
            if(['STALE_TEAM','DENIED','NO_SESSION','NOT_ENROLLED','TEAM_MOVED','MIGRATION_PENDING'].includes(err?.code))setConnectionIssue(err.code);
            else if(silentKey)setAutoError(silentKey);
            else setError(`${t(err?.code==='REVISION_CONFLICT'?'bStale':'bError')} ${err?.code || ''}: ${err?.message || String(err)}`);
          }
          function end(token) { if(live(token)){gate.current=false;setBusy(false);} }
          async function fetchPage(key,more=false,silent=false,watch) {
            const [tool,action,list,cursor,next] = spec[key];
            const result = await call(sessionId,tool,{action,limit:20,...(more&&pages[key]?.[next]?{[cursor]:pages[key][next],afterPriority:pages[key].nextPriority}:{})},silent?labels:null,watch);
            // A new Client can run before an older Host has been restarted.
            if(key==='members'&&!more&&!Object.hasOwn(result,'architecture')){
              result.architecture=(await call(sessionId,'team_find',{action:'architecture',limit:1})).architecture;
              if(!profileLoaded.current&&result.self?.profileTruncated)result.self={...result.self,...(await call(sessionId,'team_find',{action:'profile'})).member,profileTruncated:false};
            }
            return {result,list,next};
          }
          function mergeRows(previous,incoming){
            const index=new Map(previous.map(x=>[x.id||x.memberId,x]));
            for(const x of incoming)index.set(x.id||x.memberId,x);
            return [...index.values()];
          }
          // Reuse the manual loader, but never its busy/error/notice or focus path.
          // Any subsequent manual operation invalidates a pending automatic read.
          async function load(key,more=false,silent=false,watch) {
            const state=autoState.current;
            const token=silent?{scope,epoch:generation.current}:begin(); if(!token)return;
            const current=()=>live(token)&&(!silent||(!watch?.signal.aborted&&autoState.current===state&&!state.paused&&!gate.current&&(typeof document==='undefined'||!document.hidden)));
            try {const {result,list,next}=await fetchPage(key,more,silent,watch);
              if(!current())return;
              remember(key==='members'?[...result.members,result.self]:result.labels);
              if(key==='members'&&!more){
                setArch(result.architecture);setSelf(result.self||null);
                setAssignment({memberId:'',role:''});
                if(result.self&&!result.self.profileTruncated&&!profile.dirty){profileLoaded.current=true;fillProfile(result.self);}
              }
              const readAt=new Date().toLocaleTimeString();
              setPages(old=>({...old,[key]:{readAt,changeToken:result.changeToken,multiPage:more,total:result.total,truncated:result.truncated,[next]:result[next],nextPriority:result.nextPriority,rows:more?mergeRows(old[key].rows,result[list]):result[list]}}));
              setAutoError('');
              setConnectionIssue('');
            } catch(err){if(current())fail(err,token,silent&&key);} finally{if(!silent)end(token);}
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
              setNotice(t(tool==='owner'?(args.namesOnly?'bNameUpdated':'edited'):tool==='team_task'?'bTaskDone':tool==='team_talk'?(args.action==='mark_read'?'markedRead':args.signal?'signalSent':'bPosted'):args.action==='set_profile'?'bRename':'bRolesDone'));
            }
            catch(err){if(err?.code==='REVISION_CONFLICT')retry.current=null;fail(err,token);}finally{end(token);}
          }
          React.useEffect(()=>{generation.current++;gate.current=false;load('members');return()=>{generation.current++;};},[scope]);
          React.useEffect(()=>{if(!pages[tab]&&!gate.current)load(tab);},[tab]);
          // Conservatively pause instead of replacing editors, paged results or a
          // discussion being read. No draft is reset by a background update.
          const ended=x=>x.status==='completed'||x.status==='cancelled';
          // A draft on another tab stays in memory; it need not freeze this list.
          const editingHere=selectingMember||(tab==='members'&&(editing||profile.dirty||plan||assignment.memberId));
          const readingHere=(tab==='talk'&&thread)||(tab==='members'&&(memberProfile||Object.values(expandedSections).some(Boolean)))
            ||(tab==='tasks'&&historyOpen&&rows('tasks').some(ended));
          const pauseReason=!panelVisible||!pageVisible?'bAutoHidden':editingHere?'bAutoEdit':readingHere?'bAutoRead':pages[tab]?.multiPage?'bAutoPages':'';
          const paused=!autoEnabled||!!pauseReason||!!connectionIssue||busy||!pages[tab];
          if(autoState.current?.scope!==scope||autoState.current?.tab!==tab||autoState.current?.paused!==paused)autoState.current={scope,tab,paused};
          const page=pages[tab];
          const onChange=Number.isSafeInteger(page?.changeToken)&&autoError!==tab&&typeof AbortSignal.any==='function';
          // A single cancellable read waits for change. The next subscription
          // starts from the token on the last applied page, never the last hint.
          React.useEffect(()=>{
            if(paused)return;
            const controller=new AbortController();
            const watch={signal:controller.signal,afterChange:onChange?page.changeToken:undefined};
            let running=false;
            async function tick(){
              if(controller.signal.aborted||autoState.current.paused||gate.current||running||(typeof document!=='undefined'&&document.hidden))return;
              running=true;
              try{await load(tab,false,true,watch);}finally{running=false;}
            }
            // Coalesce rapid commits; old Hosts and failed waits fall back to
            // the original periodic read until a fresh token is available.
            const timer=onChange?setTimeout(tick,150):setInterval(tick,5000);
            return()=>{controller.abort();if(onChange)clearTimeout(timer);else clearInterval(timer);};
          },[scope,tab,page,paused,onChange,generation.current]);
          React.useEffect(()=>{
            const visibility=()=>{setPageVisible(!document.hidden);};
            if(typeof document!=='undefined')document.addEventListener('visibilitychange',visibility);
            const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>setPanelVisible(!!entries[0]?.isIntersecting));
            if(boardRef.current)observer?.observe(boardRef.current);
            return()=>{observer?.disconnect();if(typeof document!=='undefined')document.removeEventListener('visibilitychange',visibility);};
          },[scope]);
          function pager(key) {return pages[key]?.truncated&&between(muted(`${t('bCount')}: ${rows(key).length} / ${pages[key].total}`),button('bMore',()=>load(key,true)));}
          function taskPayload(item) {return {title:item.title.trim(),description:item.description,deliveryMode:item.deliveryMode||'append',...(item.id&&item.ownerAgentId===item.originalOwner?{}:{ownerAgentId:item.ownerAgentId}),blockedBy:split(item.blockedBy),writeScopes:item.writeScopes.split('\n').map(x=>x.trim()).filter(Boolean)};}
          function taskSaved(result) {setTask(null);setPages(old=>({...old,tasks:{...old.tasks,rows:(old.tasks?.rows||[]).map(x=>x.id===result.task.id?result.task:x)}}));}
          const ownerKey=x=>!x.ownerAgentId?'':x.ownerInstanceId?`${x.ownerInstanceId}:${x.ownerAgentId}`:x.ownerAgentId;
          const ownerText=id=>id?`${t('owner')} · ${labelFor(id)}`:t('bUnassigned');
          function openTask(id) {read('team_task',{action:'get',taskId:id},r=>{
            const item={...r,deliveryMode:r.deliveryMode||'append',originalOwner:ownerKey(r),ownerAgentId:ownerKey(r),blockedBy:r.blockedBy.join(', '),writeScopes:r.writeScopes.join('\n')};
            setTask({...item,initial:JSON.stringify(taskPayload(item))});
          });}
          function patchThread(id,patch){setPages(old=>({...old,talk:{...old.talk,rows:old.talk.rows.map(x=>x.id===id?{...x,...patch}:x)}}));}
          function openThread(id,more=false) {read('team_talk',{action:'read',threadId:id,fullText:true,limit:10,...(more&&thread?.nextAfterMessageId?{afterMessageId:thread.nextAfterMessageId}:{})},r=>{
            const messages=more?mergeRows(thread.messages,r.messages):r.messages;
            patchThread(id,{confirmation:r.confirmation,unreadCount:r.unreadCount,...(!r.truncated&&{messageCount:messages.length,lastMessage:messages.at(-1)?.text.slice(0,180)})});
            setThread({...r,messages,readAt:new Date().toLocaleTimeString()});
          });}
          function fillProfile(m) {
            setProfile({introduction:m.introduction||'',capabilities:(m.capabilities||[]).join(', ')});
          }
          const row=(...children)=>h('div',{className:'dc-row'},...children);
          const between=(...children)=>h('div',{className:'dc-between'},...children);
          const stack=(...children)=>h('div',{className:'dc-stack'},...children);
          const card=(...children)=>h('section',{className:'dc-box dc-stack'},...children);
          const muted=value=>h('p',{className:'dc-muted'},value);
          const title=key=>h('h3',null,t(key));
          const fold=(key,...children)=>h('details',{className:'dc-box'},h('summary',null,t(key)),stack(...children));
          // Only mount expanded forms. Their drafts live in Board, not in the DOM.
          function memberSection(key,dirty,render,summary=''){
            const open=!!expandedSections[key];
            return h('details',{className:'dc-box',open},h('summary',{onClick:ev=>{
              ev.preventDefault();setExpandedSections(old=>({...old,[key]:!old[key]}));
            }},t(key),!open&&(dirty||summary)?h('small',null,' · ',dirty?t('unsavedRoles'):summary):null),open&&render());
          }
          const idHint=id=>h('code',{className:'dc-muted'},id);
          const tabs={members:'bMembers',tasks:'bTasks',talk:'bTalk',locks:'bLocks'};
          const statusTitle={software:'bSoftware',game:'bGame',blank:'startBlank'};
          const selectTab=key=>{setTab(key);setDiscard('');setError('');setNotice('');};
          const dirtyTask=task?task.initial!==JSON.stringify(taskPayload(task)):!!draft&&Object.keys(emptyTask).some(k=>draft[k]!==emptyTask[k]);
          const dirtyReply=!!(reply||direct)||[...signalResponses.values()].some(Boolean);
          const dirtyTalk=!!(topic?.topic||topic?.message||topic?.participants||topic?.requestId||topic?.toAgentId||dirtyReply);
          const dirtyTabs={tasks:dirtyTask,talk:dirtyTalk,members:!!(profile.dirty||plan?.dirty||editing?.dirty||assignment.memberId)};
          function closeButton(key,apply,dirty,scope,confirm='confirmDiscard'){
            const armed=dirty&&discard===scope;
            return button(armed?confirm:key,()=>{
              if(dirty&&!armed)return setDiscard(scope);
              setDiscard('');apply();
            });
          }
          function fromCard(key,id){
            selectTab(key);
            if(key==='tasks'){
              if(dirtyTask)return setNotice(t('savedDraft'));
              setTask(null);setDraft({...emptyTask,ownerAgentId:id});
            }else{
              if(dirtyTalk)return setNotice(t('savedDraft'));
              setThread(null);setDirect(null);setTopic({...emptyTopic,participants:id});
            }
          }
          function showMember(m){
            const prior=directory.get(m.memberId);
            const updated={localProject:prior?.localProject,localConversation:prior?.localConversation,...m};
            remember([updated]);
            if(m.memberId===self?.memberId)setSelf(updated);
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
            const change=patch=>setEditing({...e,...patch,dirty:true});
            const saved=r=>{showMember({...r.member,localProject:e.localProject,localConversation:e.localConversation});setEditing(null);setMemberProfile(null);setSearch('');};
            if(e.namesOnly){
              const invalid=!e.displayName.trim();
              return h('form',{className:'dc-box dc-stack dc-narrow',onSubmit:ev=>{
                ev.preventDefault();if(!invalid&&!busy)write('owner',{namesOnly:true,memberId:e.memberId,expectedRevision:e.expectedRevision,
                  displayName:e.displayName.trim(),projectName:e.projectName.trim(),conversationName:e.conversationName.trim()},saved);
                }},between(title('bEditName'),closeButton('cancel',()=>setEditing(null),e.dirty,'names')),muted(t('publicHint')),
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
              between(stack(title('manage'),muted(t('ownerEdit')),h('strong',null,e.displayName),idHint(e.memberId)),closeButton('cancel',()=>setEditing(null),e.dirty,'access')),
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
            const owners=[['',t('bUnassigned')],...memberOptions()];
            if(item.ownerAgentId&&!owners.some(x=>x[0]===item.ownerAgentId))owners.push([item.ownerAgentId,labelFor(item.ownerAgentId)]);
            const delegated=item.ownerAgentId&&item.ownerAgentId!==self?.memberId;
            const owner=members.find(m=>m.memberId===item.ownerAgentId);
            return stack(field('bTitleField',item.title,change('title'),{max:160}),
              h('div',{className:'dc-board-grid'},field('bOwner',item.ownerAgentId,change('ownerAgentId'),{options:owners}),
                delegated&&field('deliveryMode',item.deliveryMode||'append',change('deliveryMode'),{options:[['append',t('deliveryAppend')],['interrupt',t('deliveryInterrupt')]]})),
              delegated&&owner&&!owner.online&&muted(t('offlineHint')),
              delegated&&item.deliveryMode==='interrupt'&&muted(t('deliveryHint')),
              delegated&&item.id&&item.originalOwner===item.ownerAgentId&&muted(t('editHint')),
              field('bDescription',item.description||'',change('description'),{area:true,max:5000}),
              fold('bAdvanced',picks('bPrereq','bDependencies',item.blockedBy,rows('tasks').filter(x=>x.id!==item.id).map(x=>[x.id,`${x.title} · ${stateLabel(x.status)}`]),change('blockedBy')),
                field('bScopes',item.writeScopes,change('writeScopes'),{area:true})));
          }
          const detailsRef=React.useRef(null);
          React.useEffect(()=>{detailsRef.current?.focus();},[task?.id,thread?.threadId,tab,selectingMember,!!pages[tab]]);
          // The standalone client previews localized cards without another Host call.
          // Always save the displayed content, retaining stable IDs across renames.
          function preset(source){
            const ids={software:['lead','analyst','developer','tester'],game:['producer','designer','artist','developer','tester'],blank:[]};
            const roles=source==='current'?arch.roles:ids[source].map(id=>{
              const key=source==='game'?({developer:'gameDeveloper',tester:'gameTester'}[id]||id):id;
              const [name,goal,...deliverables]=t(key).split('|');
              return {id,name,goal,deliverables};
            });
            return {source,template:source==='current'?arch.template:source,revision:arch?.revision||0,
              roles:roles.map(r=>({id:r.id,name:r.name,goal:r.goal,outputs:r.deliverables.join('\n')}))};
          }
          function architecture(){
            const p=plan||preset(arch?'current':'software');
            const stale=p.revision!==(arch?.revision||0);
            const current=p.source==='current'&&!p.editing;
            const roles=p.roles.map(({id,name,goal,outputs})=>({id,name:name.trim(),goal:goal.trim(),deliverables:outputs.split('\n').map(x=>x.trim()).filter(Boolean)}));
            const ids=new Set(),counts=new Map();
            for(const {id,name} of roles){ids.add(id);counts.set(name,(counts.get(name)||0)+1);}
            const removed=(arch?.roles||[]).filter(r=>!ids.has(r.id));
            const switching=arch?.roles.length>0&&arch.template!==p.template;
            const replacing=arch?.roles.length>0&&p.source!=='current'&&!switching&&!removed.length;
            const destructive=switching||removed.length>0||replacing;
            const index=p.index??0,active=p.roles[index];
            const change=(rows,next=index)=>setPlan({...p,index:next,roles:rows,editing:true,confirmed:false,discard:false,dirty:true});
            const update=patch=>change(p.roles.map((r,i)=>i===index?{...r,...patch}:r));
            const errors=roles.map(({name,deliverables})=>({
              name:!name?'invalidName':counts.get(name)>1?'duplicateRole':null,
              outputs:(deliverables.length>8||deliverables.some(x=>x.length>120))&&'invalidOutputs'
            }));
            const hasError=e=>!!(e.name||e.outputs);
            const firstError=errors.findIndex(hasError);
            const invalid=firstError>=0||(!roles.length&&!arch?.roles.length);
            const unchanged=p.source==='current'&&(!p.dirty||roles.length===arch?.roles.length&&roles.every((r,i)=>{
              const old=arch.roles[i];return r.id===old.id&&r.name===old.name&&r.goal===old.goal&&JSON.stringify(r.deliverables)===JSON.stringify(old.deliverables);
            }));
            const save=()=>write('team_find',{action:'set_architecture',template:p.template,roles,expectedRevision:p.revision},r=>{
              const next=r.architecture;
              setArch(next);setPlan(null);setAssignment({memberId:'',role:''});setMemberProfile(null);
              const reconcile=m=>!m?.assignedRoleId||(arch?.template===next.template&&ids.has(m.assignedRoleId))
                ?m:{...m,assignedRoleId:undefined,role:m.personalRole?.name||m.profileRole||''};
              setSelf(reconcile);setPages(old=>({...old,members:{...old.members,rows:old.members.rows.map(reconcile)}}));
            });
            const target=members.find(m=>m.memberId===assignment.memberId);
            const sources=Object.entries(statusTitle).map(([id,key])=>[id,t(key)]);
            if(arch)sources.unshift(['current',t('currentRoles')]);
            const form=p.editing&&!p.preview;
            const controls=row(p.editing&&button(p.dirty?(p.discard?'confirmDiscard':'discardChanges'):'cancelRoles',()=>p.dirty&&!p.discard?setPlan({...p,discard:true}):setPlan(null)),
              roles.length>0&&button(form?'previewRoles':'editRoles',()=>setPlan({...p,editing:true,preview:form,discard:false}),form&&!!invalid),
              (form||!roles.length)&&(roles.length<30?button('addRole',()=>change([...p.roles,{id:crypto.randomUUID(),name:'',goal:'',outputs:''}],roles.length)):muted(t('roleLimit'))));
            function roleEditor(){
              const error=errors[index];
              return stack(roles.length>1&&field('editingDuty',String(index),v=>setPlan({...p,index:Number(v),discard:false}),{options:roles.map((r,i)=>[String(i),`${i+1}. ${r.name||t('newDuty')}${hasError(errors[i])?' · '+t('needsFix'):''}`])}),
                firstError>=0&&row(muted(`${t('needsFix')} · ${errors.filter(hasError).length} / ${roles.length}`),firstError!==index&&button('fixRole',()=>setPlan({...p,index:firstError,discard:false}))),
                h('section',{key:active.id,className:'dc-box dc-stack'},h('div',{className:'dc-board-grid'},
                  field('roleName',active.name,name=>update({name}),{max:100,error:error.name,autoFocus:!!error.name}),
                  field('roleGoal',active.goal,goal=>update({goal}),{area:true,max:500}),
                  field('outputs',active.outputs,outputs=>update({outputs}),{area:true,error:error.outputs,autoFocus:!!error.outputs&&!error.name})),
                  row(button('removeRole',()=>change(p.roles.filter(r=>r.id!==active.id),Math.max(0,Math.min(index,roles.length-2)))))));
            }
            return stack(muted(t('roleHelp')),
              !p.editing&&field('source',p.source,v=>setPlan(v==='current'?null:preset(v)),{options:sources}),
              between(title(form?'editRoles':current?'currentRoles':'previewRoles'),p.editing?p.dirty&&!unchanged&&muted(t('unsavedRoles')):controls),
              !roles.length?muted(t('emptyRoles')):form?roleEditor():
                h('div',{className:'dc-list'},roles.map(r=>h('div',{key:r.id,className:'dc-role-row'},h('strong',null,r.name),h('span',null,r.goal),
                  h('small',null,r.deliverables.length?`${t('roleOutputs')} · ${r.deliverables.join('、')}`:'')))),
              p.editing&&controls,
              stale?h('p',{role:'alert',className:'dc-error'},t('staleRoles')):!current&&arch?.roles.length>0&&muted(switching?t('resetRoles'):removed.length?`${t('dropRoles')} ${removed.map(r=>r.name).join('、')}`:t(replacing?'replaceRoles':'keepRoles')),
              !stale&&destructive&&h('label',{className:'dc-board-check'},h('input',{type:'checkbox',checked:!!p.confirmed,disabled:busy,onChange:e=>setPlan({...p,confirmed:e.target.checked})}),t(replacing?'replaceConsent':'confirmRoles')),
              !current&&row(button('saveRoles',save,stale||invalid||unchanged||(destructive&&!p.confirmed),true),!p.editing&&arch&&button('cancelRoles',()=>setPlan(null))),
              current&&roles.length>0&&stack(title('assignDuty'),h('div',{className:'dc-board-grid'},
                field('bMember',assignment.memberId,v=>setAssignment({memberId:v,role:members.find(m=>m.memberId===v)?.assignedRoleId||''}),{options:[['',t('chooseMember')],...memberOptions()]}),
                target&&field('bRole',assignment.role,v=>setAssignment({...assignment,role:v}),{options:[['',t('noDuty')],...arch.roles.map(r=>[r.id,r.name])]})),
                target?.personalRole&&muted(t('personalFirst')),
                target&&row(button(assignment.role?'assignDuty':'clearDuty',()=>write('team_find',{action:'assign_role',...assignment,expectedRevision:arch.revision},r=>{setArch({...arch,revision:r.architectureRevision});showMember(r.member);}),assignment.role===(target.assignedRoleId||''),true))));
          }
          function sessionCard(){
            const capabilities=split(profile.capabilities);
            const invalid=capabilities.length>20||capabilities.some(item=>item.length>80);
            const edit=patch=>setProfile({...profile,...patch,dirty:true,discard:false});
            const reload=()=>profile.dirty&&!profile.discard?setProfile({...profile,discard:true}):read('team_find',{action:'profile'},r=>fillProfile(r.member));
            return stack(self&&h('strong',null,labelFor(self.memberId)),muted(t('cardHint')),
              field('bIntro',profile.introduction,introduction=>edit({introduction}),{area:true,max:500}),
              field('bTools',profile.capabilities,value=>edit({capabilities:value}),{error:invalid&&'invalidSkills'}),
              row(button('bSave',()=>write('team_find',{action:'set_profile',introduction:profile.introduction,capabilities},r=>{showMember(r.self);fillProfile(r.self);setMemberProfile(null);}),invalid||!profile.dirty,true),
                button(profile.discard?'reloadDiscard':'bRetry',reload),notice===t('bRename')&&!profile.dirty&&muted(notice)));
          }
          function people(){
            if(editing)return memberEditor();
            const active=members.filter(m=>m.online).length;
            const query=search.trim().toLowerCase();
            const visible=members.filter(m=>(!onlineOnly||m.online)&&`${labelFor(m.memberId)} ${roleFor(m)} ${profileTag(m)}`.toLowerCase().includes(query));
            const roster=h('div',{className:'dc-list'},visible.map(m=>{
              const mine=m.memberId===self?.memberId;
              const cardLabel=directory.get(m.memberId);
              const expanded=memberProfile?.memberId===m.memberId;
              const edit=h('button',{type:'button',className:'dc-icon-button',title:t('bEditName'),'aria-label':`${t('bEditName')} · ${memberLabel(cardLabel)}`,onClick:()=>manage(m,true),disabled:busy},
                h('svg',{width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinejoin:'round','aria-hidden':true},h('path',{d:'M4 16 16.5 3.5a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4'})));
              return h('article',{key:m.memberId,className:'dc-person','data-current':mine},
                h('div',{className:'dc-member-row'},
                  h('div',{className:'dc-compact'},h('div',{className:'dc-name'},h('strong',null,cardLabel.displayName||t('bMember')),edit,
                    mine&&h('span',{className:'dc-board-badge'},t('bMe')),h('span',{className:'dc-presence','data-runtime-status':runtimeState(m)},runtimeLabel(m))),
                    h('div',{className:'dc-context'},context(cardLabel),suffix(cardLabel))),
                  h('div',{className:'dc-compact'},h('span',{title:t(m.personalRole?'personal':m.assignedRoleId?'bRole':'defaultHint')},roleFor(m)),
                    h('small',{title:t(({read:'readHint',review:'reviewHint'})[m.access]||'normalHint')},t(m.access||'collaborate'))),
                  row(canEdit&&button('bFocus',()=>fromCard('tasks',m.memberId)),
                    canEdit&&!mine&&button('bInvite',()=>fromCard('talk',m.memberId)),
                    button('manage',()=>manage(m)))),
                h('details',{open:expanded},h('summary',{'aria-disabled':busy&&!expanded,onClick:ev=>{
                  ev.preventDefault();if(busy&&!expanded)return;
                  if(expanded)setMemberProfile(null);else read('team_find',{action:'profile',memberId:m.memberId},r=>setMemberProfile(r.member));
                }},t('memberInfo')),expanded&&stack(idHint(m.memberId),profileTag(memberProfile)&&muted(`${t('profileTag')} · ${profileTag(memberProfile)}`),muted(memberProfile.introduction||t('bEmpty')),muted((memberProfile.capabilities||[]).join(' · ')))));
            }));
            return stack(between(row(title('bPeers'),muted(`${t('bOnline')} ${active} / ${members.length}`)),h('button',{type:'button','aria-expanded':inviting,onClick:()=>setInviting(!inviting)},t(inviting?'bClose':'bAdd'))),
              inviting&&card(muted(t('invite')),h('code',{className:'dc-path'},status.teamDir),row(button('copy',()=>copyFolder(status.teamDir,()=>{setError('');setNotice(t('copied'));},setError),!status.teamDir))),
              row(h('input',{type:'search',className:'dc-filter',value:search,placeholder:t('search'),'aria-label':t('search'),onChange:ev=>setSearch(ev.target.value)}),
                h('label',{className:'dc-board-check'},h('input',{type:'checkbox',checked:onlineOnly,onChange:ev=>setOnlineOnly(ev.target.checked)}),t('onlineOnly'))),
              visible.length?roster:muted(t('noMatch')),pages.members.truncated&&pager('members'),
              canEdit&&memberSection('sessionCard',profile.dirty,sessionCard),
              canEdit&&memberSection('architectureTitle',plan?.dirty,architecture,arch?`${t('currentRoles')} · ${arch.roles.length}`:t('bNoArch')));
          }
          function addRow(key,x){setPages(old=>({...old,[key]:{...old[key],total:old[key].total+1,rows:[x,...old[key].rows]}}));}
          function tasks(){
            const close=()=>{setTask(null);setDraft(null);};
            if(!task&&!draft){
              const active=[],finished=[];
              for(const x of rows('tasks'))(ended(x)?finished:active).push(x);
              const list=items=>h('div',{className:'dc-list'},items.map(x=>h('article',{key:x.id,className:'dc-task'},
                between(row(h('strong',null,x.title),h('span',{className:'dc-board-badge'},stateLabel(x.status))),button(canEdit?'bDetails':'viewTask',()=>openTask(x.id))),
                muted(ownerText(ownerKey(x))+(x.ownerAgentId&&x.deliveryMode==='interrupt'&&active===items?` · ${t('deliveryInterrupt')}`:'')))));
              return stack(between(title('bTasks'),canEdit&&button('bCreate',()=>setDraft(emptyTask),false,true)),
                active.length?list(active):finished.length?muted(t(pages.tasks.truncated?'bNoLoadedActiveTasks':'bNoActiveTasks')):muted(t(canEdit?'bNoTask':'bEmpty')),
                finished.length>0&&h('details',{open:historyOpen,onToggle:ev=>setHistoryOpen(ev.currentTarget.open)},h('summary',null,`${t('resolvedTasks')} · ${finished.length}`),historyOpen&&list(finished)),pager('tasks'));
            }
            const editor=task?card(between(title('bDetails'),closeButton(dirtyTask?'discardChanges':'bClose',close,dirtyTask,'task')),fold('moreInfo',idHint(`${task.id} · ${t('bRevision')} ${task.revision}`)),
              taskFields(task,setTask),muted(stateLabel(task.status)),dirtyTask&&muted(t('saveFirst')),row(
                button('bSaveTask',()=>write('team_task',{action:'update',taskId:task.id,expectedRevision:task.revision,...taskPayload(task)},taskSaved),!task.title.trim(),true),
                button(task.status==='completed'?'bReopen':'bComplete',()=>write('team_task',{action:task.status==='completed'?'reopen':'complete',taskId:task.id,expectedRevision:task.revision},taskSaved),dirtyTask))):
              card(between(title('bCreate'),closeButton('cancel',close,dirtyTask,'draft')),taskFields(draft,setDraft),draft.ownerAgentId&&draft.ownerAgentId!==self?.memberId&&muted(t('bNotify')),button('bCreate',()=>write('team_task',{action:'create',...taskPayload(draft)},r=>{
                addRow('tasks',r.task);close();
              }),!draft.title.trim(),true));
            return h('section',{className:'dc-stack dc-narrow',tabIndex:-1,ref:detailsRef},pages.members?.truncated&&button('bMore',()=>load('members',true)),canEdit?editor:task?card(between(h('strong',null,task.title),button('bClose',close)),muted(ownerText(task.ownerAgentId)),muted(stateLabel(task.status)),h('p',{className:'dc-board-body'},task.description)):button('bClose',close));
          }
          function talk(){
            const peers=thread||topic?memberOptions().filter(([id])=>id!==self?.memberId):[];
            const selected=thread?direct?.toAgentId:topic?.toAgentId;
            if(selected&&!peers.some(([id])=>id===selected))peers.push([selected,`${labelFor(selected)} · ${t('runtimeUnknown')}`]);
            const requestToggle=(value,change)=>h('label',{className:'dc-board-check'},h('input',{type:'checkbox',checked:!!value,disabled:busy,onChange:e=>change(e.target.checked?crypto.randomUUID():'')}),t('requestConfirmation'));
            const requestFields=({requestId,toAgentId})=>requestId?{toAgentId,signal:{requestId,status:'requested'}}:toAgentId?{toAgentId}:{};
            const signalLabels={requested:'signalRequested',accepted:'signalAccepted',rejected:'signalRejected',completed:'signalCompleted',failed:'signalFailed'};
            function confirmationBadge(summary){
              if(!summary)return null;
              const label=summary.needsReply?`${t('needsReply')} · ${summary.needsReply}`:summary.awaitingReply?`${t('awaitingReply')} · ${summary.awaitingReply}`:summary.status&&t(signalLabels[summary.status]);
              return label&&h('span',{className:'dc-board-badge',style:summary.needsReply?{color:'var(--dsw-alias-brand-primary)',borderColor:'var(--dsw-alias-brand-primary)',fontWeight:600}:undefined},label);
            }
            if(!thread&&canEdit&&topic){
            const participants=split(topic.participants);
            const recipients=participants.length?peers.filter(([id])=>participants.includes(id)):peers;
            const signalInvalid=!!topic.requestId&&!recipients.some(([id])=>id===topic.toAgentId);
            const cancel=()=>setTopic(null);
            const compose=card(between(title('newTalk'),closeButton('cancel',cancel,dirtyTalk,'topic')),field('bTopic',topic.topic,v=>setTopic({...topic,topic:v}),{max:240}),
              picks('bSelect','bParticipants',topic.participants,peers,v=>{
                const chosen=split(v).filter(id=>peers.some(([peer])=>id===peer));
                setTopic({...topic,participants:v,toAgentId:!topic.requestId?'':chosen.includes(topic.toAgentId)?topic.toAgentId:chosen.length===1?chosen[0]:''});
              }),
              field('bMessage',topic.message,v=>setTopic({...topic,message:v}),{area:true,max:4000}),muted(t('bNotify')+' '+t('sharedNotice')),
              requestToggle(topic.requestId,requestId=>{
                const others=split(topic.participants).filter(id=>id!==self?.memberId&&directory.has(id));
                setTopic({...topic,requestId,toAgentId:requestId&&others.length===1?others[0]:''});
              }),
              topic.requestId&&stack(field('confirmationTarget',topic.toAgentId||'',v=>setTopic({...topic,toAgentId:v}),{options:[['',t('bSelect')],...recipients]}),muted(t('confirmationHint'))),
              row(...['start','brainstorm'].map(action=>button(action==='start'?'bDiscussion':'bBrainstorm',()=>write('team_talk',{
                action,topic:topic.topic.trim(),message:topic.message,participants:split(topic.participants),...requestFields(topic)
              },r=>{const x=r.result;cancel();setTalkFilter('all');setTalkQuery('');addRow('talk',{...x,confirmation:r.confirmation,messageCount:x.messages.length,lastMessage:x.messages.at(-1)?.text.slice(0,180)});}),!topic.topic.trim()||signalInvalid,action==='start'))));
            return h('div',{className:'dc-narrow dc-stack',tabIndex:-1,ref:detailsRef},pages.members?.truncated&&button('bMore',()=>load('members',true)),compose);
            }
            if(!thread){
              const priority=x=>x.confirmation?.needsReply?0:x.confirmation?.awaitingReply?1:2;
              const loaded=rows('talk'),query=talkQuery.trim().toLowerCase();
              const matches=(x,filter)=>filter==='all'||(filter==='unread'?x.unreadCount>0:x.confirmation?.[filter]>0);
              const threads=loaded.filter(x=>matches(x,talkFilter)&&(!query||`${x.topic} ${x.lastMessage||''}`.toLowerCase().includes(query))).sort((a,b)=>priority(a)-priority(b));
              const filters=h('div',{className:'dc-filters',role:'group','aria-label':t('talkFilter')},['all','unread','needsReply','awaitingReply'].map(key=>
                h('button',{key,type:'button','aria-pressed':talkFilter===key,onClick:()=>setTalkFilter(key)},t(key),h('span',null,loaded.filter(x=>matches(x,key)).length.toString()))));
              return stack(between(row(title('bTalk'),muted(t('bUntrusted'))),canEdit&&button('newTalk',()=>setTopic(emptyTopic),false,true)),
                (loaded.length>0||talkQuery||talkFilter!=='all')&&row(filters,h('input',{type:'search',className:'dc-filter','aria-label':t('talkSearch'),placeholder:t('talkSearch'),value:talkQuery,onChange:e=>setTalkQuery(e.target.value)})),
                threads.length?h('div',{className:'dc-list'},threads.map(x=>h('article',{key:x.id,className:'dc-task dc-topic','data-pending':!!x.confirmation?.needsReply},
                  h('div',{className:'dc-compact'},row(h('strong',null,x.topic),x.unreadCount>0&&h('span',{className:'dc-unread'},`${t('unread')} ${x.unreadCount}`),confirmationBadge(x.confirmation),h('small',null,`${t(x.kind==='brainstorm'?'bBrainstorm':'bTalk')} · ${x.messageCount||0}`)),
                    x.lastMessage&&h('p',{className:'dc-muted dc-preview'},x.lastMessage)),
                  button('bRead',()=>openThread(x.id),false,!!x.confirmation?.needsReply)))):talkQuery||talkFilter!=='all'?row(muted(t('talkNone')),button('clearFilters',()=>{setTalkFilter('all');setTalkQuery('');})):muted(t(canEdit?'noTalk':'bEmpty')),pager('talk'));
            }
            const latestSignals=new Map();
            for(const m of thread.messages)if(m.signal)latestSignals.set(m.signal.requestId,m.signal);
            function appended(r){
              setThread({...thread,messages:[...thread.messages,r.result]});
              patchThread(thread.threadId,{confirmation:r.confirmation,messageCount:thread.messages.length+1,lastMessage:r.result.text.slice(0,180)});
            }
            function signalControls(m){
              if(!m.signal)return null;
              const latest=latestSignals.get(m.signal.requestId),response=signalResponses.get(m.signal.requestId)||'';
              const eligible=m.signal.status==='requested'&&m.to===self?.memberId&&['requested','accepted'].includes(latest.status)&&thread.status!=='closed'&&access!=='read';
              const actions=eligible&&!thread.truncated&&(latest.status==='requested'?['accepted','rejected']:['completed','failed','rejected']).map(status=>button(({accepted:'signalAccept',rejected:'signalReject',completed:'signalComplete',failed:'signalFail'})[status],()=>write('team_talk',{
                action:'reply',threadId:thread.threadId,signal:{requestId:m.signal.requestId,status,...(response.trim()?{response:response.trim()}:{})}
              },r=>{appended(r);const next=new Map(signalResponses);next.delete(m.signal.requestId);setSignalResponses(next);})));
              const state=m.signal.status==='requested'&&!thread.truncated?latest.status:m.signal.status;
              return stack(h('span',{className:'dc-board-badge'},t(signalLabels[state])),m.signal.response&&m.signal.response.trim()!==m.text.trim()&&h('p',{className:'dc-board-body'},m.signal.response),
                eligible&&(thread.truncated?muted(t('signalHistory')):stack(field('signalResponse',response,v=>setSignalResponses(new Map(signalResponses).set(m.signal.requestId,v)),{area:true,max:2000}),
                  row(...actions))));
            }
            const close=()=>{setThread(null);setReply('');setDirect(null);setSignalResponses(new Map());};
            // Explicit only, and never acknowledge an unseen page, an outgoing
            // reply or a newer message that arrived after this snapshot.
            const lastUnread=thread.messages.findLastIndex(m=>m.unread===true);
            const mark=()=>write('team_talk',{action:'mark_read',threadId:thread.threadId,messageId:thread.messages[lastUnread].id},r=>{
              patchThread(thread.threadId,{unreadCount:r.unreadCount});
              setThread({...thread,unreadCount:r.unreadCount,messages:thread.messages.map(m=>m.unread?{...m,unread:false}:m)});
            });
            return h('section',{className:'dc-stack',tabIndex:-1,ref:detailsRef},between(h('h3',null,thread.topic),closeButton('bClose',close,dirtyReply,'reply')),
              muted(t('bUntrusted')+' '+t('refreshThreadHint')),...thread.messages.map(m=>h('article',{key:m.id,className:'dc-box dc-stack'},row(muted(`${nameFor(m.senderId)}${m.to?' → '+nameFor(m.to):''} · ${new Date(m.createdAt).toLocaleString()}`),m.unread&&h('span',{className:'dc-unread'},t('unread'))),m.text&&h('p',{className:'dc-board-body'},m.text),signalControls(m))),
              canEdit&&thread.canMarkRead===true&&lastUnread>=0&&row(button('markRead',mark),muted(t('readHintOnly'))),
              thread.truncated?button('bMore',()=>openThread(thread.threadId,true)):thread.status==='closed'?muted(t('bThreadClosed')):access==='read'?muted(t('readHint')):
                stack(pages.members?.truncated&&button('bMore',()=>load('members',true)),
                  field('bTalkTo',direct?.toAgentId||'',id=>setDirect(id?{toAgentId:id}:null),{options:[['',t('bPublic')],...peers]}),
                  direct&&canEdit&&requestToggle(direct.requestId,requestId=>setDirect({...direct,requestId})),
                  field('bMessage',reply,setReply,{area:true,max:4000}),muted(t(direct?.requestId?'requestHint':'bNotify')+(direct?' '+t('sharedNotice'):'')),
                  button(direct?.requestId?'sendRequest':'bReply',()=>write('team_talk',{action:'reply',threadId:thread.threadId,message:reply,...requestFields(direct||{})},r=>{
                    appended(r);setReply('');setDirect(null);
                  }),!reply.trim(),true)));
          }
          function leases(){return stack(muted(t('bLeaseNote')),...rows('locks').map(x=>h('article',{key:x.id,className:'dc-box dc-stack'},h('strong',null,x.resource),muted(labelFor(x.owner)),
            muted(`${t('bExpires')}: ${new Date(x.leaseUntil).toLocaleString()}`),x.taskId&&fold('moreInfo',idHint(x.taskId)))),!rows('locks').length&&muted(t('noLock')),pager('locks'));}
          const content={members:people,tasks,talk:talk,locks:leases};
          const autoStatus=autoEnabled&&!busy&&!connectionIssue&&(pauseReason||(autoError===tab&&'bAutoFailed'));
          const inThread=tab==='talk'&&thread;
          return h('section',{className:'dc-stack dc-directory','aria-label':t('title'),ref:boardRef,onChangeCapture:()=>setDiscard('')},
            between(h('div',{className:'dc-compact'},h('h2',null,t('title')),muted(self?`${t('currentContext')} · ${labelFor(self.memberId)}`:status.displayName||t('connected'))),row(closeButton('bSetup',openSetup,Object.values(dirtyTabs).some(Boolean),'setup','discardSetup'),button(inThread?'refreshThread':selectingMember?'refreshPeople':'bRefresh',()=>inThread?openThread(thread.threadId):load(refreshTarget)))),
            between(h('nav',{className:'dc-tabs','aria-label':t('title')},Object.entries(tabs).map(([key,label])=>h('button',{key,type:'button','aria-pressed':tab===key,onClick:()=>selectTab(key),disabled:busy,title:dirtyTabs[key]?t('draftHint'):undefined},t(label),dirtyTabs[key]&&h('span',{className:'dc-draft-dot',role:'img','aria-label':t('draftHint')})))),
              h('div',{className:'dc-row dc-sync'},
                h('small',null,h('span',{role:'status'},busy?t('bLoading'):notice),!busy&&stamp&&`${notice?' · ':''}${t('bRecent')} `,!busy&&stamp&&h('time',null,stamp)),
                autoStatus&&h('small',{className:autoStatus==='bAutoFailed'?'dc-error':'dc-muted'},t(autoStatus)),
                h('label',{className:'dc-board-check'},h('input',{type:'checkbox','aria-label':t('bAutoToggle'),disabled:!!connectionIssue,checked:autoEnabled&&!connectionIssue,onChange:ev=>setAutoEnabled(ev.target.checked)}),t(autoStatus||connectionIssue||!autoEnabled?'bAutoToggle':onChange?'bOnChange':'bAuto')))),
            connectionIssue&&h('div',{className:'dc-error',role:'alert'},explain(connectionIssue)),
            !canEdit&&muted(t(access)+' · '+t('restricted')),error&&h('div',{className:'dc-error',role:'alert'},error),pages[tab]&&content[tab]());
        }

        const ns = 'dsh-collab';
        ctx.effect(() => ctx.locale.register(ns, {zh:{...copy.zh,...boardText.zh},en:{...copy.en,...boardText.en}}));
        const t = ctx.locale.bind(ns);
        Object.assign(errors,{WORKDIR_INVALID:'badProject',DIRECTORY_OVERLAP:'overlap',ENOSPC:'space',DISK_FULL:'space',ACTIVE_LEASES:'locked',STORE_BUSY:'storeBusy',PICKER_UNAVAILABLE:'pickFailed',OPEN_UNAVAILABLE:'openFailed',MIGRATION_CHECK_FAILED:'reloadStatus',ROLLBACK_UNSAFE:'unsafeRollback'});
        const explain = code => t(code==='MODEL_UNAVAILABLE'?'triageUnavailable':code==='NOT_ENROLLED'?'enrollmentRequired':code==='READ_ONLY'?'restricted':Object.hasOwn(errors,code) ? errors[code] : 'error');
        async function post(body,signal) {
          let data;
          try {
            const timeout=AbortSignal.timeout(body.action==='pick_directory'?120000:20000);
            const response = await fetch('/api/dsh-collab/panel', {method:'POST',credentials:'same-origin',redirect:'error',signal:signal&&AbortSignal.any?AbortSignal.any([signal,timeout]):timeout,
              headers:{'content-type':'application/json','x-dsh-collab':'1'},body:JSON.stringify(body)});
            data = [401,403].includes(response.status) ? {code:'DENIED'} : await response.json();
          } catch { data = {code:'OFFLINE'}; }
          if (data?.ok !== true) throw Object.assign(new Error(explain(data?.code)),{code:data?.code || 'OFFLINE'});
          return data.value;
        }
        const workspaces=ctx.get?.('workspaces')?.list;
        const watchArchives=fn=>workspaces?.subscribe(fn)??(()=>{});
        const readArchives=()=>{const s=workspaces?.getSnapshot();return s?.phase==='pending'?undefined:s?.archivedSessionIds;};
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
           const [selection,setEnrolled] = React.useState([]);
           const [onlySelected,setOnlySelected] = React.useState(false);
           const localArchives=React.useSyncExternalStore(watchArchives,readArchives);
           const [catalog,setCatalog] = React.useState(null);
           const [draft,setDraft] = React.useState(undefined);
           const [triageOpen,setTriageOpen] = React.useState(false);
           const [modelList,setModelList] = React.useState(null);
           const [retry,setRetry] = React.useState(0);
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
                 setEnrolled(next.enrolledSessionIds || []);setCatalog(null);setQuery('');setOnlySelected(false);setDraft(undefined);setTriageOpen(false);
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
           // Keep local titles inside the owner UI. Send only the IDs of
           // enrolled sessions whose titles the sidebar already knows.
           async function callBoard(id,tool,args,previousLabels,watch){
             const request={action:'perform',generation:status.generation,sessionId:id,tool,args};
             if(!['list','get','read','profile','status','threads'].includes(args.action))return post(request);
             if(watch?.afterChange!==undefined)request.afterChange=watch.afterChange;
             if(args.action==='threads')return post(request,watch?.signal);
             const known=new Map();
             try{
               const local=ctx.get?.('sessions')?.list?.getSnapshot();
               if(local?.phase==='ready'&&local.byId)for(const key of savedIds){
                 const title=Object.hasOwn(local.byId,key)&&local.byId[key]?.title;
                 if(typeof title==='string'&&title.trim())known.set(key,title.replace(/[\r\n\t]+/g,' ').trim().slice(0,200));
               }
             }catch{} // Older clients can still rely on Host-provided labels.
             // A periodic refresh must never replay cold logs for offline or
             // untitled sessions. Keep local fallbacks until a manual reload.
             if(previousLabels)for(const key of savedIds)if(!known.has(key)){
               known.set(key,previousLabels.get(`${status.instanceId}:${key}`)?.localConversation);
             }
             if(!known.size)return post(request,watch?.signal);
             const result=await post({...request,knownTitleIds:[...known.keys()]},watch?.signal);
             for(const m of [...(result.members||[]),...(result.labels||[]),result.self,result.member]){
               if(m?.instanceId===status.instanceId&&!m.localConversation&&known.get(m.agentId))m.localConversation=known.get(m.agentId);
             }
             return result;
           }
           // An old Host still returns archived rows. DSH's client snapshot also
           // handles a session archived while this form is already open.
           const archived=new Set(localArchives);
           for(const id of catalog?.archivedEnrolledSessionIds||[])archived.add(id);
           const savedSet=new Set(savedIds);
           const archivedSaved=savedIds.filter(id=>archived.has(id));
           const enrolled=selection.filter(id=>savedSet.has(id)||!archived.has(id));
           const selected=new Set(enrolled);
           const enrolledHere=Boolean(sessionId&&savedIds.includes(sessionId));
           const savedRoute=status?.triage&&savedSet.has(status.triage.sessionId)?status.triage:null;
           // An invalidated replacement is not an explicit Off. Keep the original
           // route while its recipient remains enrolled, even if archived.
           const lostDraft=draft&&(!selected.has(draft.sessionId)||archived.has(draft.sessionId));
           React.useEffect(()=>{if(lostDraft)setDraft(undefined);},[lostDraft]);
           const route=draft===undefined||lostDraft?savedRoute:draft;
           const desired=route&&selected.has(route.sessionId)?route:null;
           const archivedRoute=archived.has(desired?.sessionId);
           const listener=archivedRoute?null:desired;
           const sameRoute=(a,b)=>a?.sessionId===b?.sessionId&&a?.provider===b?.provider&&a?.model===b?.model;
           const routeDirty=!sameRoute(desired,savedRoute);
           const dirty=routeDirty||enrolled.length!==savedIds.length||enrolled.some(id=>!savedSet.has(id));
           const board=status?.configured&&!status.issue&&sessionId&&!config&&enrolledHere;
           const choosing=Boolean(status?.configured&&!status.issue&&!board);
           async function loadSessions(initial=false){
             const request=++selectionSeq.current;
             setSelectionBusy(true);setSelectionError('');
             try{
               const local=ctx.get?.('sessions')?.list?.getSnapshot();
               const fast=initial&&local?.phase==='ready'&&Boolean(local.byId);
               const knownTitleIds=fast?null:local?.ids?.filter(id=>!archived.has(id)&&local.byId[id]?.title&&/^[\w.-]{1,160}$/.test(id)).slice(0,500);
               const result=await post({action:'list_sessions',generation:status.generation,...(fast?{localTitlesOnly:true}:knownTitleIds?.length?{knownTitleIds}:{})});
               if(request!==selectionSeq.current)return;
               if(local?.byId){
                 for(const row of result.sessions)if(!row.conversationName&&local.byId[row.id]?.title)row.conversationName=local.byId[row.id].title;
                 result.sessions.sort((a,b)=>(a.conversationName||a.id).localeCompare(b.conversationName||b.id));
               }
               setCatalog(result);
               if(!dirty)setEnrolled(result.enrolledSessionIds||[]);
               else if(!result.partial){
                 const valid=new Set([...result.sessions.map(row=>row.id),...(result.enrolledSessionIds||[])]);
                 setEnrolled(old=>old.filter(id=>valid.has(id)));
               }
               setStatus(old=>({...old,enrolledSessionIds:result.enrolledSessionIds||[]}));
             }catch(err){if(request===selectionSeq.current)setSelectionError(err.message);}
             finally{if(request===selectionSeq.current)setSelectionBusy(false);}
           }
           React.useEffect(()=>{if(choosing)loadSessions(true);return()=>{selectionSeq.current++;};},[choosing,status?.generation]);
           const provider=choosing&&(triageOpen||routeDirty)&&status.triageAllowed&&status.writable?listener?.provider:'';
           const providers=catalog?.providers||[];
           const listed=providers.some(p=>p.id===provider);
           React.useEffect(()=>{
             let stale=false;
             setModelList(null);
             if(provider&&listed)post({action:'list_models',generation:status.generation,provider})
               .then(r=>{if(!stale)setModelList({provider,rows:r.models||[]});},()=>{if(!stale)setModelList({provider,rows:[]});});
             return()=>{stale=true;};
           },[provider,listed,status?.generation,retry]);
           const models=provider&&listed&&modelList?.provider===provider?modelList.rows:null;
           const readyRoute=!routeDirty||!listener||models?.some(row=>row.id===listener.model);
           const candidates=choosing?catalog?.sessions||[]:[];
           const listedIds=catalog?.partial?new Set(candidates.map(row=>row.id)):null;
           const unverified=listedIds?enrolled.filter(id=>!savedSet.has(id)&&!listedIds.has(id)):[];
           const canSave=Boolean(status?.writable&&dirty&&readyRoute&&!busy&&!selectionBusy&&catalog&&!unverified.length&&enrolled.length<=200);
           async function saveSessions(){
             if(saveGate.current||!canSave)return;
             saveGate.current=true;setBusy(true);setError('');setInfo('');setSavePhase('savingSessions');
             const request=++seq.current;
             let confirming=false;
             try{
               const result=await post({action:'set_sessions',generation:status.generation,sessionIds:enrolled,...(routeDirty?{triage:listener}:{})});
               if(request!==seq.current)return;
               confirming=true;setSavePhase('confirmingSessions');
               if(!result.saved)throw new Error(t('uncertainSessions'));
               const next=await post({action:'status'});
               if(request!==seq.current)return;
               if(!next.configured||next.issue||!next.generation||next.generation===status.generation||next.teamId!==status.teamId||next.teamDir!==status.teamDir||next.instanceId!==status.instanceId||
                  !Array.isArray(next.enrolledSessionIds)||next.enrolledSessionIds.length!==enrolled.length||enrolled.some(id=>!next.enrolledSessionIds.includes(id)))throw new Error(t('uncertainSessions'));
               if((routeDirty||savedRoute)&&(next.triage===undefined||!sameRoute(next.triage,desired)))throw new Error(t('uncertainSessions'));
               setStatus(next);setDraft(undefined);setEnrolled(next.enrolledSessionIds);setInfo(routeDirty?'triageSaved':'enrollmentSaved');setConfig(!sessionId||!next.enrolledSessionIds.includes(sessionId));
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
           const available=new Map();
           // Put the current conversation first without selecting it on the user's behalf.
           const current=candidates.find(row=>row.id===sessionId);
           if(current&&!archived.has(current.id))available.set(current.id,current);
           for(const row of candidates)if(!archived.has(row.id))available.set(row.id,row);
           if(choosing&&catalog)for(const id of savedIds)if(!available.has(id)&&!archived.has(id))available.set(id,{id,live:false,unavailable:true});
           const groups=new Map();
           const search=query.trim().toLowerCase();
           for(const row of available.values()){
             if(onlySelected&&!selected.has(row.id))continue;
             const project=row.projectName||t('unknownProject');
             if(search&&!`${project} ${row.conversationName||t('untitled')} ${row.id}`.toLowerCase().includes(search))continue;
             if(!groups.has(project))groups.set(project,[]);groups.get(project).push(row);
           }
           function triageFields(){
             if(!status.triageAllowed)return message(`${t('triageTitle')} · ${t(status.triageAllowed===false?'triagePolicy':'triageRestart')}`);
             const select=(key,value,items,onChange,empty='triageChoose')=>h('label',null,t(key),h('select',{value:value||'',disabled:busy||selectionBusy||!status.writable||!items.length,
               onChange:e=>{setInfo('');setError('');onChange(e.target.value);}},h('option',{value:''},t(empty)),
               value&&!items.some(row=>row.id===value)&&h('option',{value,disabled:true},value),
               items.map(({id,name})=>h('option',{key:id,value:id},name===id?id:`${name} · ${id}`))));
             const summary=archivedRoute?t('triagePaused'):listener?listener.model||t('triageIncomplete'):t(routeDirty?'triageStopping':'triageOff');
             const sessions=triageOpen&&enrolled.filter(id=>available.has(id)).map(id=>({id,name:available.get(id).conversationName||id}));
             return h('details',{className:'dc-triage',open:triageOpen,onToggle:e=>setTriageOpen(e.currentTarget.open)},
               h('summary',null,t('triageTitle'),' · ',summary),triageOpen&&
               h('div',{className:'dc-stack'},message(t('triageHint')),
                 archivedRoute&&h('div',{className:'dc-row'},message(t('archivedTarget')),act('triageClear',()=>setDraft(null),'',selectionBusy||!status.writable)),
                 !sessions.length?message(t('triageFirst')):select('triageTarget',listener?.sessionId,sessions,id=>setDraft(id?{sessionId:id,provider:listener?.provider||'',model:listener?.model||''}:null),'triageOff'),
                 listener&&select('triageProvider',listener.provider,providers,id=>setDraft({...listener,provider:id,model:''})),
                 listener&&(!providers.length||listener.provider&&!listed)&&!selectionBusy&&message(t('triageUnavailable'),'dc-error'),
                 listener?.provider&&select('triageModel',listener.model,models||[],id=>setDraft({...listener,model:id})),
                 provider&&listed&&(models===null?h('progress',{'aria-label':t('working')}):!models.length&&h('div',{className:'dc-row'},message(t('triageUnavailable'),'dc-error'),act('triageRetry',()=>setRetry(n=>n+1)))),
                 listener&&message(t(status.triageNewOnly?'triageNewCost':'triageCost'))));
           }
           const enrollment=choosing?h('section',{className:'dc-box dc-stack','aria-label':t('enrollmentTitle'),'aria-busy':selectionBusy},
             h('h3',null,t('enrollmentTitle')),message(t('enrollmentHint')),
             status.writable&&sessionId&&!enrolledHere&&message(t('enrollmentRequired')),
             h('div',{className:'dc-row',style:{alignItems:'end'}},h('label',{style:{flex:'1 1 220px'}},t('enrollmentSearch'),h('input',{type:'search',value:query,onChange:e=>setQuery(e.target.value)})),
               h('button',{type:'button','aria-pressed':onlySelected,onClick:()=>setOnlySelected(!onlySelected),className:onlySelected?'dc-primary':''},t('onlySelected'))),
             selectionBusy&&h('p',{role:'status',className:'dc-muted'},t(catalog?'updatingSessions':'readingSessions')),selectionError&&h('p',{className:'dc-error',role:'alert'},selectionError),
             unverified.length?h('div',null,h('p',{className:'dc-error',role:'alert'},t('unverifiedSession')),
               unverified.map(id=>h('label',{key:id,className:'dc-session-check'},h('input',{type:'checkbox',checked:true,disabled:busy||selectionBusy||!status.writable,
                 onChange:()=>setEnrolled(old=>old.filter(item=>item!==id))}),id))):catalog?.partial&&message(t('enrollmentPartial')),
             h('div',{className:'dc-session-list'},...Array.from(groups,([project,rows])=>h('fieldset',{key:project,className:'dc-session-group'},h('legend',null,project),
               rows.map(row=>h('label',{key:row.id,className:'dc-session-check','data-current':row.id===sessionId},
                  h('input',{type:'checkbox',checked:selected.has(row.id),disabled:!status.writable||busy||selectionBusy||(!selected.has(row.id)&&enrolled.length>=200),onChange:e=>{
                   const checked=e.target.checked;setInfo('');setError('');
                   setEnrolled(old=>checked?[...new Set([...old,row.id])]:old.filter(id=>id!==row.id));
                 }}),
                 h('span',null,h('strong',null,row.conversationName||t('untitled')),h('small',{className:'dc-muted'},row.id),
                   row.id===sessionId&&h('small',null,t('bMe')),(!row.live||row.unavailable)&&h('small',null,t(row.unavailable?'enrollmentUnavailable':'enrollmentOffline')))))))),
             catalog&&!groups.size&&message(t(onlySelected&&!search?'noSelection':available.size?'enrollmentNoMatch':'enrollmentEmpty')),
             archivedSaved.length>0&&h('details',null,h('summary',null,`${t('archivedSaved')} (${archivedSaved.length})`),message(t('archivedNote')),
               archivedSaved.map(id=>h('label',{key:id,className:'dc-session-check'},h('input',{type:'checkbox',checked:selected.has(id),disabled:!status.writable||busy||selectionBusy||!selected.has(id),
                 onChange:()=>{setEnrolled(old=>old.filter(item=>item!==id));setInfo('');setError('');}}),id))),
             triageFields(),
             h('p',{role:'status',className:'dc-muted'},`${t('enrollmentCount')}: ${enrolled.length} / 200 · ${t(routeDirty?'triageDirty':dirty?'enrollmentDirty':enrolled.length?'enrollmentSaved':'enrollmentNone')}`),
             h('div',{className:'dc-row'},h('button',{type:'button',className:'dc-primary',disabled:!canSave,onClick:saveSessions},t(savePhase||(sessionId&&dirty&&enrolled.includes(sessionId)?'saveAndOpen':routeDirty?'triageSave':'enrollmentSave'))),
               enrolledHere&&act('back',()=>setConfig(false),'',dirty||selectionBusy),
               act('enrollmentRestore',()=>{setEnrolled(savedIds);setDraft(undefined);},'',!dirty||selectionBusy),act('enrollmentReload',()=>loadSessions(),'',selectionBusy))):null;
            const setup = status && (hasSettings ? h('div',{className:'dc-stack'},
             h('div',{className:'dc-box dc-stack'},
              h('div',{className:'dc-between'},h('h3',null,status.displayName || status.instanceId || t('current')),
                h('strong',{className:status.issue||!status.configured?'dc-error':'dc-good'},t(status.issue||!status.configured?'unavailable':'connected'))),
               status.issue && message(explain(status.issue.code)+' ('+status.issue.code+')','dc-error'),
               h('div',{className:'dc-between'},h('strong',null,t('dataDir')),!status.issue&&h('small',null,t(status.defaultLocation?'defaultVisible':'custom'))),
               !status.issue&&message(t('invite')), h('code',{className:'dc-path'},status.teamDir),
               h('div',{className:'dc-row'},act('copy',()=>copyFolder(status.teamDir,()=>{setError('');setInfo('copied');},setError),'',!status.teamDir),
                 status.canOpen&&act('open',openDirectory,'',false)),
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
              board ? h('div',{className:'dc-wrap'},h(Board,{key:status.generation+sessionId,sessionId,status,openSetup:()=>{setInfo('');setConfig(true);refresh();},call:callBoard})) :
               h('div',{className:'dc-narrow dc-stack','aria-busy':busy},heading,busy&&h('progress',{'aria-label':t('working')}),error&&h('p',{className:'dc-error',role:'alert'},error),info&&h('p',{className:'dc-good',role:'status'},t(info)),status&&!status.writable&&message(t(status.fromEnv?'env':'readonly')),enrollment,setup));
        }
        for (const [name,order] of [['settings.section',31],['conversation.view',15]]) {
          ctx.slots.inject(name,()=>ctx.slots.register({name,id:ns,order,label:()=>t('title')},props=>h(Panel,{key:props.sessionId||'settings',sessionId:name==='conversation.view'?props.sessionId:undefined})));
        }
      }
    };
  }
});
