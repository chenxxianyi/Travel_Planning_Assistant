from .schemas import BudgetItem, DayActivity, DayPlan, Destination, ItineraryPlan, TripHistoryItem


destinations = [
    Destination(
        id=1,
        name="京都慢游",
        region="日本",
        rating=4.9,
        description="寺庙、老街与季节庭园，适合 4-5 天深度旅行。",
        days=5,
        image="https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&q=80&w=1200",
        tags=["文化", "摄影", "美食"],
    ),
    Destination(
        id=2,
        name="伊斯坦布尔周末",
        region="土耳其",
        rating=4.8,
        description="横跨欧亚大陆，白天看古迹，夜晚看海峡灯火。",
        days=3,
        image="https://images.unsplash.com/photo-1527838832700-5059252407fa?auto=format&fit=crop&q=80&w=1200",
        tags=["城市", "历史", "夜景"],
    ),
    Destination(
        id=3,
        name="瑞士阿尔卑斯线",
        region="瑞士",
        rating=5.0,
        description="景观列车与山地徒步结合，适合自然向旅行。",
        days=6,
        image="https://images.unsplash.com/photo-1521292270410-a8c4d716d518?auto=format&fit=crop&q=80&w=1200",
        tags=["自然", "徒步", "火车"],
    ),
    Destination(
        id=4,
        name="清迈工作假期",
        region="泰国",
        rating=4.7,
        description="节奏轻松、成本友好，兼顾远程办公和城市探索。",
        days=7,
        image="https://images.unsplash.com/photo-1563492065599-3520f775eeed?auto=format&fit=crop&q=80&w=1200",
        tags=["慢节奏", "数字游民", "咖啡馆"],
    ),
]

quick_filters = ["亲子", "预算 5000 内", "海边", "签证友好", "周末可达"]

day_plans_template = [
    DayPlan(
        id=1,
        day=1,
        title="抵达与老城夜游",
        activities=[
            DayActivity(id=1, time="09:30", name="抵达机场", location="城市机场"),
            DayActivity(id=2, time="13:00", name="酒店入住与休整", location="市中心"),
            DayActivity(id=3, time="18:30", name="老城散步与晚餐", location="老城区"),
        ],
    ),
    DayPlan(
        id=2,
        day=2,
        title="自然与文化体验",
        activities=[
            DayActivity(id=1, time="08:30", name="公园晨间散步", location="西区公园"),
            DayActivity(id=2, time="11:00", name="本地午餐", location="市集街区"),
            DayActivity(id=3, time="15:00", name="博物馆与下午茶", location="文化区"),
        ],
    ),
    DayPlan(
        id=3,
        day=3,
        title="城市地标路线",
        activities=[
            DayActivity(id=1, time="09:00", name="地标景点打卡", location="中心城区"),
            DayActivity(id=2, time="13:30", name="美食市场体验", location="河岸片区"),
            DayActivity(id=3, time="19:00", name="夜间河畔漫步", location="主河道"),
        ],
    ),
]

budget_summary_template = [
    BudgetItem(name="交通", value=320),
    BudgetItem(name="住宿", value=560),
    BudgetItem(name="餐饮", value=300),
    BudgetItem(name="门票与体验", value=180),
]

profile_tags = ["摄影优先", "公共交通", "预算可控", "咖啡馆探索", "避开拥挤"]

initial_history = [
    TripHistoryItem(
        id=1,
        destination="大阪 3 日快闪",
        dateRange="2025.11.08 - 2025.11.10",
        budget=680,
        status="已完成",
        tag="复盘中",
    ),
    TripHistoryItem(
        id=2,
        destination="北海道雪季行程",
        dateRange="2026.01.18 - 2026.01.24",
        budget=1600,
        status="计划中",
        tag="即将出发",
    ),
]


def create_default_plan() -> ItineraryPlan:
    return ItineraryPlan(
        id="draft-default",
        destination="京都",
        startDate="2026-04-06",
        endDate="2026-04-10",
        pace="悠闲",
        dayPlans=[DayPlan.model_validate(item.model_dump()) for item in day_plans_template],
        budgetSummary=[BudgetItem.model_validate(item.model_dump()) for item in budget_summary_template],
    )
