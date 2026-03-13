# 后端接口清单（前端对接基线）

本文档对应当前前端 `remoteTravelApi` 的调用约定，便于你下一步直接实现后端。

## 全局约定

- Base URL: `VITE_API_BASE_URL`，默认建议 `http://localhost:3000/api`
- 内容类型: `application/json`
- 时间格式:
  - 日期字段: `YYYY-MM-DD`
  - 日期区间展示: `YYYY.MM.DD - YYYY.MM.DD`
- 统一错误:
  - HTTP 状态码非 2xx 时返回文本或 JSON 错误说明
  - 前端会读取响应文本并提示用户

## 1) 获取目的地列表

- Method: `GET`
- Path: `/travel/destinations`
- Response 200:

```json
[
  {
    "id": 1,
    "name": "京都慢游",
    "region": "日本",
    "rating": 4.9,
    "description": "寺庙、老街与季节庭园，适合 4-5 天深度旅行。",
    "days": 5,
    "image": "https://...",
    "tags": ["文化", "摄影", "美食"]
  }
]
```

## 2) 获取快速筛选词

- Method: `GET`
- Path: `/travel/quick-filters`
- Response 200:

```json
["亲子", "预算 5000 内", "海边", "签证友好", "周末可达"]
```

## 3) 获取草稿集合与当前草稿

- Method: `GET`
- Path: `/travel/drafts/bundle`
- Response 200:

```json
{
  "drafts": [
    {
      "id": "draft-1",
      "destination": "京都",
      "startDate": "2026-04-06",
      "endDate": "2026-04-10",
      "pace": "悠闲",
      "dayPlans": [],
      "budgetSummary": []
    }
  ],
  "activeDraftId": "draft-1"
}
```

## 4) 获取用户资料与历史记录

- Method: `GET`
- Path: `/travel/profile`
- Response 200:

```json
{
  "tags": ["摄影优先", "公共交通"],
  "history": [
    {
      "id": 1,
      "destination": "大阪 3 日快闪",
      "dateRange": "2025.11.08 - 2025.11.10",
      "budget": 680,
      "status": "已完成",
      "tag": "复盘中"
    }
  ]
}
```

## 5) 生成行程草稿

- Method: `POST`
- Path: `/travel/plans/generate`
- Request:

```json
{
  "destination": "京都",
  "startDate": "2026-04-06",
  "days": 5,
  "budget": 1500,
  "pace": "悠闲"
}
```

- Response 200（`ItineraryPlan`）:

```json
{
  "id": "draft-1740000000000",
  "destination": "京都",
  "startDate": "2026-04-06",
  "endDate": "2026-04-10",
  "pace": "悠闲",
  "dayPlans": [
    {
      "id": 1,
      "day": 1,
      "title": "第 1 天：京都",
      "activities": [
        {
          "id": 1,
          "time": "09:30",
          "name": "抵达机场",
          "location": "城市机场"
        }
      ]
    }
  ],
  "budgetSummary": [
    { "name": "交通", "value": 375 },
    { "name": "住宿", "value": 600 }
  ]
}
```

## 6) 保存草稿到历史

- Method: `POST`
- Path: `/travel/plans/save`
- Request:

```json
{
  "plan": {
    "id": "draft-1",
    "destination": "京都",
    "startDate": "2026-04-06",
    "endDate": "2026-04-10",
    "pace": "悠闲",
    "dayPlans": [],
    "budgetSummary": []
  },
  "currentHistory": []
}
```

- Response 200（更新后的历史列表）:

```json
[
  {
    "id": 1740000000000,
    "destination": "京都",
    "dateRange": "2026.04.06 - 2026.04.10",
    "budget": 1500,
    "status": "计划中",
    "tag": "新草稿"
  }
]
```

## 7) 持久化草稿集合

- Method: `PUT`
- Path: `/travel/drafts/bundle`
- Request:

```json
{
  "drafts": [],
  "activeDraftId": "draft-1"
}
```

- Response: `204`（推荐）或 `200`

## 8) 持久化当前草稿

- Method: `PUT`
- Path: `/travel/drafts/current`
- Request:

```json
{
  "plan": {
    "id": "draft-1",
    "destination": "京都",
    "startDate": "2026-04-06",
    "endDate": "2026-04-10",
    "pace": "悠闲",
    "dayPlans": [],
    "budgetSummary": []
  }
}
```

- Response: `204`（推荐）或 `200`

## 建议先实现顺序

1. `GET /travel/drafts/bundle`
2. `PUT /travel/drafts/bundle`
3. `POST /travel/plans/generate`
4. `POST /travel/plans/save`
5. `GET /travel/destinations`
6. `GET /travel/quick-filters`
7. `GET /travel/profile`
