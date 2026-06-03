# 小红书崩坏：星穹铁道爆款榜

一个轻量 Web 应用，用于抓取、计算并展示小红书平台上“崩坏：星穹铁道”相关内容的日榜、周榜、月榜。

## 功能

- 数据抓取：按话题和关键词收集笔记标题、封面、点赞数、收藏数、评论数、链接和发布时间。
- 排行逻辑：用点赞、收藏、评论与时间衰减计算热度分，生成日榜、周榜、月榜。
- Web 展示：卡片式榜单、日/周/月 Tab 切换、刷新抓取。
- 稳定性：缓存、超时、重试、限速、异常降级。

## 运行

```bash
npm start
```

打开：

```text
http://localhost:3000
```

## 数据源

默认使用 `live` 数据源，不会展示伪造笔记：

```bash
npm start
```

如果服务端请求没有登录态或页面结构不可解析，页面会显示“未抓取到真实小红书笔记”，不会回退到假榜单。

如果你已确认符合平台规则，并需要带登录态尝试真实搜索页抓取，可设置：

```bash
$env:REDBOOK_SOURCE="live"
$env:REDBOOK_COOKIE="your_cookie_if_allowed"
npm start
```

如果只想做界面演示，可显式启用样例模式。样例模式会标注为“非真实笔记”，且不会跳转到伪造笔记链接：

```bash
$env:REDBOOK_SOURCE="mock"
npm start
```

真实抓取取决于平台页面结构、登录态、 robots/服务条款和风控策略。本项目只提供合规稳定策略，例如低频请求、超时、重试、缓存和错误降级，不实现验证码绕过、指纹隐藏、批量账号轮换等规避机制。

## API

- `GET /api/health`
- `GET /api/notes`
- `GET /api/rankings?period=day|week|month`
- `POST /api/scrape`
