/**
 * browser-info — 查看浏览器信息
 *
 * GET /          浏览器信息检测页面（客户端采集 + 边缘节点信息）
 * GET /api/info  返回 Cloudflare 边缘节点看到的请求信息（JSON）
 */

const HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>浏览器信息检测</title>
<style>
  :root {
    --bg: #0b0f14;
    --card: #121820;
    --card-2: #0e141b;
    --line: #1f2a36;
    --text: #e6edf3;
    --muted: #8b9bab;
    --accent: #f6821f;
    --ok: #3fb950;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 28px 20px 60px;
    background: radial-gradient(1200px 600px at 50% -200px, #16202b 0%, var(--bg) 60%);
    color: var(--text);
    font: 14px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
          "Hiragino Sans GB", "Microsoft YaHei", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  header { max-width: 1180px; margin: 0 auto 22px; }
  h1 {
    margin: 0 0 6px;
    font-size: 22px;
    letter-spacing: .3px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  h1 .dot {
    width: 9px; height: 9px; border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 12px var(--accent);
  }
  .sub { margin: 0; color: var(--muted); font-size: 13px; }
  .toolbar { margin-top: 14px; display: flex; gap: 10px; flex-wrap: wrap; }
  button {
    background: var(--card);
    color: var(--text);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 7px 14px;
    font-size: 13px;
    cursor: pointer;
    transition: border-color .15s, color .15s;
  }
  button:hover { border-color: var(--accent); color: var(--accent); }
  main {
    max-width: 1180px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: 16px;
  }
  .card {
    background: linear-gradient(180deg, var(--card) 0%, var(--card-2) 100%);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 16px 18px 14px;
    min-width: 0;
  }
  .card h2 {
    margin: 0 0 12px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--accent);
  }
  dl { margin: 0; display: grid; grid-template-columns: minmax(96px, 38%) 1fr; gap: 7px 12px; }
  dt { color: var(--muted); font-size: 12.5px; }
  dd {
    margin: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12.5px;
    word-break: break-word;
    white-space: pre-wrap;
  }
  dd.wide { grid-column: 1 / -1; }
  .badge {
    display: inline-block;
    padding: 1px 7px;
    border-radius: 999px;
    font-size: 11px;
    border: 1px solid var(--line);
    color: var(--muted);
  }
  .badge.ok { color: var(--ok); border-color: rgba(63,185,80,.4); }
  footer {
    max-width: 1180px;
    margin: 26px auto 0;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
  }
  .loading { color: var(--muted); }
</style>
</head>
<body>
<header>
  <h1><span class="dot"></span>浏览器信息检测</h1>
  <p class="sub">客户端采集 + Cloudflare 边缘节点视角 &nbsp;·&nbsp; <span id="ts">—</span></p>
  <div class="toolbar">
    <button id="btn-copy">复制 JSON</button>
    <button id="btn-reload">重新检测</button>
  </div>
</header>
<main id="grid"></main>
<footer>数据仅在本页面渲染，不会上传或存储。</footer>

<script>
(function () {
  "use strict";

  var sections = [];
  var raw = {};

  function section(title, items) {
    sections.push({ title: title, items: items });
  }

  function val(v) {
    if (v === undefined || v === null || v === "") return "—";
    if (typeof v === "boolean") return v ? "是" : "否";
    return String(v);
  }

  function hash(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ("00000000" + h.toString(16)).slice(-8);
  }

  /* ---------- 浏览器 / 系统 ---------- */
  function detectBrowser(ua) {
    var tests = [
      ["Edge", /Edg\\/([\\d.]+)/],
      ["Opera", /OPR\\/([\\d.]+)/],
      ["Samsung Internet", /SamsungBrowser\\/([\\d.]+)/],
      ["Firefox", /Firefox\\/([\\d.]+)/],
      ["Chrome", /Chrome\\/([\\d.]+)/],
      ["Safari", /Version\\/([\\d.]+).*Safari/]
    ];
    for (var i = 0; i < tests.length; i++) {
      var m = ua.match(tests[i][1]);
      if (m) return tests[i][0] + " " + m[1];
    }
    return "未知";
  }

  function detectEngine(ua) {
    if (/Gecko\\//.test(ua) && !/like Gecko/.test(ua)) return "Gecko";
    if (/AppleWebKit\\//.test(ua)) return /Chrome|Edg|OPR/.test(ua) ? "Blink" : "WebKit";
    return "未知";
  }

  function detectOS(ua, platform) {
    if (/Windows NT 10/.test(ua)) return "Windows 10/11";
    if (/Windows NT 6\\.3/.test(ua)) return "Windows 8.1";
    if (/Windows/.test(ua)) return "Windows";
    if (/Android ([\\d.]+)/.test(ua)) return "Android " + ua.match(/Android ([\\d.]+)/)[1];
    if (/iPhone|iPad|iPod/.test(ua)) return "iOS / iPadOS";
    if (/Mac OS X/.test(ua)) return "macOS";
    if (/CrOS/.test(ua)) return "ChromeOS";
    if (/Linux/.test(ua)) return "Linux";
    return platform || "未知";
  }

  var ua = navigator.userAgent;
  var nav = navigator;

  raw.client = {
    userAgent: ua,
    browser: detectBrowser(ua),
    engine: detectEngine(ua),
    os: detectOS(ua, nav.platform),
    platform: nav.platform,
    vendor: nav.vendor,
    language: nav.language,
    languages: (nav.languages || []).join(", "),
    cookiesEnabled: nav.cookieEnabled,
    doNotTrack: nav.doNotTrack || window.doNotTrack || "未启用",
    webdriver: !!nav.webdriver,
    pdfViewerEnabled: nav.pdfViewerEnabled,
    maxTouchPoints: nav.maxTouchPoints,
    url: location.href,
    referrer: document.referrer || "无"
  };

  section("浏览器与系统", [
    ["浏览器", raw.client.browser],
    ["渲染引擎", raw.client.engine],
    ["操作系统", raw.client.os],
    ["平台", raw.client.platform],
    ["厂商", raw.client.vendor],
    ["语言", raw.client.language],
    ["语言列表", raw.client.languages],
    ["Cookie 可用", raw.client.cookiesEnabled],
    ["Do Not Track", raw.client.doNotTrack],
    ["自动化标记", raw.client.webdriver],
    ["PDF 查看器", raw.client.pdfViewerEnabled],
    ["当前地址", raw.client.url],
    ["来源页面", raw.client.referrer],
    ["User-Agent", raw.client.userAgent]
  ]);

  /* ---------- 屏幕与视口 ---------- */
  var scr = window.screen;
  var orientation = (scr.orientation && scr.orientation.type) || "未知";

  raw.display = {
    screen: scr.width + " × " + scr.height,
    availScreen: scr.availWidth + " × " + scr.availHeight,
    viewport: window.innerWidth + " × " + window.innerHeight,
    outer: window.outerWidth + " × " + window.outerHeight,
    colorDepth: scr.colorDepth + " bit",
    pixelRatio: window.devicePixelRatio,
    orientation: orientation,
    touch: "ontouchstart" in window || nav.maxTouchPoints > 0
  };

  section("屏幕与视口", [
    ["屏幕分辨率", raw.display.screen],
    ["可用区域", raw.display.availScreen],
    ["视口大小", raw.display.viewport],
    ["窗口大小", raw.display.outer],
    ["色深", raw.display.colorDepth],
    ["像素比 (DPR)", raw.display.pixelRatio],
    ["屏幕方向", raw.display.orientation],
    ["触摸屏", raw.display.touch],
    ["最大触点", nav.maxTouchPoints]
  ]);

  /* ---------- 硬件与性能 ---------- */
  var glRenderer = "不可用";
  var glVendor = "不可用";
  try {
    var canvas = document.createElement("canvas");
    var gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (gl) {
      var dbg = gl.getExtension("WEBGL_debug_renderer_info");
      if (dbg) {
        glRenderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        glVendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL);
      } else {
        glRenderer = gl.getParameter(gl.RENDERER);
        glVendor = gl.getParameter(gl.VENDOR);
      }
    }
  } catch (e) { /* ignore */ }

  var conn = nav.connection || nav.mozConnection || nav.webkitConnection;

  raw.hardware = {
    cores: nav.hardwareConcurrency,
    memory: nav.deviceMemory ? nav.deviceMemory + " GB" : "不可用",
    gpuVendor: glVendor,
    gpuRenderer: glRenderer,
    webgpu: !!nav.gpu,
    networkType: conn ? conn.effectiveType : "不可用",
    downlink: conn && conn.downlink ? conn.downlink + " Mbps" : "不可用",
    rtt: conn && conn.rtt ? conn.rtt + " ms" : "不可用",
    saveData: conn ? conn.saveData : "不可用"
  };

  section("硬件与性能", [
    ["CPU 核心数", raw.hardware.cores],
    ["设备内存", raw.hardware.memory],
    ["GPU 厂商", raw.hardware.gpuVendor],
    ["GPU 型号", raw.hardware.gpuRenderer],
    ["WebGPU", raw.hardware.webgpu],
    ["网络类型", raw.hardware.networkType],
    ["下行带宽", raw.hardware.downlink],
    ["往返延迟", raw.hardware.rtt],
    ["省流模式", raw.hardware.saveData]
  ]);

  /* ---------- 时区与位置 ---------- */
  var tz = "未知";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* ignore */ }
  var offsetMin = new Date().getTimezoneOffset();

  raw.locale = {
    timezone: tz,
    utcOffset: "UTC" + (offsetMin <= 0 ? "+" : "-") + Math.abs(offsetMin / 60),
    localTime: new Date().toString(),
    locale: (Intl.DateTimeFormat().resolvedOptions().locale || "未知"),
    calendar: (Intl.DateTimeFormat().resolvedOptions().calendar || "未知"),
    numbering: (Intl.DateTimeFormat().resolvedOptions().numberingSystem || "未知")
  };

  section("时区与区域", [
    ["时区", raw.locale.timezone],
    ["UTC 偏移", raw.locale.utcOffset],
    ["本地时间", raw.locale.localTime],
    ["区域设置", raw.locale.locale],
    ["日历系统", raw.locale.calendar],
    ["数字系统", raw.locale.numbering]
  ]);

  /* ---------- 指纹特征 ---------- */
  var canvasHash = "不可用";
  try {
    var c = document.createElement("canvas");
    c.width = 220; c.height = 40;
    var ctx = c.getContext("2d");
    ctx.textBaseline = "top";
    ctx.font = "16px Arial";
    ctx.fillStyle = "#f6821f";
    ctx.fillText("Cloudflare browser-info", 4, 6);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(10, 20, 100, 12);
    canvasHash = hash(c.toDataURL());
  } catch (e) { /* ignore */ }

  raw.fingerprint = {
    canvasHash: canvasHash,
    gpuHash: hash(String(glVendor) + String(glRenderer)),
    uaHash: hash(ua),
    screenHash: hash(scr.width + "x" + scr.height + "x" + scr.colorDepth + "x" + window.devicePixelRatio)
  };

  section("指纹特征", [
    ["Canvas 哈希", raw.fingerprint.canvasHash],
    ["GPU 哈希", raw.fingerprint.gpuHash],
    ["UA 哈希", raw.fingerprint.uaHash],
    ["屏幕哈希", raw.fingerprint.screenHash]
  ]);

  /* ---------- 渲染 ---------- */
  function render() {
    var grid = document.getElementById("grid");
    grid.innerHTML = "";
    sections.forEach(function (sec) {
      var card = document.createElement("section");
      card.className = "card";
      var h = document.createElement("h2");
      h.textContent = sec.title;
      card.appendChild(h);
      var dl = document.createElement("dl");
      sec.items.forEach(function (it) {
        var dt = document.createElement("dt");
        dt.textContent = it[0];
        var dd = document.createElement("dd");
        dd.textContent = val(it[1]);
        if (it[0] === "User-Agent") dd.className = "wide";
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      card.appendChild(dl);
      grid.appendChild(card);
    });
  }

  render();
  document.getElementById("ts").textContent = new Date().toLocaleString();

  /* ---------- 边缘节点信息 ---------- */
  fetch("/api/info")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      raw.edge = data;
      var items = [
        ["客户端 IP", data.ip],
        ["国家 / 地区", data.country],
        ["城市", data.city],
        ["区域", data.region],
        ["时区", data.timezone],
        ["边缘节点 (colo)", data.colo],
        ["ASN", data.asn],
        ["运营商", data.asOrganization],
        ["TLS 版本", data.tlsVersion],
        ["HTTP 协议", data.httpProtocol],
        ["TCP 往返延迟", data.clientTcpRtt ? data.clientTcpRtt + " ms" : "—"],
        ["Bot 评分", data.botScore === undefined ? "—" : data.botScore]
      ];
      section("边缘节点视角", items);

      var headerItems = [];
      var hdrs = data.headers || {};
      Object.keys(hdrs).forEach(function (k) {
        headerItems.push([k, hdrs[k]]);
      });
      if (headerItems.length) section("请求头", headerItems);

      render();
    })
    .catch(function () {
      section("边缘节点视角", [["状态", "获取失败（本地开发时 request.cf 可能不可用）"]]);
      render();
    });

  /* ---------- 交互 ---------- */
  document.getElementById("btn-copy").addEventListener("click", function () {
    var text = JSON.stringify(raw, null, 2);
    var btn = this;
    var done = function () {
      btn.textContent = "已复制 ✓";
      setTimeout(function () { btn.textContent = "复制 JSON"; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
    } else {
      fallback(text, done);
    }
  });

  function fallback(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  document.getElementById("btn-reload").addEventListener("click", function () {
    location.reload();
  });
})();
</script>
</body>
</html>`;

function collectServerInfo(request) {
  const cf = request.cf || {};
  const headers = {};
  for (const [key, value] of request.headers) {
    headers[key] = value;
  }

  return {
    ip: request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || null,
    country: cf.country ?? null,
    city: cf.city ?? null,
    region: cf.region ?? null,
    timezone: cf.timezone ?? null,
    colo: cf.colo ?? null,
    asn: cf.asn ?? null,
    asOrganization: cf.asOrganization ?? null,
    tlsVersion: cf.tlsVersion ?? null,
    httpProtocol: cf.httpProtocol ?? null,
    clientTcpRtt: cf.clientTcpRtt ?? null,
    botScore: cf.botManagement?.score ?? null,
    headers,
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/api/info") {
      return Response.json(collectServerInfo(request), {
        headers: { "cache-control": "no-store" },
      });
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(HTML, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
};
