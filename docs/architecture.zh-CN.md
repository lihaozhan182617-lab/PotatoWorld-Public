# PotatoWorld 技术架构

[返回项目首页](../README.zh-CN.md) · [English](architecture.md)

## 三个页面怎么分工

书房和校园各自创建 WebGL 渲染器。进入学校时，浏览器切换到独立页面，不需要同时运行两套场景。游戏进度保存在浏览器中。

| 页面 | 代码入口 | 职责 |
| --- | --- | --- |
| 作品首页 | [index.html](../index.html) · [home.js](../src/home.js) | 从 [portfolio.js](../src/portfolio.js) 读取作品资料，暂不加载房间模型。 |
| 窗边书房 | [room.html](../room.html) · [main.js](../src/main.js) | 加载书目、解压模型、初始化相机。先绘制主体，再加载装饰。 |
| 云朵学园 | [school/index.html](../public/school/index.html) · [main.js](../public/school/main.js) | 加载校园分区和角色，处理飞行、碰撞、破坏和画面提示。 |

[Vite 配置](../vite.config.js) 把首页和书房作为构建入口，校园随 public 目录原样复制。开发和构建前，[sync-three.mjs](../tools/sync-three.mjs) 会从锁定的 Three.js 依赖生成校园使用的压缩模块，并同步 Basis 解码器。升级时一起更新依赖和锁文件，重建后分别验证两张地图。

## 从书架出发，再回到原位

1. [reader.js](../src/books/reader.js) 在学校摆件内部加入仅供拾取的几何体，点在窗洞中间也能进入。菜单和模型共用同一个入口。
2. [maps.js](../src/maps.js) 用 sessionStorage 的 `room33-return-v1` 暂存机位、相机变换、探索状态与灯光。跳转前先检查校园入口文件，检查失败则留在书房。
3. [link.js](../public/school/link.js) 从同源存档读取造型、颜色与解锁状态。只有 `room33-eclipse-v1` 值为 `divine` 时，校园才开放破坏能力。这是本地游戏进度。
4. 通过 `room.html?return=school` 返回后，书房读取并移除本次快照。[walk.js](../src/walk.js) 恢复位置和视角，玩家点击继续后重新接管鼠标。缺少快照时使用默认机位。

## 渲染、破坏与摄影

**书房。** [renderBudget.js](../src/renderBudget.js) 合并适合批量绘制的网格，按距离切换细节。空闲时绘制循环可休眠。[roomLighting.js](../src/roomLighting.js) 控制时段、灯具与环境遮蔽。[mirror.js](../src/mirror.js) 让反射相机只看第 0、1 层，显示房间和土豆，同时避开第 2 层的第一人称手部。

**校园。** [assets.js](../public/school/assets.js) 按 `campus.json` 加载分区。[structure.js](../public/school/structure.js) 生成结构件，[bearing.js](../public/school/bearing.js) 定义各构件的游戏强度，[break.js](../public/school/break.js) 安排破坏和二次碰撞，[mass.js](../public/school/mass.js) 管理 cannon-es 刚体。主循环按 1/120 秒固定步长更新，每帧最多累积八步，避免慢帧后无限补算。这些规则仅用于游戏表现。

**摄影。** [play.js](../public/school/play.js) 暂停模拟，改用独立相机。Enter 从画布导出 PNG。按 B 写入书房相册时会转为长边最多 800 像素的 JPEG。相册最多保存 18 张，存储空间不足时仍可用 Enter 导出。

## 存储与测试

[相册](../src/album.js) 使用 `room33-selfies-v1`，校园个人纪录使用 `spud-personal-best-v1`，造型与配色使用 `room33-look-v1` 和 `room33-potato-color`。[音乐](../src/music.js) 使用 IndexedDB 数据库 `night-study-music`。检查存档时保持浏览器配置、主机和端口一致。

安装 Node 24 和桌面 Chrome 后，在工程根目录运行以下命令。

```sh
npm ci
npm run build
npm test
node tools/test-release.mjs baseline maps school-bench
```

- `npm run dev` 使用开发端口 5173。`npm run preview` 在 4173 预览构建结果。Windows 启动脚本使用 4208。
- `npm run test:r1` 执行完整回归。Playwright 使用独立浏览器上下文，测试服务默认在 4221 提供 dist，书籍测试另用 4197。
- maps 测试最后会故意阻断 `campus.json`，以验证加载失败后能否返回书房。确认日志有恢复成功提示且退出码为 0。其他网络错误仍需排查。测试结果保存在 `qa/`。
- 常规构建直接使用仓库中的运行模型。离线工具所需原始素材另见 [素材审查记录](../ASSET-REVIEW.md)。
