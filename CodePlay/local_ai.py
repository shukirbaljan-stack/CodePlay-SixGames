
"""Run CodePlay's optional local model on a private loopback port."""

import json
import os
import re
from pathlib import Path
import secrets
import socket
import subprocess
import threading
import time
from urllib.error import URLError
from urllib.request import ProxyHandler, Request, build_opener


MODEL_NAME = 'Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf'


class LocalTutor:
    def __init__(self, data_dir):
        self.directory = Path(data_dir) / 'local-ai'
        self.executable = self.directory / 'engine' / 'llama-server.exe'
        self.model = self.directory / MODEL_NAME
        self.process = None
        self.url = ''
        self.key = secrets.token_urlsafe(24)
        self.lock = threading.Lock()
        self.opener = build_opener(ProxyHandler({}))

    @property
    def installed(self):
        return self.executable.is_file() and self.model.is_file()

    def request(self, path, payload=None, timeout=120):
        headers = {'Authorization': 'Bearer ' + self.key}
        body = None
        if payload is not None:
            headers['Content-Type'] = 'application/json'
            body = json.dumps(payload).encode('utf-8')
        with self.opener.open(Request(self.url + path, body, headers), timeout=timeout) as response:
            return json.load(response)

    def start(self):
        if self.process is not None and self.process.poll() is None:
            return
        with socket.socket() as listener:
            listener.bind(('127.0.0.1', 0))
            port = listener.getsockname()[1]
        self.url = f'http://127.0.0.1:{port}'
        options = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {}
        log_path = self.directory / 'engine.log'
        with log_path.open('wb') as log:
            self.process = subprocess.Popen(
                [str(self.executable), '--model', str(self.model),
                 '--host', '127.0.0.1', '--port', str(port), '--api-key', self.key,
                 '--ctx-size', '4096', '--parallel', '1', '--threads', '3',
                 '--n-gpu-layers', '0', '--no-ui'],
                cwd=self.executable.parent, stdout=log, stderr=log, **options,
            )
        deadline = time.monotonic() + 55
        while time.monotonic() < deadline and self.process.poll() is None:
            try:
                if self.request('/health', timeout=1).get('status') == 'ok':
                    return
            except (URLError, OSError):
                time.sleep(.3)
        self.stop()
        raise RuntimeError('Local model startup failed.')

    def stop(self):
        if self.process is not None and self.process.poll() is None:
            self.process.terminate()
            try:
                self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.process.kill()
                self.process.wait(timeout=5)
        self.process = None

    def close(self):
        with self.lock:
            self.stop()

    def complete(self, messages, max_tokens, temperature):
        payload = {
            'model': 'local',
            'messages': messages,
            'chat_template_kwargs': {'enable_thinking': False},
            'temperature': temperature,
            'max_tokens': max_tokens,
        }
        result = self.request('/v1/chat/completions', payload, timeout=150)
        content = result['choices'][0]['message']['content']
        if not isinstance(content, str) or not content.strip():
            raise ValueError('Empty response')
        return content.strip()

    def answer(self, instructions, messages):
        with self.lock:
            self.start()
            recent = [dict(message, content=message['content'][-1200:]) for message in messages[-5:-1]]
            latest = messages[-1]['content']
            if re.search(r'[әіңғүұқөһ]', latest, re.IGNORECASE):
                translation = self.complete([
                    {'role': 'system', 'content': 'Переведи вопрос с казахского на русский дословно. Обязательно сохрани подлежащее, имена и термины. Напиши только перевод, без ответа.'},
                    {'role': 'user', 'content': latest},
                ], 180, 0)
                answer = self.complete([
                    {'role': 'system', 'content': 'Дай точный ответ на вопрос по-русски. Используй предыдущие сообщения, если они нужны. Если просят ответить на другом языке, всё равно дай черновик ответа на русском.'},
                    *recent,
                    {'role': 'user', 'content': translation},
                ], 300, .1)
                return self.complete([
                    {'role': 'system', 'content': 'Переведи этот ответ с русского на казахский, кириллицей. Сохрани все факты и код. Напиши только перевод.'},
                    {'role': 'user', 'content': answer},
                ], 420, .1)
            return self.complete([
                {'role': 'system', 'content': instructions},
                *recent,
                {'role': 'user', 'content': latest},
            ], 360, .15)
