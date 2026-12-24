# PotatoWorld 素材审查 · G1

**本地候选副本，仍有素材待核实。** 当前保留完整运行效果。此表记录来源证据，未给项目整体指定开源许可证，不能把第三方程序的 MIT 许可套用到图片、录音或模型。GitHub 源码与 Pages 成品都会提供可下载资源，发布前需同时核查两处。

## 运行库

|范围|已有证据与保留位置|
|---|---|
|Three.js r188 与附加模块|MIT，public/school/vendor/LICENSE。由 package-lock.json 锁定，构建自动同步|
|cannon-es|随附 MIT 声明在 public/school/vendor/CANNON-LICENSE。未从文件确认准确版本|
|MeshoptDecoder|r188 解码器头部标明 MIT 与作者，public/licenses/meshoptimizer.txt|
|Basis Universal|public/basis/README.md 标明 Apache-2.0，保留 public/licenses/Apache-2.0.txt 和来源索引 NOTICE.txt|

主工程及离线工具分别使用锁文件。开发依赖不随源码提供安装目录。asset-tools 的锁文件中 buildcheck、cpu-features 缺少 license 字段，另有多种 LGPL 相关条目。如另行分发离线工具二进制，需要单独核查。

## 音频


|文件|来源或缺口|发布前处理|
|---|---|---|
|dragon.wav|未找到原始链接与许可|补授权证明或换为原创音效|
|yeah.wav|记录为 Microsoft Zira 本地合成|核实生成时条款是否允许分发该音频，或用原创录音替换|

## 待核实的视觉内容

|涉及文件|排查结果和下一步|
|---|---|
|public/models/room33.bin、decor.bin|压缩 GLB 内分别有 87、12 张图片。含书封、海报、网络梗图及装饰模型。主模型内的 Me 与 ChatGPT 海报为网络图。保留原外观，发布前按来源核实贴图和模型，必要时替换并重新导出。仅删除外部图片不会移除内嵌图片|
|public/reading/catalog.json、book_003/、background.jpg、night.jpg|含书籍介绍、封面、书脊、封底与背景插图。核实图文来源，必要时改用自绘封面和自撰介绍|
|public/models/dog.mp4、public/reading/book_003/background.mp4|两段视频缺少公开分发依据，核查画面与音轨或更换|
|public/models/dragon.bin、dragon.jpg、dragon.ktx2|模型标记 Tripo，角色造型和纹理需要单独确认。未收录离线原始模型|
|public/models/potato.bin、public/school/potato.glb|保留 Tripo 的 AIGC 来源标记及生成编号。核对生成当时的订阅、输入素材授权和模型分发范围。[平台说明](https://www.tripo3d.ai/help/privacy-policy/how-to-use-tripo-models-commercially)|
|public/school/campus.json、campus-*.bin|自制校园，非真实学校复刻。确认是否混用了外部建筑或植被资产，保留来源记录|
|public/mac/、public/window.svg|含项目截图及图标，核查其中可辨识的第三方图案与原素材|

## 本地复核

在工程根目录用 Node 24 运行 npm ci 和 npm run build，再用 npm run preview。Windows 可在构建后双击启动网站.cmd。测试用 npm run test:r1。主工程使用现成压缩模型即可运行。

asset-tools 为可选离线工具。先备份 public/models，另行准备有权使用的原件。于 asset-tools 目录执行 npm ci，将 room33.glb、potato.glb、dragon.glb 放入该目录的 sources/models 后运行 node optimize.mjs。tiers.mjs 另需 asset-tools/sources/dragon.bin，在工程根目录运行 node asset-tools/tiers.mjs。两个脚本都会写入运行资源，常规构建不执行。原件、临时文件及输出中间件不纳入仓库。
