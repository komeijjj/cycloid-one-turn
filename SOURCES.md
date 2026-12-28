# 素材来源与使用授权

## 本题原创部分

《摆线的一圈》按数学课堂投屏、提问和离线复习的需求设计，使用 AI 辅助进行题面编写、数学推导、视觉设计、程序开发与测试。题面中的课堂情境属于教学设计。半径和时间线是为本题选定的演示参数。画面中的轮子、红点、轨迹、刻度及图形由代码实时构造。视频无音轨，无需购买图片、音乐、配音或实拍素材。

| 材料 | 产生方式 |
|---|---|
| `brief.md`、`inputs/` | 原创教学情境、参数、色标、分镜、课堂旁注、核对卡及数学说明。几何推导依据无滑动关系和三角恒等式。 |
| `reference/index.html`、`reference/style.css`、`reference/app.mjs`、`reference/server.mjs` | 本题的界面、交互、播放控制及本地服务代码。 |
| `reference/scene.mjs`、`reference/encode.mjs` | 按帧计算运动、绘制画面并将像素送入编码器的代码。 |
| `reference/video/`、`evidence/` | 本题代码生成的动画、关键帧和测量结果，以及复核材料。字体字形依下述字体许可使用。 |
| `tests/`、`rubric.csv`、项目说明 | 针对当前参数与表现形式编写的测试、验收规则和使用文档。 |

在交付方有权授权的范围内，允许接收方复制和使用上述原创部分，用于内部分析、AI 模型训练与评测、验证生成结果、改写加工、拆分及改编造题。该许可包括为这些用途进行格式转换、标注和制作衍生版本。基础数学关系与通用算法无需依赖本题的原创授权。第三方字体、库和工具按各自许可使用，交付方不对其主张所有权，也不以本说明改变其许可。

## 第三方材料与工具

| 项目 | 来源与用途 | 许可与分发方式 |
|---|---|---|
| Noto Sans SC | [Google Fonts 字体源文件](https://github.com/google/fonts/tree/main/ofl/notosanssc)。使用 fontTools 从可变字库提取 400、700 两个字重，再按所需字符裁剪字形。 | 随包的 `reference/fonts/NotoSansSC-Regular.ttf` 和 `reference/fonts/NotoSansSC-Bold.ttf` 为修改版字体，按 SIL Open Font License 1.1 提供。版权声明、保留字体名称及许可全文见 [OFL.txt](reference/fonts/OFL.txt)。分发字体时应一并保留。 |
| @napi-rs/canvas 1.2.1 | [npm 发布页](https://www.npmjs.com/package/@napi-rs/canvas/v/1.2.1)。在 Node.js 下生成画布像素，用于离线编码和复验。 | 项目使用 MIT 许可，见 [canvas.txt](reference/licenses/canvas.txt)。[依赖锁文件](package-lock.json) 锁定安装版本及完整性信息，使用 `npm ci` 安装。平台相关依赖按各自的随附许可使用。 |
| Node.js 24 与 npm | [Node.js](https://nodejs.org/) 提供运行环境，npm 用于安装依赖与执行脚本。 | 由使用者安装，题包不分发运行时或包管理器。 |
| FFmpeg 与 libx264 | [FFmpeg](https://ffmpeg.org/) 用于视频编码、解码和抽帧。导出时需使用支持 [libx264](https://www.videolan.org/developers/x264.html) 的构建。 | 通过外部命令调用。题包不分发 FFmpeg 或 libx264 的可执行文件和库。具体构建的许可请查其发行说明。 |
| fontTools | [fontTools 项目](https://github.com/fonttools/fonttools)。仅在准备字体时使用。 | 不随题包分发，播放、导出和复验无需安装。 |

字体已裁剪。若改写字幕后遇到缺字，应从上述字库重新生成包含所需字符的字体，并保留字体许可。使用说明与程序复现步骤见项目根目录的 [README.md](README.md)。生成示例视频所用的 Node.js、npm 和 FFmpeg 版本见 [环境记录](evidence/versions.txt)。
