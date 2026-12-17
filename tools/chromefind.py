"""Findet Chrome/Chromium für die Headless-Tests – unter Windows, macOS und Linux.
Eigener Pfad: Umgebungsvariable CHROME setzen. Unter Linux/macOS wird zusätzlich --no-sandbox gebraucht (z. B. in Containern)."""
import os, shutil, pathlib


def find_chrome():
    c = os.environ.get('CHROME')
    if c:
        return c
    for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe',
              r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
              '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
              '/Applications/Chromium.app/Contents/MacOS/Chromium']:
        if os.path.exists(p):
            return p
    for n in ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome']:
        w = shutil.which(n)
        if w:
            return w
    raise SystemExit('Chrome/Chromium nicht gefunden - Pfad in der Umgebungsvariable CHROME angeben')


def extra_flags():
    return [] if os.name == 'nt' else ['--no-sandbox', '--disable-dev-shm-usage']


def file_url(path):
    return pathlib.Path(os.path.abspath(path)).as_uri()
