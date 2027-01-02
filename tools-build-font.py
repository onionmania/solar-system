#!/usr/bin/env python3
"""화면에 쓰는 글자만 골라 Pretendard 글꼴을 작게 만듭니다 (필요: pip install fonttools brotli).
글을 크게 바꾼 뒤에는 `python3 tools-build-font.py 원본PretendardVariable.woff2` 를 다시 실행하세요.
쓴 글자 + 영문/숫자/기호 + 자주 쓰는 한글 2,350자가 들어가요."""
import sys, subprocess
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/PV.woff2'
text = ''.join(open(f, encoding='utf-8').read() for f in ('index.html', 'app.js', 'data.js', 'play.js', 'play-data.js', 'acts.js', 'galaxy.js', 'craft.js', 'home.js', 'relief.js', 'acts2.js', 'acts3.js', 'acts4.js', 'acts5.js', 'city.js', 'sky-data.js', 'galaxy-data.js'))
ks = bytes(range(0xb0, 0xc9)) # KS X 1001 한글 영역
chars = set(text) | {chr(c) for c in range(0x20, 0x7f)} | set('·…—–‘’“”→←↑↓×°′″')
for a in range(0xb0, 0xc9):
    for b in range(0xa1, 0xff):
        try: chars.add(bytes([a, b]).decode('euc-kr'))
        except UnicodeDecodeError: pass
open('/tmp/chars.txt', 'w', encoding='utf-8').write(''.join(sorted(chars)))
subprocess.run(['pyftsubset', src, '--text-file=/tmp/chars.txt', '--flavor=woff2', '--layout-features=kern,liga,locl', '--output-file=lib/fonts/Pretendard-subset.woff2'], check=True)
print(len(chars), 'chars')
