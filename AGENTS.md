# PotatoWorld 开发约定

- 运行环境为 Node.js 24、桌面 Chrome 和 WebGL2。项目根目录运行 npm ci、npm run build 和 npm run preview。Windows 本地启动脚本在构建后可用，使用 4208 端口。
- 书房使用 npm 中的 Three.js，校园模块和 Basis 解码器由 tools/sync-three.mjs 同步。修改源文件后重建，勿直接修改 dist。
- 保留书房及校园的交互、日系手绘风格和存档兼容性。不得提交测试截图、日志、浏览器资料或原始美术工程。自动化使用独立浏览器。
- npm test 执行基础检查，npm run test:r1 跑完整回归，结果位于 qa。改动须易于复现，保持接口直白、依赖明确。
- asset-tools 是可选离线工具。常规运行不需要它。重新处理模型前备份 public/models，原始素材和依赖说明见 ASSET-REVIEW.md。第三方素材的授权范围需单独核实。
