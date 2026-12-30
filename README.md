# 知页 · 数学思维画布

知页用 AI 把批改过的数学试卷做成一份可离线打开的交互画布。孩子可以沿着原卷上的笔迹找到第一处错误，先试着订正，再展开不同解法。

**[下载两页示例卷](./知页-数学思维练习卷-三段式诊断.html?raw=1)** · [查看原题 PDF](./demo/数学练习卷.pdf) · [安装分析技能](#安装知页)

[![示例卷第 1 题。红线从 24＋8＝32 连到错题分析卡，绿线连接算术法。](./assets/readme/canvas.png)](./assets/readme/canvas.png)

**两人共有 48 本书，小明比小红多 8 本。为什么不能把 8 本全加给小明？**

试着把卷上的答案代回去。小明拿 32 本，小红就只剩 16 本，两人相差 16 本。红卡会引导孩子再想一步。从每人 24 本开始，小红给小明 1 本，两人的差会变多少？

## 先用示例卷试一试

下载上方 HTML 文件，用浏览器打开即可。示例使用自制题目和模拟笔迹，共 2 页、4 道题、9 种解法。

1. **点原题，逐步审题。** 每点一次，橙色卡片就提示一条线索。试试第 3 题，读到花圃图时画布会切到第 2 页。
2. **看红卡，自己订正。** 第 1、2 题的红卡写明错在哪里、可能的薄弱点和改进建议。点底部「书写」，可以在卷上演算或添加草稿纸。
3. **点「查看学霸思维」，对照解法。** 第 1 题可以比较算术法、移多补少和方程法。拖动画布查看右侧卡片，或点全屏按钮逐个切换。

> 画布中的新增笔迹、便签和学习进度只在本次打开期间保留。刷新或关闭前，请截图保存。

## 安装知页

只想体验画布？直接打开上面的示例即可。要分析自己的试卷，请任选一种方式为 Agent 安装技能。

**方式一 · 执行命令**

在终端运行以下命令，按提示选择你的 Agent。

```bash
npx skills add yangbg/zhiye-math
```

**方式二 · 直接交给 Agent**

把下面这段话发给 Agent。

```text
请安装这个技能：https://github.com/yangbg/zhiye-math.git
安装后请检查运行环境和试卷转换依赖。
再告诉我怎样用一张试卷照片生成画布。
```

请使用支持读图和执行本地命令的 Agent。生成画布需要 Python 3.11 或更高版本。

## 把试卷发给 AI

安装后新开会话，附上 PDF、Word、JPG 或 PNG 试卷。建议先遮住姓名和学号，多页照片按页码命名。选一种最符合这次需求的方式。

| 想解决什么问题 | 画布会展示什么 |
| --- | --- |
| 整张卷子怎么讲？ | 逐题圈出关键条件，按从易到难的顺序连接不同解法。 |
| 孩子从哪一步开始错？ | 从原卷笔迹连到红卡，先分析错因，再展开正确解法。 |
| 口算、竖式小题太多？ | 每大题保留一张卡和连接线，只展开一道代表题。 |

把下面任意一段提示词和试卷一起发给 Agent。

**整卷讲解**

```text
请使用 math-exam-analysis 技能。
请把这份试卷做成离线 HTML 画布，保留原卷笔迹。
按四年级孩子读题的顺序圈出条件，先讲学过的方法。
有多种解法的应用题，请从易到难排列。看不清的地方单独列出。
```

**只讲错题**

```text
请使用 math-exam-analysis 技能。
请先独立解题，再核对孩子的作答，只精讲能确认的错题。
把第一处错误连到红卡，写清错在哪里、可能的薄弱点和改进建议。
红卡里先不放答案，让孩子自己改，再点开学霸思维看完整解法。
```

**小题分组，只讲一道**

```text
请使用 math-exam-analysis 技能。
这张计算卷按大题分组，每组一张卡，保留所有连接线。
只选一道最值得讲的题，分步演示怎么读题、简算和验算。
```

如果有数字被遮住，可以在原会话里补充一句。

```text
第 2 页第 5 题被挡住的数字是 36。请只更新这道题，生成新版画布，保留旧版。
```

生成后用浏览器打开 HTML 文件，断网也能查看。下次要分析新试卷，请把文件发给 Agent。

[了解错题分析规则](./workflows/diagnosis.md) · [查看分组讲解示例](./workflows/grouped.md)

<details>
<summary>手动安装、环境检测与故障排查</summary>

下载并解压仓库，把包含 SKILL.md 的文件夹命名为 math-exam-analysis，放入 Agent 的技能目录，然后新开会话。更新前请备份自定义文件。

## Windows 安装与检测

解压后在包含 SKILL.md 的文件夹打开 PowerShell。已安装 Python 3.11 或更高版本时先执行：

~~~powershell
powershell.exe -NoProfile -File .\scripts\run.ps1 doctor
~~~

启动器检查指定解释器、个人虚拟环境、当前虚拟环境、PATH 与常见安装目录。若执行策略限制脚本，可用 py -3 -B scripts/exam.py doctor。需要补充依赖时可创建独立环境：

~~~powershell
py -3 -m venv "$HOME\.math-exam-analysis\venv"
& "$HOME\.math-exam-analysis\venv\Scripts\python.exe" -m pip install -r scripts/requirements.txt
& "$HOME\.math-exam-analysis\venv\Scripts\python.exe" -B scripts/exam.py doctor
~~~

没有 py 时改用已安装的 Python 3.11+ 完整路径。Word 转换优先检测 LibreOffice，其次使用 Windows 桌面 Word 和 PowerShell。若本机策略禁止自动化，请先将文档导出为 PDF。

## macOS 安装与检测

在含 SKILL.md 的目录打开终端。支持 Apple Silicon 和 Intel 常见 Python 路径。通过 sh 启动，不依赖解压工具保留执行权限。

~~~sh
/bin/sh scripts/run.sh doctor
~~~

如需安装依赖，先用 python3 --version 确认版本至少为 3.11。必要时将 python3 替换为完整路径。

~~~sh
python3 -m venv "$HOME/.math-exam-analysis/venv"
"$HOME/.math-exam-analysis/venv/bin/python" -m pip install -r scripts/requirements.txt
/bin/sh scripts/run.sh doctor
~~~

需要导入 DOC 或 DOCX 时，将 LibreOffice.app 放在 /Applications 或 ~/Applications，首次启动完成后再尝试。无需把 soffice 加入 PATH。仅安装 Mac 版 Microsoft Word 时，请先手动导出 PDF。若中文字体替换导致换页，请从原电脑导出 PDF 保留排版。

## 检测结果与故障排查

doctor 显示系统、架构、解释器、各格式依赖与转换器。退出码 0 表示检测齐全，1 表示有缺项。转换器检测不实际启动应用。图片只需要 Pillow，PDF 还需要 pdfplumber，Word 还需要转换器。find 和 build 只使用标准库。文件必须可由Agent本地读取。

非标准安装可设置环境变量 MATH_EXAM_PYTHON 或 MATH_EXAM_SOFFICE 为可执行文件的绝对路径。前者优先尝试，缺包时继续寻找可用环境。桌面Agent需能继承该环境变量。建议使用独立虚拟环境，两端共用。

## 脚本示例

下列 RUN 在 Windows 代表 powershell.exe -NoProfile -File .\scripts\run.ps1，在 macOS 代表 /bin/sh scripts/run.sh。也可直接替换成 Python 3.11+ 解释器加 -B scripts/exam.py。工作目录应为空或尚未创建。

~~~text
RUN prepare "<工作目录>" "<试卷.pdf>"
RUN find "<工作目录>" "一共"
RUN build "<工作目录>" "<新文件.html>"
~~~

prepare 生成页面与空分析文件，find 辅助定位文字。由模型按 workflows/analyze.md 填写 analysis.json 后执行 build。输出不覆盖旧文件。桌面浏览器可离线查看。文件内含原卷笔迹，分享前检查隐私。

默认外观位于 assets/themes/default/style.css。新增主题可复制该目录并修改样式，再调整 scripts/exam.py 中的主题路径。首版没有主题选择器。模板和交互脚本分别位于 assets/templates 和 assets/runtime。

</details>
