# 我的博客

一个使用 Astro 和 Markdown 构建的静态个人博客，适合部署到 Cloudflare Pages。

## 常用命令

```bash
npm install
npm run dev
npm run build
```

## 写文章

在 `src/content/blog/` 新建 Markdown 文件。完整的写作格式、GitHub 上传和 Cloudflare Pages 配置步骤见 [DEPLOY.md](./DEPLOY.md)。

上线后，请把 `astro.config.mjs` 中的 `site` 改为实际的 `pages.dev` 地址或个人域名。
