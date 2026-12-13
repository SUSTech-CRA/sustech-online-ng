# 南科手册 / SUSTech Online Manual

![GitHub repo size](https://img.shields.io/github/repo-size/SUSTech-CRA/sustech-online-ng)
[![License](https://img.shields.io/badge/License-CC%20BY--SA%204.0-lightgrey.svg)](http://creativecommons.org/licenses/by-sa/4.0/)
[![Stars](https://img.shields.io/github/stars/SUSTech-CRA/sustech-online-ng?style=social)](https://github.com/SUSTech-CRA/sustech-online-ng)

南科手册为南科大学生和校友提供校园生活指南和常用服务入口。

## 相关仓库

- 主项目：[`SUSTech-CRA/sustech-online-ng`](https://github.com/SUSTech-CRA/sustech-online-ng)
- 镜像：[`Git@SUSTech`](https://mirrors.sustech.edu.cn/git/sustech-online/sustech-online-ng)
- 微信小程序：[`SUSTech-CRA/sustech-online-wxapp`](https://github.com/SUSTech-CRA/sustech-online-wxapp)
- 快讯网：[`SUSTech-CRA/sustech-online-daily-blog`](https://github.com/SUSTech-CRA/sustech-online-daily-blog)

## 在线版本

- 正式版本（master 分支构建）：https://sustech.online/
- 预发测试版本：Netlify / Cloudflare Pages

## 微信小程序

![微信小程序二维码](./docs/qr-code.jpg)

[小程序使用说明](./docs/miniapp/README.md)

## 本地开发

请先安装 Node.js 24 和 pnpm。

```bash
git clone https://github.com/SUSTech-CRA/sustech-online-ng.git
cd sustech-online-ng
pnpm install
pnpm run docs:dev
```

完整构建用 `pnpm run docs:build`，跳过预处理用 `pnpm run docs:fastbuild`，清理缓存和构建产物用 `pnpm run docs:clean`。

## 如何贡献

欢迎 Fork 本仓库并提交 Pull Request。也可以加入[南科手册 QQ 群](https://jq.qq.com/?_wv=1027&k=5D8EgDF)（905618908），将 Word 或 Markdown 文件交给管理员代为上传。

## 许可证

This work is licensed under a [Creative Commons Attribution-ShareAlike 4.0 International License](http://creativecommons.org/licenses/by-sa/4.0/).
