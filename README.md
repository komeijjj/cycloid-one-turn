# 摆线的一圈

一只轮子向右滚一圈。轮心和轮缘红点的起点与终点之间，水平距离相同。它们沿各自的轨迹分别走了多远？

[播放无声样片](reference/video/cycloid-100.mp4)　·　[题面](brief.md)　·　[课堂操作与复核](inputs/validation.md)　·　[21 项验收表](rubric.csv)　·　[来源和授权](SOURCES.md)

![R 为 100 时，整圈的摆线、轮心轨迹及读数](evidence/frame-300.png)

## 交付目录

| 用途 | 文件 | 检查方法 |
|---|---|---|
| 发题 | [原始需求](brief.md) 和 [输入素材](inputs/) | 可单独提供给解题人。含三档半径、轨迹推导、色标、分镜和核对卡。 |
| 投屏 | [网页入口](reference/index.html) 和 [本地服务](reference/server.mjs) | 按下文启动。拖动进度条、逐帧、变更半径或显隐答案。 |
| 脱机播放 | [默认成片](reference/video/cycloid-100.mp4) | 12 秒，960 × 540，30 fps，无声 H.264。仅看片无需开发环境。 |
| 复现 | [运动和绘制](reference/scene.mjs)、[交互](reference/app.mjs)、[视频编码](reference/encode.mjs) | 网页和视频由同一帧号、半径、显隐状态生成。 |
| 评分 | [逐项判定](rubric.csv)、[程序](tests/) 和 [证据](evidence/) | 按 B01–B09 逐行判断。证据缺失时先复验，不能仅凭总结判通过。 |

## 第一次运行

使用 [Node.js 24](https://nodejs.org/en/download) 及其附带的 npm。视频导出和视频校验还需要 [FFmpeg](https://ffmpeg.org/download.html)，选带有 libx264、showinfo 和 `-fps_mode` 的完整构建。本次在 Windows x64 上使用 Node.js 24.16.0、npm 11.13.0 和 FFmpeg 9.0.2。详见[环境记录](evidence/versions.txt)。

1. 将题包解压到新的可写目录。在含 `package.json` 的根目录打开终端。首次安装依赖需要网络，后续运行使用本地字体和代码。
2. 把 FFmpeg 的可执行文件目录加入 PATH，确认 `ffmpeg -version` 可用。也可只为当前终端设置环境变量 `FFMPEG_PATH` 指向可执行文件的完整路径。在 Windows PowerShell 下可写 `$env:FFMPEG_PATH = 'D:\Tools\ffmpeg\bin\ffmpeg.exe'`，路径须换成本机实际位置。
3. 执行下列命令。Windows 若限制 npm.ps1，可用 `npm.cmd` 代替 `npm`。没有打包编译步骤。网页直接运行 ES 模块，视频通过 FFmpeg 逐帧生成。

```sh
npm ci
npm test
npm run render
npm run verify
npm start
```

打开终端显示的本机地址，默认端口为 4173。端口被占用时，可设置环境变量 `PORT=0`，重新启动并使用终端分配的端口。服务仅监听本机回环地址。请勿用文件管理器直接打开 reference/index.html，模块和导出服务需要 HTTP 环境。结束时在服务所在终端按 Ctrl+C。

## 三分钟试讲

1. 保持 R = 100，先隐藏答案。点“起点”，请学生预测转过半圈后红点在轮心上方还是下方。
2. 点“半圈”，再按“上一帧”和“下一帧”，观察第 164、165 帧。显示答案后，最高点高度为 200，轮心走了约 314.16，红点已走了 400。
3. 点“整圈”。轮心走了 628.32，红点沿摆线走了 800，多走约 171.68。切换 R = 50 或 150，询问变化的是数值还是曲线形状。为让完整一圈始终可见，屏幕投影会自动换算。详见[推导](inputs/geometry.md)。
4. 直接拖动定位或用左右键逐帧。按钮有焦点时空格执行对应按钮，其余位置可用空格切换播放与暂停。切到其他标签时课件暂停。
5. 在任意帧点“导出 MP4”。课件按点击时的半径与答案状态从第 0 帧编码到 359 帧，进度停在当前帧。若浏览器未自动保存，请点击底部的下载链接。编码中请等待本次完成，再导出下一个版本。

## 验证与再生成

默认命令写入 `reference/video/cycloid-100.mp4`。在副本里运行以下命令可生成另一版并验证。末条命令刻意传错参数，应返回非零状态。重新生成会更新同名视频、测量表与关键图片，需要原文件时请先保留副本。

```sh
npm run render -- 150 --hidden
npm run verify -- 150 --hidden
npm run verify -- 150 --hidden --file reference/video/cycloid-100.mp4
```

| 复核对象 | 证据 |
|---|---|
| 环境和依赖 | [版本](evidence/versions.txt)、[干净安装](evidence/install.txt)、[依赖锁文件](package-lock.json) |
| 三种半径共 1,080 帧 | [几何、像素与错误输入测试](evidence/test.txt)、[每一帧的测量表](evidence/measurements.csv) |
| 视频生成与逐帧解码 | [默认输出](evidence/render.txt)、[默认验证](evidence/video.txt)、[隐藏版输出](evidence/render-hidden.txt)、[隐藏版验证](evidence/verify-hidden.txt) |
| 实际交互与下载内容 | [浏览器检查](evidence/browser.md)、[本地导出接口的实测与错配反例](evidence/export.txt) |
| 三个演示位置 | [起点](evidence/frame-030.png)、[最高点](evidence/frame-165.png)、[终点](evidence/frame-300.png)、[终点隐藏](evidence/frame-300-hidden.png) |

如需复验页面使用的导出接口，保持 `npm start` 在运行，另开终端执行以下命令。若使用动态端口，把 4173 换成控制台实际端口。测试会在当前目录写入两份对应的临时 MP4。

```sh
node tests/http.mjs http://127.0.0.1:4173
node tests/video.mjs 150 --hidden --file http-150-hidden.mp4
node tests/video.mjs 50 --file http-50.mp4
```

浏览器和离线编码器使用相同的运动与绘制逻辑。两者底层文字渲染可能略有差别。原始像素一致性在同一绘制环境下比较。MP4 有损压缩采用分区误差阈值，见[核对卡](inputs/validation.md)。
