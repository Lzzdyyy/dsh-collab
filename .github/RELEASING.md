# 维护者发版手册

此流程只适用于 `Lzzdyyy/dsh-collab` 和公开包 `@lzzdyyy/dsh-collab`。本机 `@local` 插件及已有 Git 标签不由工作流改写。普通 push、PR、Release 草稿和编辑说明均不发布 npm。

## 一次性准备

1. 在 [npm 包设置](https://www.npmjs.com/package/@lzzdyyy/dsh-collab/access) 选择 Trusted Publisher → GitHub Actions。账号须完成双因素认证。填写 `Lzzdyyy`、`dsh-collab`、`publish-npm.yml`（只填文件名），Environment 留空，勾选 **Allow npm publish**，无需授予管理 dist-tag 的额外权限。不要把 npm Token 放入仓库。
2. 通过 [npm 官方可信发布说明](https://docs.npmjs.com/trusted-publishers/) 核对绑定状态。新配置需要在两天内由该工作流成功发布一次；本地发布和 dry run 均不算验证。若连接过期，重新配置后在原标签重试，无须为此多发版本。
3. GitHub 必须允许托管 runner、Actions 创建标签并更新 `main`。限制仓库写入者，保护主分支、工作流和发布标签，切勿在不可信分支上开放 OIDC 权限。

## 一键发版

打开 [Release and publish to npm](https://github.com/Lzzdyyy/dsh-collab/actions/workflows/publish-npm.yml) → **Run workflow**，选 `main`。先同步主分支，无需预先提交版本号。填写：

- `version`：比主分支当前版本更高，不带 `v`；正式版如 `1.2.0`，预览版如 `1.2.0-rc.1`（还支持 `alpha.N`、`beta.N`）。
- `channel`：正式版选 `latest`；预览版选 `next`。
- `notes`：更新说明，可用 `\n` 分行。不要包含二级 Markdown 标题。
- `dry_run`：勾选时只演练版本更新、清单、归档及两组 DSH 回归，不写 Git、Release 或 npm。真正发版时取消勾选。

正式运行分两段：`main` 任务验证后原子推送版本提交和 `v版本号` 标签，再自动启动该标签的独立任务，确保 npm 来源证明对应实际发布提交。**以标签任务的 `npm` 步骤为准**。它复测标签代码、创建 GitHub Release、上传安装包，并在专用 OIDC 作业中下载同一资产、核对 SHA-256、发布到 npm、下载核对 SHA-512。仅第一段成功不表示已上架。

也可在 `main` 上自行提交版本和更新日志（`## X.Y.Z · YYYY-MM-DD`），创建同名 `vX.Y.Z` 标签并在 GitHub 网站发布 Release。预览版须勾选 Pre-release。已公开 Release 会走同一验证及同步流程。由另一个工作流使用 `GITHUB_TOKEN` 创建的 Release 不会自动触发，须显式 dispatch 到该标签。

## 失败恢复

- `main` 前进或标签已存在：不要强推。先看是否已有版本提交和标签，已有标签则走下一项。
- 标签已推送但第二段未启动：`gh workflow run publish-npm.yml --repo Lzzdyyy/dsh-collab --ref vX.Y.Z -f dry_run=false`。也可在 Actions 对标签任务重跑失败项。标签必须属于 `main` 历史，且包含本工作流。首次本地引导的历史标签 `v1.1.0` 不适用此命令。
- 包名、版本、渠道、文件清单或摘要不匹配时会停止。若 GitHub 资产或 npm 同版已存在，只接受相同内容，不覆盖。查清差异后再用更高版本修复，不移动已发布标签。
- 认证失败时检查 npm 中的仓库大小写、文件名和授权期限。若 GitHub Release 已发布，先核实 npm 是否已有版本再重试。`npm view @lzzdyyy/dsh-collab dist-tags --registry=https://registry.npmjs.org/` 可检查渠道。
