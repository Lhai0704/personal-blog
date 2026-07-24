# 发布到 GitHub 和 Cloudflare Pages

## 1. 本地预览

```bash
npm run dev
```

打开命令行显示的本地地址。提交前执行：

```bash
npm run build
```

## 2. 创建 GitHub 仓库并上传

在 GitHub 新建一个空仓库，例如 `personal-blog`，不要选择初始化 README。然后在本目录执行：

```bash
git init
git add .
git commit -m "创建个人博客"
git branch -M main
git remote add origin https://github.com/你的用户名/personal-blog.git
git push -u origin main
```

## 3. 连接 Cloudflare Pages

1. 登录 Cloudflare，打开 **Workers & Pages**。
2. 选择 **Create application → Pages → Connect to Git**。
3. 授权 GitHub，选择刚创建的仓库。
4. 配置：Production branch 为 `main`；Build command 为 `npm run build`；Build output directory 为 `dist`。
5. 点击部署。完成后记下 Cloudflare 分配的 `*.pages.dev` 地址。
6. 把 `astro.config.mjs` 的 `site` 改为该地址，提交并推送一次。

以后：新增文章或修改页面后运行 `git add .`、`git commit -m "说明"`、`git push`；Cloudflare 会自动发布。

## 4. 新增文章

在 `src/content/blog/` 新建 `文章英文文件名.md`：

```md
---
title: '文章标题'
description: '一句简短摘要，会出现在文章列表和搜索结果中。'
pubDate: '2026-07-24'
tags: ['分类一', '分类二']
---

从这里开始写正文。
```

## 5. 自定义域名（可选）

先在域名注册商购买域名。在 Cloudflare 添加该域名并按提示把 DNS 服务器改为 Cloudflare；随后进入 Pages 项目 → **Custom domains** 添加域名。HTTPS 证书会自动配置。
