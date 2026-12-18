#!/usr/bin/env python3
"""Ask Gemini to watch a YouTube video and stream back its answer.

Used by Max to watch the channel's Shorts. It differs from the watch
skill's Gemini engine in two ways that matter in cloud sessions:
  * it uses the standard generateContent API with the YouTube URL as
    file data (fast, no "agentic" processing), and
  * it streams the reply (server-sent events), so the connection never
    sits silent long enough for a proxy to drop it.

The key is read from GEMINI_API_KEY or ~/.config/watch/.env and is only
ever sent as a request header; it is never printed.

Usage:
  python3 gemini_watch.py URL [--question TEXT | --question-file FILE]
                              [--model NAME ...] [--out FILE]
Several --model values are tried in order when one is overloaded (503/429).
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

API = 'https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse'
CONFIG = Path.home() / '.config' / 'watch' / '.env'
DEFAULT_MODELS = ['gemini-3.7-flash', 'gemini-3.8-flash', 'gemini-flash-latest']
DEFAULT_QUESTION = ('Describe this video in chronological order with MM:SS timestamps: what is on screen '
                    '(images, on-screen text, captions) and the full voiceover, word for word.')


def load_key() -> str:
    key = os.environ.get('GEMINI_API_KEY', '').strip()
    if not key and CONFIG.exists():
        for line in CONFIG.read_text(encoding='utf-8-sig').splitlines():
            if line.strip().startswith('GEMINI_API_KEY='):
                key = line.split('=', 1)[1].strip().strip('"').strip("'")
    if not key:
        sys.exit('No GEMINI_API_KEY found (environment or ~/.config/watch/.env).')
    return key


def ask(url: str, question: str, model: str, key: str, timeout: float) -> str:
    body = {
        'contents': [{'parts': [{'file_data': {'file_uri': url, 'mime_type': 'video/*'}},
                                {'text': question}]}],
    }
    request = Request(API.format(model=model), data=json.dumps(body).encode('utf-8'), method='POST',
                      headers={'x-goog-api-key': key, 'Content-Type': 'application/json'})
    chunks: list[str] = []
    with urlopen(request, timeout=timeout) as response:
        for raw in response:
            line = raw.decode('utf-8', errors='replace').strip()
            if not line.startswith('data:'):
                continue
            event = json.loads(line[5:])
            for cand in event.get('candidates', []):
                for part in cand.get('content', {}).get('parts', []):
                    if part.get('text') and not part.get('thought'):
                        chunks.append(part['text'])
                        print('.', end='', file=sys.stderr, flush=True)
    print(file=sys.stderr)
    return ''.join(chunks).strip()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('url')
    parser.add_argument('--question')
    parser.add_argument('--question-file')
    parser.add_argument('--model', action='append', dest='models')
    parser.add_argument('--out')
    parser.add_argument('--timeout', type=float, default=120.0, help='seconds of silence before giving up')
    parser.add_argument('--retries', type=int, default=2, help='rounds through the model list')
    args = parser.parse_args()

    question = args.question or (Path(args.question_file).read_text(encoding='utf-8') if args.question_file
                                 else DEFAULT_QUESTION)
    key = load_key()
    models = args.models or DEFAULT_MODELS
    errors = []
    for round_no in range(args.retries):
        for model in models:
            print(f'[gemini_watch] {model} watching {args.url}', file=sys.stderr)
            try:
                text = ask(args.url, question, model, key, args.timeout)
            except HTTPError as exc:
                detail = exc.read().decode('utf-8', errors='replace')[:300].replace(key, '[redacted]')
                errors.append(f'{model}: HTTP {exc.code} {detail}')
                print(f'[gemini_watch] {model} failed: HTTP {exc.code}', file=sys.stderr)
                if exc.code in (400, 401, 403, 404):
                    continue  # this model or request will not work; try the next model
                continue
            except (URLError, TimeoutError, OSError) as exc:
                errors.append(f'{model}: {type(exc).__name__}: {exc}'.replace(key, '[redacted]'))
                print(f'[gemini_watch] {model} failed: {type(exc).__name__}', file=sys.stderr)
                continue
            if not text:
                errors.append(f'{model}: empty answer')
                continue
            result = f'<!-- watched by {model} -->\n{text}\n'
            if args.out:
                Path(args.out).write_text(result, encoding='utf-8')
                print(f'[gemini_watch] saved to {args.out}', file=sys.stderr)
            print(result)
            return
        if round_no + 1 < args.retries:
            time.sleep(20)
    sys.exit('Gemini could not watch the video:\n- ' + '\n- '.join(errors))


if __name__ == '__main__':
    main()
