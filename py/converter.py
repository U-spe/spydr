
import json
import os
import re
import shutil
import threading
import time
from pathlib import Path

import yt_dlp
print("SPYDR YT-DLP VERSION:", yt_dlp.version.__version__)


BASE_DIR = Path(__file__).resolve().parent
DIST_DIR = BASE_DIR / "dist"
LOG_DIR = BASE_DIR / "logs"

DIST_DIR.mkdir(parents=True, exist_ok=True)
LOG_DIR.mkdir(parents=True, exist_ok=True)

VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")

MAX_SECONDS = int(os.environ.get("MAX_MINUTES", "30")) * 60
MAX_CACHE = float(os.environ.get("MAX_CACHE_GB", "5")) * 1e9
_locks = {}


def too_long(info, *, incomplete):
    if info.get("is_live"):
        return "Live streams are not supported."
    if (info.get("duration") or 0) > MAX_SECONDS:
        return "Video is too long."


def prune(keep):
    files = sorted(DIST_DIR.glob("*.mp4"), key=lambda p: p.stat().st_mtime)
    total = sum(p.stat().st_size for p in files)
    for path in files:
        if total > MAX_CACHE and path != keep:
            total -= path.stat().st_size
            path.unlink(missing_ok=True)


def get_server_url():
    return os.environ.get(
        "YT_MEDIA_SERVER_URL",
        "http://127.0.0.1:5050",
    ).rstrip("/")


def valid_video_id(video_id):
    return bool(
        VIDEO_ID_RE.fullmatch(str(video_id or ""))
    )


def get_video_path(video_id):
    return DIST_DIR / f"{video_id}.mp4"


def public_video_url(video_id):
    return f"{get_server_url()}/media/{video_id}.mp4"


def log_event(data):
    event = {
        "timestamp": int(time.time()),
        **data,
    }

    path = LOG_DIR / "events.jsonl"

    with path.open("a", encoding="utf-8") as handle:
        handle.write(
            json.dumps(event, ensure_ascii=False) + "\n"
        )


def download_video(video_id):
    with _locks.setdefault(video_id, threading.Lock()):
        return _download(video_id)


def _download(video_id):
    if not valid_video_id(video_id):
        return {
            "status": False,
            "error": "Invalid video ID.",
        }

    destination = get_video_path(video_id)

    if destination.exists():
        return {
            "status": True,
            "cached": True,
            "url": public_video_url(video_id),
        }

    source_url = (
        f"https://www.youtube.com/watch?v={video_id}"
    )

    options = {
        "format": (
            "bv*[vcodec^=avc1][height<=720]+ba[acodec^=mp4a]"
            "/b[ext=mp4][height<=720]"
        ),
        "concurrent_fragment_downloads": 8,
        "postprocessor_args": {"merger": ["-movflags", "+faststart"]},
        "match_filter": too_long,
        "merge_output_format": "mp4",
        "outtmpl": str(DIST_DIR / "%(id)s.%(ext)s"),
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "overwrites": False,
    }

    try:
        # Optional cookies for YouTube's bot check. Work on a copy: yt-dlp rewrites the file.
        cookies = os.environ.get("YT_COOKIES_FILE", "")
        if cookies and os.path.isfile(cookies):
            shutil.copyfile(cookies, "/tmp/yt-cookies.txt")
            options["cookiefile"] = "/tmp/yt-cookies.txt"

        with yt_dlp.YoutubeDL(options) as ydl:
            info = ydl.extract_info(
                source_url,
                download=True,
            )

        if not destination.exists():
            candidate = next(
                (
                    path
                    for path in DIST_DIR.glob(f"{video_id}.*")
                    if path.suffix.lower() == ".mp4"
                ),
                None,
            )

            if candidate and candidate != destination:
                candidate.replace(destination)

        if not destination.exists():
            return {
                "status": False,
                "error": "MP4 output was not created.",
            }

        prune(destination)
        size = destination.stat().st_size

        result = {
            "status": True,
            "cached": False,
            "url": public_video_url(video_id),
            "video_id": video_id,
            "title": info.get("title"),
            "uploader": info.get("uploader"),
            "duration": info.get("duration"),
            "thumbnail": info.get("thumbnail"),
            "size": size,
            "format": "mp4",
        }

        log_event({
            "video_id": video_id,
            "event": "prepared",
            "size": size,
            "title": info.get("title"),
        })

        return result

    except Exception as error:
        print("Converter error:", error)

        log_event({
            "video_id": video_id,
            "event": "error",
            "error": str(error),
        })

        return {
            "status": False,
            "error": str(error),
        }
