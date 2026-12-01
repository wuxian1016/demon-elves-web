# WebKit 测试环境（R79-PF1）

用 macOS 的 WKWebView 跑网页版，内核和 iPhone Safari 相同。

1. 编译：`swiftc -O -import-objc-header trycatch.h runner.swift -o wkrun`
   - `WK_NOACCEL=1`：画布改用 CPU 画；
   - `WK_EPHEMERAL=1`：用一次性的网站数据，每次都是第一次打开。
   - runner 关掉了窗口遮挡检测。否则屏幕休眠或窗口被挡住时，页面会变成「看不见」，游戏会按设计暂停解码，首页永远不就绪。
2. 准备目录：`www/` 里放 `wrap.html`、`r79driver.js`，再把网页版目录软链接进来，例如 `ln -s <R79 web> www/w`、`ln -s <R79-PF1 web> www/p`。
3. 起服务：
   - 普通：`python3 -m http.server 8790 --directory www`
   - 模拟手机网络：`python3 throttle_server.py 8791 www 60 8`（每个请求 60 ms，共享 8 MB/s，不允许缓存）
4. 运行：`[WK_EPHEMERAL=1] python3 r79run.py "http://127.0.0.1:8791/wrap.html?app=p/&allies=8&secs=60" out.json 1800`
   - `app=w/` 或 `app=p/`：测哪个版本；
   - `allies=8`：电脑队友数；
   - `secs`：进局后测多少秒；
   - `ff=660&immortal=1&cam=busy`：只跑逻辑快进 660 秒、精灵不死、镜头看最热闹处，用来测后期；
   - `reenter=1`：进局后从菜单退出回首页，再开一局；
   - `twice=1`：同一页面里再加载一次（WKWebView 一次性数据下读不到上一次的 Cache Storage，测「再次打开」请改为不加 `WK_EPHEMERAL`，分两次运行）。
   - 输出里有：各阶段时间、每 10% 进度的时间点、请求时间线、进程内存 RSS 和 footprint（iOS 计较的实占）、对局逐秒帧数。
5. `cachetest.html`：检查当前环境能否用 Cache Storage。
