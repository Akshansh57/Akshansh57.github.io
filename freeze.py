"""Runs the Flask app (app.py) and saves its output as a static site in ./dist.
GitHub Actions runs this on every push, then publishes ./dist to GitHub Pages.
You can also run it locally:  python freeze.py
"""
import shutil
from pathlib import Path
from app import app, BASE, PUBLIC_FOLDERS

DIST = BASE / "dist"

if DIST.exists():
    shutil.rmtree(DIST, ignore_errors=True)
DIST.mkdir()

# 1. Ask the Flask app for the home page and save it
with app.test_client() as client:
    response = client.get("/")
    assert response.status_code == 200, "Flask did not return the home page"
    (DIST / "index.html").write_bytes(response.data)

# 2. Copy the public folders (what app.py serves at /style, /scripts, /media, /data)
for folder in PUBLIC_FOLDERS:
    if (BASE / folder).is_dir():
        shutil.copytree(BASE / folder, DIST / folder, copy_function=shutil.copyfile)

(DIST / ".nojekyll").touch()
print(f"Static site written to {DIST}")
