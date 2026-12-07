"""Cache-bust a deployed copy: version every js/*.js module through the import map and the main.js script tag.

usage: python3 tools/stamp.py DEPLOY_DIR VERSION
Safari can otherwise reload a page with a mix of old cached modules after a crash.
"""
import json, pathlib, re, sys

root, ver = pathlib.Path(sys.argv[1]), sys.argv[2]
for html in [root / 'index.html', root / 'xmas.html', root / 'maple.html', root / 'tiktok.html', root / 'standup.html']:
  if not html.exists(): continue
  s = html.read_text()
  m = re.search(r'<script type="importmap">(.*?)</script>', s, re.S)
  imap = json.loads(m.group(1))
  for f in sorted((root / 'js').glob('*.js')):
      imap['imports'][f'./js/{f.name}'] = f'./js/{f.name}?v={ver}'
  s = s[:m.start(1)] + json.dumps(imap) + s[m.end(1):]
  s = re.sub(r'src="\./js/(main|standup)\.js(\?v=[^"]*)?"', lambda m: f'src="./js/{m.group(1)}.js?v={ver}"', s)
  html.write_text(s)
  print('stamped', html.name, ver, len(imap['imports']), 'entries')
