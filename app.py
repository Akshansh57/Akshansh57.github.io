from pathlib import Path
from flask import Flask, send_from_directory, abort

BASE = Path(__file__).parent
app = Flask(__name__, static_folder=None)
PUBLIC_FOLDERS = {"style", "scripts", "media", "data"}


@app.route("/")
def home():
    return send_from_directory(BASE, "index.html")


@app.route("/<folder>/<path:filename>")
def assets(folder, filename):
    if folder not in PUBLIC_FOLDERS:
        abort(404)
    return send_from_directory(BASE / folder, filename)


if __name__ == "__main__":
    app.run(debug=True)
