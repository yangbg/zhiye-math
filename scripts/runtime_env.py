"""Shared environment checks. Import no optional packages for build/find."""
import os
import platform
import shutil
import sys
from pathlib import Path

def converter():
    system = platform.system()
    paths = [os.getenv("MATH_EXAM_SOFFICE"), shutil.which("soffice")]
    if system == "Darwin":
        for base in (Path("/Applications"), Path.home() / "Applications"):
            paths.append(base / "LibreOffice.app/Contents/MacOS/soffice")
        paths.extend(("/opt/homebrew/bin/soffice", "/usr/local/bin/soffice"))
    elif system == "Windows":
        for key in ("ProgramW6432", "ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
            if os.getenv(key):
                base = Path(os.environ[key])
                if key == "LOCALAPPDATA":
                    base /= "Programs"
                paths.append(base / "LibreOffice/program/soffice.exe")
    for path in paths:
        if path and Path(path).is_file() and os.access(path, os.X_OK):
            return "LibreOffice", str(Path(path).absolute())
    if system == "Windows" and shutil.which("powershell.exe"):
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_CLASSES_ROOT, "Word.Application"):
                return "Word", shutil.which("powershell.exe")
        except (ImportError, OSError):
            pass
    return None, None

def packages(pdf):
    names = [("PIL", "Pillow", (10, 2))]
    if pdf:
        names.append(("pdfplumber", "pdfplumber", (0, 11)))
    for module, name, minimum in names:
        try:
            lib = __import__(module)
            if module == "PIL":
                from PIL import Image, ImageOps
            if tuple(map(int, lib.__version__.split(".")[:2])) >= minimum:
                continue
        except (ImportError, OSError, ValueError, AttributeError):
            pass
        yield name + ">=" + ".".join(map(str, minimum))

def probe(args):
    if sys.version_info < (3, 11):
        return 1
    cmd = args[0] if args else "doctor"
    if cmd in ("prepare", "doctor"):
        pdf = cmd == "doctor" or any(Path(f).suffix.lower() in (".pdf", ".doc", ".docx") for f in args[2:])
        if list(packages(pdf)):
            return 2
    return 0

def doctor():
    print(platform.system(), platform.machine(), sys.executable, platform.python_version())
    missing = list(packages(True))
    print("JPG / PNG:", "缺少 Pillow" if any(x.startswith("Pillow") for x in missing) else "OK")
    print("PDF:", ", ".join(missing) if missing else "OK")
    name, binary = converter()
    print("Word 转 PDF:", name or "未检测到转换器，可先导出 PDF", binary or "")
    print("重新打包 / 坐标查询: OK")
    if missing:
        print("请在所选环境安装", *missing)
    return 1 if missing or not name else 0

if __name__ == "__main__":
    sys.exit(probe(sys.argv[1:]))
