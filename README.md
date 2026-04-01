# 菁变家教 — 公益性大学生家教信息平台

<div align="center">
  <img src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" alt="Banner" width="100%" />
</div>

## 🌟 项目简介
**菁变家教** 是一个纯粹的、公益性的家教信息展示平台。旨在连接优质的大学生教员资源与有需求的家长，通过严谨的实名认证与信息审核机制，打破教育资源对接的信息差，让家教市场回归透明与公益。

## ✨ 核心特性
- **公益免费**：家长发布需求与教员展示简历完全免费。
- **实名认证**：集成 **阿里云号码认证 (Dypns)** 与人工双重审核，确保教员身份真实可靠。
- **极简体验**：响应式 Web 设计，支持手机与桌面端流畅使用。
- **AI 赋能**：内置 Gemini AI 多模态支持（用于后续智能化匹配与简历优化）。
- **管理中台**：完善的管理端，支持需求审核、教员认证、用户管理等核心功能。

## 🛠️ 技术栈
- **前端**：React 19 + Vite + Tailwind CSS + Framer Motion (动画)
- **后端**：Node.js + Express
- **数据库/存储**：Supabase (PostgreSQL + Storage)
- **第三方服务**：
  - 阿里云号码认证服务 (Dypns API)
  - Google Gemini AI

## 🚀 快速启动

### 1. 克隆项目
```bash
git clone https://github.com/Kantrum/Jinbian.git
cd Jinbian
```

### 2. 安装依赖
```bash
npm install
```

### 3. 环境配置
复制项目根目录下的 `.env.example` (如果有) 或直接编辑 `.env`：
```env
# Supabase
SUPABASE_URL=您的_supabase_url
SUPABASE_ANON_KEY=您的_anon_key
SUPABASE_SERVICE_ROLE_KEY=您的_service_role_key

# 阿里云 (SMS/号码认证)
ALICLOUD_ACCESS_KEY_ID=您的_key_id
ALICLOUD_ACCESS_KEY_SECRET=您的_secret
ALICLOUD_SMS_SIGN_NAME=速通互联验证码
ALICLOUD_SMS_TEMPLATE_CODE=100001

# JWT & AI
JWT_SECRET=您的_jwt_secret
GEMINI_API_KEY=您的_api_key
```

### 4. 运行开发服务器
```bash
npm run dev:all
```
- 前端：`http://localhost:3000`
- 后端：`http://localhost:3001`

## 📦 部署建议
- **前端**：推荐使用 Vercel, Netlify 或自建 Nginx 托管。
- **后端**：可部署至 Cloud Run, Railway, Heroku 或 VPS。
- **数据库**：直接使用 Supabase 云端实例。

## ⚖️ 许可证
Apache-2.0 License
