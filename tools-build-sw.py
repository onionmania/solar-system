#!/usr/bin/env python3
"""sw.js 의 파일 목록(FILES)과 버전(VERSION)을 현재 폴더 내용으로 다시 만듭니다.
파일을 고치거나 더한 뒤 `python3 tools-build-sw.py` 를 실행하세요. 버전이 바뀌면 설치한 앱이 새 파일로 바뀝니다."""
import hashlib, os, re
skip = {'sw.js', 'README.md', 'tools-build-sw.py', '.gitignore'}
files = sorted(os.path.relpath(os.path.join(d, f)) for d, ds, fs in os.walk('.') if '.git' not in d for f in fs)
files = [f for f in files if f not in skip]
h = hashlib.sha1()
for f in files: h.update(f.encode()); h.update(open(f, 'rb').read())
s = open('sw.js').read()
s = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{h.hexdigest()[:10]}';", s)
s = re.sub(r"const FILES = \[.*?\];", "const FILES = " + repr(['./'] + files).replace("'", '"') + ";", s, flags=re.S)
open('sw.js', 'w').write(s); print(len(files), 'files', h.hexdigest()[:10])
