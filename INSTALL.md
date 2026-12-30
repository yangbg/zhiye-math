# 安装与环境检测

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
