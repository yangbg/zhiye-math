#!/bin/sh
set -u
export PYTHONUTF8=1
here=$(CDPATH= cd -P "$(dirname "$0")" && pwd) || exit 1
fallback=''
for py in "${MATH_EXAM_PYTHON:-}" "$HOME/.math-exam-analysis/venv/bin/python" "${VIRTUAL_ENV:-/nonexistent}/bin/python" /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/Current/bin/python3 "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3" python3 python; do
    [ -n "$py" ] || continue
    command -v "$py" >/dev/null 2>&1 || continue
    "$py" -B "$here/runtime_env.py" "$@" 2>/dev/null
    case $? in
        0) exec "$py" -B "$here/exam.py" "$@" ;;
        2) [ -n "$fallback" ] || fallback=$py ;;
    esac
done
if [ -n "$fallback" ]; then exec "$fallback" -B "$here/exam.py" "$@"; fi
echo 'Python 3.11+ required. See README.md or set MATH_EXAM_PYTHON.' >&2
exit 1
