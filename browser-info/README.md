# browser-info

一个部署在 Cloudflare Workers 上的浏览器信息检测页面。单文件、零构建、零依赖。

## 功能

- **浏览器与系统** — 浏览器/版本、渲染引擎、操作系统、语言、Cookie、Do Not Track、自动化标记、完整 User-Agent
- **屏幕与视口** — 分辨率、可用区域、视口、窗口尺寸、色深、像素比、屏幕方向、触摸支持
- **硬件与性能** — CPU 核心数、设备内存、GPU 厂商与型号（WebGL）、WebGPU、网络类型/带宽/延迟
- **时区与区域** — 时区、UTC 偏移、区域设置、日历与数字系统
- **指纹特征** — Canvas / GPU / UA / 屏幕哈希
- **边缘节点视角** — 客户端 IP、国家、城市、colo、ASN、运营商、TLS 版本、HTTP 协议、TCP RTT、Bot 评分、完整请求头

## 路由

| 路径 | 说明 |
| --- | --- |
| `GET /` | 检测页面 |
| `GET /api/info` | 边缘节点看到的请求信息（JSON） |

## 本地开发

```bash
npm install
npm run dev
```

打开 http://localhost:8787 。注意：本地开发时 `request.cf` 不可用，边缘节点信息会显示为获取失败，部署后正常。

## 部署

```bash
npm run deploy
```

部署后访问 `https://browser-info.<你的子域>.workers.dev`。

## 说明

所有客户端数据只在浏览器内渲染，不会上传或存储。
