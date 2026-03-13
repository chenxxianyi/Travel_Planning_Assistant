# 旅行规划助手前端

基于 `Vue 3 + TypeScript + Vite + Pinia + Tailwind`，移动端优先，Web 端为辅。

## 运行要求

- Node.js 18+（推荐）
- npm 8+

## 启动与构建

```bash
npm install
npm run dev
```

- 开发端口固定为 `5177`
- 若 5177 被占用会直接报错（已开启 `strictPort`）

构建：

```bash
npm run build
```

## 本地联调（推荐）

1. 启动后端：

```bash
cd ../backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 3000 --reload
```

2. 回到前端启动开发：

```bash
cd ../frontend
npm run dev
```

默认已配置为 `remote` 模式，前端会请求 `http://127.0.0.1:3000/api`。

## API 模式切换

项目支持 `mock` 与 `remote` 两种数据源，并带远端失败自动回退。

1. 复制环境变量模板：

```bash
cp .env.example .env
```

2. 配置 `.env`：

```env
VITE_API_MODE=mock
VITE_API_BASE_URL=http://localhost:3000/api
VITE_REMOTE_TIMEOUT_MS=8000
VITE_REMOTE_FALLBACK_TO_MOCK=true
```

### 参数说明

- `VITE_API_MODE`
  - `mock`：纯本地 mock + localStorage
  - `remote`：优先请求后端接口
- `VITE_REMOTE_FALLBACK_TO_MOCK`
  - `true`：`remote` 请求失败时自动回退到 mock（推荐开发期）
  - `false`：`remote` 失败直接抛错

## 后端接口对接文档

见：

- [`docs/backend-api-contract.md`](./docs/backend-api-contract.md)

该文档覆盖了当前前端 `remoteTravelApi` 所需的全部接口。

## 6. Login flow

Before accessing travel routes, user must login/register on `/login`.
Backend auth endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Frontend automatically sends `Authorization: Bearer <token>` for API calls.
