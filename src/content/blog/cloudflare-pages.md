---
title: '为什么选择 Cloudflare Pages'
description: '一个没有服务器、由 GitHub 自动触发部署的静态博客方案。'
pubDate: '2026-07-23'
tags: ['Cloudflare', 'GitHub', '工具']
---

这个博客是静态网站：访问者请求的是已经生成好的 HTML、CSS 和图片，不需要数据库或后台服务。

Cloudflare Pages 负责把 GitHub 仓库中的代码构建为网站，并提供 HTTPS 和全球内容分发。以后每次把修改推送到 `main` 分支，新的版本都会自动上线。

## 下一步

- 把网站名称和“关于我”页面改成自己的内容。
- 在 `astro.config.mjs` 中替换上线后的网址。
- 需要个人域名时，在 Cloudflare Pages 的「Custom domains」中添加即可。
