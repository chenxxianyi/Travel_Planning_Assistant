# 旅行规划助手后端（Python + MySQL）

本后端使用 `FastAPI + SQLAlchemy + MySQL`，接口路径与前端 `remoteTravelApi` 一致。

## 1. 安装依赖

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## 2. 配置环境变量

复制配置：

```bash
copy .env.example .env
```

关键参数：

- `HOST`：默认 `127.0.0.1`
- `PORT`：默认 `3000`
- `DATABASE_URL`：MySQL 连接串

示例：

```env
DATABASE_URL=mysql+pymysql://root:password@127.0.0.1:3306/travel_planning_assistant?charset=utf8mb4
```

## 3. 启动服务

```bash
uvicorn app.main:app --host 127.0.0.1 --port 3000 --reload
```

健康检查：

- `GET http://127.0.0.1:3000/api/health`

## 4. 已实现接口

- `GET /api/travel/destinations`
- `GET /api/travel/quick-filters`
- `GET /api/travel/drafts/bundle`
- `GET /api/travel/profile`
- `POST /api/travel/plans/generate`
- `POST /api/travel/plans/save`
- `PUT /api/travel/drafts/bundle`
- `PUT /api/travel/drafts/current`

## 5. 前端联调

前端 `.env` 已默认指向：

```env
VITE_API_MODE=remote
VITE_API_BASE_URL=http://127.0.0.1:3000/api
```

启动后端后，再启动前端即可联调。

## 6. OpenAI itinerary generation (optional)

Set these in `backend/.env` to enable LLM plan generation:

```env
OPENAI_API_KEY=your_api_key
OPENAI_MODEL=gpt-5.4
OPENAI_BASE_URL=https://api.openai.com
OPENAI_RESPONSES_PATH=/v1/responses
OPENAI_REASONING_EFFORT=xhigh
OPENAI_DISABLE_RESPONSE_STORAGE=true
OPENAI_TIMEOUT_SEC=45
OPENAI_MAX_RETRIES=2
OPENAI_RETRY_BACKOFF_SEC=1.5
OPENAI_FALLBACK_TO_TEMPLATE=true
```

When `OPENAI_API_KEY` is set, `POST /api/travel/plans/generate` will call OpenAI Responses API with JSON schema output.
If the request fails and `OPENAI_FALLBACK_TO_TEMPLATE=true`, backend will fallback to template generation.

## 7. Authentication and user isolation

New auth endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Travel endpoints now require `Authorization: Bearer <token>`.
All drafts/history/app-state are isolated by `user_id`.

Example register/login payload:

```json
{
  "username": "alice",
  "password": "your_password"
}
```
