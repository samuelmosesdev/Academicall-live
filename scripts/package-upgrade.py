#!/usr/bin/env python3
"""Create a source-only handoff from tracked files, without local build state."""
import argparse
import subprocess
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--output', default='artifacts/Academicall-upgraded.zip')
args = parser.parse_args()
output = root / args.output
output.parent.mkdir(parents=True, exist_ok=True)
files = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0')
excluded = {'.git', 'node_modules', 'dist', 'dist-api', 'build', '.gradle', '.firebase', '.wrangler', '.cache', 'artifacts', 'evidence'}
count = 0
with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    for item in files:
        if not item:
            continue
        path = Path(item)
        if path.parts[0] == 'Academicall-api' or excluded.intersection(path.parts):
            continue
        if path.name.startswith('.env') and path.name != '.env.example':
            continue
        if path.name in {'local.properties', '.DS_Store'} or path.suffix in {'.apk', '.aab', '.log', '.jks', '.keystore'}:
            continue
        if not (root / path).is_file():
            continue
        archive.write(root / path, 'Academicall-upgraded/' + item)
        count += 1
    commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root).decode().strip()
    archive.writestr('Academicall-upgraded/DELIVERY.txt', f'Commit: {commit}\nUpgraded API: backend/\nSetup and validation: UPGRADE.md\nGenerated bundles, dependencies and secrets are excluded.\n')
with zipfile.ZipFile(output) as archive:
    bad = archive.testzip()
    if bad:
        raise SystemExit(f'Archive failed integrity check: {bad}')
print(f'{output}\n{count} source files; {output.stat().st_size:,} bytes')
