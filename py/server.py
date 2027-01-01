import hashlib
import hmac
import os
import time
from pathlib import Path

from dotenv import load_dotenv

from flask import (
    Flask,
    jsonify,
    request,
    send_from_directory
)

from flask_cors import CORS

from converter import (
    download_video
)


BASE_DIR = (
    Path(__file__)
    .resolve()
    .parent
)

ROOT_DIR = (
    BASE_DIR.parent
)

DIST_DIR = (
    BASE_DIR /
    "dist"
)


load_dotenv(
    ROOT_DIR /
    ".env.local"
)


app = Flask(
    __name__
)


CORS(
    app,
    resources={
        r"/*": {
            "origins": "*"
        }
    }
)


@app.get("/")
def root():
    return jsonify({
        "status":
            True,

        "service":
            "spydr-media",

        "port":
            int(
                os.environ.get(
                    "MEDIA_PORT",
                    "5050"
                )
            )
    })


@app.get("/health")
def health():
    return jsonify({
        "status":
            True,

        "service":
            "spydr-media"
    })


def sign(filename, expires):
    key = os.environ.get("ACCESS_KEY", "").encode()
    return hmac.new(key, f"{filename}:{expires}".encode(), hashlib.sha256).hexdigest()


@app.get("/api")
def api_video():

    key = os.environ.get("ACCESS_KEY", "")
    sent = request.headers.get("X-Spydr-Key", "")
    if not key or not hmac.compare_digest(sent.encode(), key.encode()):
        return jsonify(status=False, error="Wrong or missing passcode."), 401

    video_id = (
        request.args
        .get(
            "vid",
            ""
        )
        .strip()
    )


    result = (
        download_video(
            video_id
        )
    )


    if result.get(
        "status"
    ):
        expires = int(time.time()) + 6 * 3600
        name = f"{video_id}.mp4"
        result["url"] += f"?e={expires}&s={sign(name, expires)}"
        return jsonify(
            result
        ), 200


    return jsonify(
        result
    ), 400


@app.get("/media/<path:filename>")
def media(
    filename
):
    expires = request.args.get("e", "")
    ok = (os.environ.get("ACCESS_KEY") and expires.isdigit()
          and int(expires) > time.time()
          and hmac.compare_digest(request.args.get("s", "").encode(),
                                  sign(filename, expires).encode()))
    if not ok:
        return jsonify(status=False, error="Link expired."), 403

    return send_from_directory(
        DIST_DIR,
        filename,
        conditional=True
    )


if __name__ == "__main__":

    port = int(
        os.environ.get(
            "MEDIA_PORT",
            "5050"
        )
    )


    app.run(
        host="127.0.0.1",
        port=port,
        debug=False
    )
