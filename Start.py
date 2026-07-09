#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Start.py - Trinh khoi dong TU DONG cho app AI Live (ChatterBots / English Teacher).

Chuc nang:
  * Tu dong kiem tra Node.js / npm.
  * Tu dong cai dependencies (npm install) neu chua co node_modules.
  * Tu dong chay server dev (npm run dev) tren cong 3000.
  * Tu dong CHO server san sang roi MO link tren trinh duyet.
  * In log dang Rich Text (mau sac) cho de theo doi.

Cach dung:
    python Start.py
    (hoac: python3 Start.py)

Nhan Ctrl + C de dung server.
"""

import os
import sys
import time
import socket
import shutil
import threading
import subprocess
import webbrowser

HOST = "localhost"
PORT = 3000
URL = "http://%s:%d" % (HOST, PORT)
ROOT = os.path.dirname(os.path.abspath(__file__))


# ----------------------------- Rich Text (ANSI) -----------------------------
class C:
    RESET = "\033[0m"
    BOLD = "\033[1m"
    DIM = "\033[2m"
    RED = "\033[91m"
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    MAGENTA = "\033[95m"
    CYAN = "\033[96m"
    WHITE = "\033[97m"


def _enable_windows_ansi():
    """Kich hoat mau ANSI tren Windows 10+ terminal."""
    if os.name == "nt":
        os.system("")
        try:
            import ctypes

            kernel32 = ctypes.windll.kernel32
            # ENABLE_VIRTUAL_TERMINAL_PROCESSING = 0x0004 | default flags
            kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)
        except Exception:
            pass


def log(msg, color=C.WHITE, icon="*"):
    prefix = (icon + " ") if icon else ""
    print("%s%s%s%s" % (color, prefix, msg, C.RESET), flush=True)


def banner():
    bar = "=" * 56
    print()
    print("%s%s%s%s" % (C.CYAN, C.BOLD, bar, C.RESET), flush=True)
    log("  AI LIVE TEACHER  -  AUTO START", C.MAGENTA + C.BOLD, icon="")
    log("  Tu dong cai dat -> chay server -> mo trinh duyet", C.DIM, icon="")
    print("%s%s%s%s" % (C.CYAN, C.BOLD, bar, C.RESET), flush=True)
    print()


# ----------------------------- Helpers -----------------------------
def find_npm():
    """Tim npm (ho tro ca npm.cmd tren Windows)."""
    return shutil.which("npm") or shutil.which("npm.cmd")


def deps_ok():
    """Kiem tra 'next' da THUC SU duoc cai chua (khong chi la thu muc node_modules ton tai)."""
    next_pkg = os.path.join(ROOT, "node_modules", "next", "package.json")
    bin_name = "next.cmd" if os.name == "nt" else "next"
    next_bin = os.path.join(ROOT, "node_modules", ".bin", bin_name)
    return os.path.isfile(next_pkg) and os.path.exists(next_bin)


def run_npm_install(npm):
    result = subprocess.run([npm, "install"], cwd=ROOT)
    if result.returncode != 0:
        log("npm install THAT BAI. Hay kiem tra ket noi mang roi thu lai.", C.RED, icon="[X]")
        sys.exit(1)


def ensure_deps(npm):
    if deps_ok():
        log("Dependencies da san sang.", C.GREEN, icon="[OK]")
        return
    if os.path.isdir(os.path.join(ROOT, "node_modules")):
        log("node_modules co nhung THIEU 'next' -> dang cai lai cho day du...", C.YELLOW, icon="[..]")
    else:
        log("Chua co node_modules -> dang cai dat lan dau (npm install)...", C.YELLOW, icon="[..]")
    run_npm_install(npm)
    if not deps_ok():
        log("Van chua thay 'next' sau khi cai. Hay xoa thu muc node_modules roi chay lai Start.py.", C.RED, icon="[X]")
        sys.exit(1)
    log("Cai dat xong!", C.GREEN, icon="[OK]")


def is_server_up(host, port):
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(1)
    try:
        return s.connect_ex((host, port)) == 0
    finally:
        s.close()


def wait_for_server(timeout=180):
    start = time.time()
    while time.time() - start < timeout:
        if is_server_up(HOST, PORT):
            return True
        time.sleep(0.6)
    return False


def open_browser_when_ready():
    log("Dang cho server tai %s ..." % URL, C.YELLOW, icon="[..]")
    if wait_for_server():
        log("Server da san sang! Dang mo trinh duyet: %s" % URL, C.GREEN, icon="[OK]")
        try:
            webbrowser.open(URL)
        except Exception as exc:
            log("Khong the tu mo trinh duyet: %s" % exc, C.RED, icon="[X]")
            log("Hay mo thu cong: %s" % URL, C.YELLOW, icon="->")
    else:
        log("Server khoi dong qua lau. Hay mo thu cong: %s" % URL, C.RED, icon="[X]")


# ----------------------------- Main -----------------------------
def main():
    _enable_windows_ansi()
    banner()

    npm = find_npm()
    if not npm:
        log("Khong tim thay Node.js / npm.", C.RED, icon="[X]")
        log("Cai Node.js tai https://nodejs.org roi chay lai Start.py", C.YELLOW, icon="->")
        sys.exit(1)
    log("Dung npm: %s" % npm, C.DIM, icon="")

    ensure_deps(npm)

    log("Khoi dong server dev (npm run dev)...", C.BLUE + C.BOLD, icon=">>")
    log("Link app: %s" % URL, C.CYAN, icon="->")
    log("Nhan Ctrl + C de dung.", C.DIM, icon="")
    print()

    # Chay opener o thread nen: khi server len la tu dong mo trinh duyet.
    threading.Thread(target=open_browser_when_ready, daemon=True).start()

    proc = None
    try:
        proc = subprocess.Popen([npm, "run", "dev"], cwd=ROOT)
        proc.wait()
    except KeyboardInterrupt:
        log("\nDang dung server... Tam biet!", C.MAGENTA + C.BOLD, icon="")
    finally:
        if proc and proc.poll() is None:
            try:
                proc.terminate()
            except Exception:
                pass


if __name__ == "__main__":
    main()
