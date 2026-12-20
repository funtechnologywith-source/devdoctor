"""Compare each candidate against GitHub's rendering of the same revision."""
import json, re, subprocess
from pathlib import Path
from urllib.parse import unquote

here = Path(__file__).resolve().parent
pins = json.loads((here / 'pins.json').read_text())
for result in json.loads((here / 'rows.json').read_text()):
    if not result['hits']:
        continue
    repo = result['repo']
    html = subprocess.check_output(['gh','api','repos/'+repo+'/readme?ref='+pins[repo],'-H','Accept: application/vnd.github.html+json']).decode()
    assert '<' in html and 'user-content-' in html
    ids = {s.removeprefix('user-content-') for s in re.findall(r'(?:id|name)="([^"]+)"',html)}
    print(repo, len(ids), 'targets')
    for hit in result['hits']:
        anchor = unquote(hit['anchor'][1:])
        print(hit['line'],anchor,'found' if anchor in ids else 'absent')
