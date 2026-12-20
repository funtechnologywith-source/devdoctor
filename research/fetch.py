"""Fetch public README snapshots with gh. Never check out or run repository code."""
import base64, json, subprocess, time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

here = Path(__file__).resolve().parent
cache = here / '.snapshots'
cache.mkdir(exist_ok=True)
pins = json.loads((here / 'pins.json').read_text()) if (here / 'pins.json').exists() else {}

def api(route):
    return subprocess.check_output(['gh', 'api', 'repos/' + route], timeout=45)

def fetch(repo):
    out = cache / (repo.replace('/', '_') + '.json')
    if out.exists() and (repo not in pins or pins[repo] == json.loads(out.read_text())['sha']):
        return
    try:
        sha = pins.get(repo) or json.loads(api(repo + '/commits/HEAD'))['sha']
        doc = json.loads(api(repo + '/readme?ref=' + sha))
        text = base64.b64decode(doc['content']).decode('utf-8-sig')
        assert text and doc['path'].lower().endswith(('.md','.markdown'))
        out.write_text(json.dumps(dict(repo=repo, sha=sha, file=doc['path'], text=text)), encoding='utf8')
    except Exception as e:
        print(repo, e, flush=True)
    time.sleep(.3)

with ThreadPoolExecutor(3) as pool:
    list(pool.map(fetch, (here / 'repos.txt').read_text().split()))
