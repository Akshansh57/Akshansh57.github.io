# Akshansh's portfolio

Flask app + static frontend, published to GitHub Pages by GitHub Actions.

Run locally:

    pip install -r requirements.txt
    python app.py          # http://127.0.0.1:5000

Content lives in `data/portfolio.json`; images, videos and the résumé live in `media/`.
Every push to `main` runs `freeze.py` (which runs `app.py`) and publishes the result.
