from __future__ import annotations

import argparse
from datetime import date, timedelta
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import threading
import time
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import UUID

sys.path.insert(0, str(Path(__file__).resolve().parent))
from database import Store, install_schema, save_profile, state, render_interface, psycopg
from postgres_runtime import connect
from local_ai import LocalTutor

ROOT = Path(__file__).resolve().parent
DEMO = 'aru_dev'
WARDROBE = {
    'bot': ('body',0), 'fox': ('body',0), 'astro': ('body',35),
    'hoodie': ('clothes',0), 'vest': ('clothes',0), 'spacesuit': ('clothes',25),
    'none': ('accessory',0), 'cap': ('accessory',0), 'crown': ('accessory',40),
    'glasses': ('accessory',20),
}
FIELDS = {'name','xp','streak','goal','color','notes','done','days','records','answers','last'}


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 200_000)


def profile(name, demo=False):
    notes = [
        ['python:4','for циклі: range()','range(5) -> 0, 1, 2, 3, 4  (5 кірмейді!)\nrange(1, 4) -> 1, 2, 3\n\nМысал:\nfor i in range(3):\n    print(i)\n\nЕскерту: i - цикл санағышы, 0-ден басталады.'],
        ['sql:1','SELECT және WHERE','WHERE арқылы жолдарды сүземіз.'],
        ['js:2','Көрсеткілі функциялар','const double = x => x * 2;'],
        ['python:6','Тізім әдістері','append() элементті тізімнің соңына қосады.'],
    ]
    return dict(
        name=name, xp=320 if demo else 0, streak=5 if demo else 0, goal=20,
        color='#6C5CE7', notes=[
            dict(id=str(i), lesson=l, title=t, body=b) for i, (l,t,b) in enumerate(notes)
        ] if demo else [],
        done={'python:0':100,'python:1':100,'python:2':80} if demo else {},
        days={}, records=[320,180,240,95] if demo else [0]*8, answers={}, last='',
    )


def initialize(connection):
    with Store(connection) as db:
        install_schema(db)
        if not db.execute('SELECT 1 FROM users WHERE login=%s',(DEMO,)).fetchone():
            create_account(db, DEMO, 'Aru', '', 'secret123', True)


def create_account(db, login, name, email, password, demo=False):
    salt = secrets.token_bytes(16)
    db.execute(
        'INSERT INTO users (login,email,salt,password_hash,display_name) VALUES (%s,%s,%s,%s,%s)',
        (login,email,salt,password_hash(password,salt),name),
    )
    save_profile(db,login,profile(name,demo))


def set_active(db, login):
    db.execute('INSERT INTO app_settings VALUES (%s,%s) ON CONFLICT (key) DO UPDATE SET value=excluded.value',
               ('active',login or ''))


def action(db, route, data):
    # Each state-changing request stays in one PostgreSQL transaction.
    if route != 'state':
        db.execute('SELECT pg_advisory_xact_lock(7845102026)')
    current = state(db)['active']
    if route in {'register','login'}:
        name = data.get('name', '').strip() or 'Қонақ'
        if len(name) > 64 or any(ord(char) < 32 for char in name):
            raise ValueError('Аты 64 таңбадан аспауы керек.')
        login, password = name.lower(), data.get('password', '')
        if len(password) > 1024:
            raise ValueError('Құпиясөз тым ұзын.')
        row = db.execute('SELECT salt,password_hash FROM users WHERE login=%s', (login,)).fetchone()
        guest = bool(row and not hmac.compare_digest(password_hash(password,row[0]),row[1]))
        if guest:
            # PostgreSQL text cannot contain NUL. A separate namespace keeps guest data
            # distinct from human-entered logins and from the protected account.
            login = '\x01guest:' + login
            password = ''
            row = db.execute('SELECT 1 FROM users WHERE login=%s', (login,)).fetchone()
        if not row:
            create_account(db, login, name + (' · Қонақ' if guest else ''), '', password)
        set_active(db, login)
        return {**state(db), 'guest': guest}
    elif route == 'logout':
        set_active(db, None)
    elif route == 'equip' and current:
        item = data.get('item')
        if item not in WARDROBE:
            raise ValueError('Затты таңда.')
        slot, price = WARDROBE[item]
        player = state(db)['users'][current]
        owned = player['owned']
        if item not in owned and price > player['coins']:
            raise ValueError('Монета жетпейді. Ойын ойнап, монета жина!')
        cost = price if item not in owned else 0
        db.execute("""UPDATE users SET coins=coins-%s, owned=array_append(array_remove(owned,%s),%s),
                      outfit=outfit || jsonb_build_object(%s::text,%s::text) WHERE login=%s""",
                   (cost,item,item,slot,item,current))
    elif route == 'word' and current:
        word = data.get('word','')
        known = data.get('known')
        if not isinstance(known,bool) or not re.fullmatch(r'[a-z][a-z -]{0,49}',word):
            raise ValueError('Сөзді таңда.')
        db.execute("""UPDATE users SET vocabulary=vocabulary || jsonb_build_object(%s::text,%s::boolean)
                      WHERE login=%s""",(word,known,current))
    elif route == 'game-result' and current:
        if data.get('login') != current:
            raise ValueError('Аккаунтты қайта аш.')
        round_id = UUID(data.get('id',''))
        kind, language = data.get('kind'), data.get('language')
        if kind not in {'cards','cross','search','factory','bug','memory'} or language not in {'python','js','sql','cpp','java'}:
            raise ValueError('Ойынды және тілді таңда.')
        day = date.fromisoformat(data.get('day',''))
        if abs((day-date.today()).days)>1:
            raise ValueError('Компьютердің күнін тексер.')
        inserted = db.execute("""INSERT INTO game_rewards VALUES (%s,%s) ON CONFLICT DO NOTHING
                                 RETURNING round_id""",(current,round_id)).fetchone()
        if inserted:
            xp = 25
            db.execute("""UPDATE users SET xp=xp+%s,coins=coins+5,
                          streak=CASE WHEN last_active=%s THEN streak
                                      WHEN last_active=%s OR (login=%s AND last_active IS NULL)
                                      THEN streak+1 ELSE 1 END,last_active=%s WHERE login=%s""",
                       (xp,day,day-timedelta(days=1),DEMO,day,current))
            db.execute("""INSERT INTO daily_xp VALUES (%s,%s,%s)
                          ON CONFLICT (login,activity_date) DO UPDATE SET xp=daily_xp.xp+excluded.xp""",
                       (current,day,xp))
            db.execute("""INSERT INTO language_games VALUES (%s,%s,%s,1)
                          ON CONFLICT (login,language,kind) DO UPDATE SET score=language_games.score+1""",
                       (current,language,kind))
    elif route == 'save' and current:
        if data.get('login') != current or not isinstance(data.get('profile'), dict):
            raise ValueError('Аккаунтты қайта аш.')
        changed = data['profile']
        if set(changed) != FIELDS:
            raise ValueError('Профильді сақтау мүмкін болмады.')
        reward = data.get('reward')
        if reward is not None:
            round_id = UUID(reward.get('id',''))
            score = reward.get('score')
            if type(score) is not int or not 1 <= score <= 10000:
                raise ValueError('Ойын нәтижесі жарамсыз.')
            inserted = db.execute("""INSERT INTO game_rewards VALUES (%s,%s) ON CONFLICT DO NOTHING
                                     RETURNING round_id""",(current,round_id)).fetchone()
            if not inserted:
                return state(db)
            db.execute('UPDATE users SET coins=coins+%s WHERE login=%s',
                       (max(1,score//5),current))
        save_profile(db,current,changed)
    elif route == 'delete' and current:
        db.execute('DELETE FROM users WHERE login=%s',(current,))
        if current == DEMO:
            create_account(db,DEMO,'Aru','','secret123',True)
        set_active(db, None)
    elif route != 'state':
        raise ValueError('Аккаунтқа кір.')
    return state(db)


def tutor(data, local=None):
    question = data.get('question','').strip()
    if not question or len(question) > 4000:
        raise ValueError('1–4000 таңба аралығында сұрақ жаз.')
    history = data.get('history',[])
    if not isinstance(history,list):
        raise ValueError('Чат тарихы жарамсыз.')
    messages = []
    for entry in history[-10:]:
        if isinstance(entry,dict) and entry.get('role') in {'assistant','user'}:
            content = entry.get('content','')
            if isinstance(content,str):
                messages.append({'role':entry['role'],'content':content[:4000]})
    messages.append({'role':'user','content':question})
    instructions = ('You are CodePlay’s helpful tutor. Answer in the language of the latest '
                    'question. Accept general questions and explain programming with short '
                    'examples. Answer the actual question directly and be clear when unsure. ' 'For Kazakh questions, answer using natural standard Kazakh in Cyrillic.')
    if local is not None and local.installed:
        try:
            return {'mode':'model','provider':'local','answer':local.answer(instructions,messages)}
        except (OSError, ValueError, KeyError, TypeError, RuntimeError):
            return {'mode':'offline','error':'Ноутбуктегі модель іске қосылмады немесе жауап беру уақыты бітті.'}
    key = os.environ.get('OPENAI_API_KEY')
    model = os.environ.get('CODEPLAY_OLLAMA_MODEL')
    if key:
        url = 'https://api.openai.com/v1/responses'
        headers = {'Authorization':'Bearer '+key}
        payload = dict(model=os.environ.get('CODEPLAY_OPENAI_MODEL','gpt-5-mini'),
                       instructions=instructions,input=messages,max_output_tokens=2500)
    elif model:
        url = 'http://127.0.0.1:11434/api/chat'
        headers = {}
        payload = dict(model=model,messages=[dict(role='system',content=instructions),*messages],
                       stream=False)
    else:
        return {'mode':'offline'}
    try:
        request = Request(url,json.dumps(payload).encode(),
                          {'Content-Type':'application/json',**headers})
        with urlopen(request,timeout=75) as response:
            result = json.load(response)
        if key:
            answer = '\n'.join(part.get('text') or part.get('refusal','')
                               for item in result['output'] for part in item.get('content',[])
                               if part['type'] in {'output_text','refusal'})
        else:
            answer = result['message']['content']
        if not answer.strip():
            raise ValueError('Empty response')
        return {'mode':'model','answer':answer}
    except HTTPError as exc:
        return {'mode':'offline','error':f'ЖИ қызметі жауап бермеді (HTTP {exc.code}).'}
    except (URLError,OSError,ValueError,KeyError,TypeError):
        return {'mode':'offline','error':'ЖИ қызметіне қосылу мүмкін болмады.'}


class AppServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, database, data_dir):
        self.local_tutor = LocalTutor(data_dir)
        self.database = database
        self.token = secrets.token_urlsafe(32)
        with Store(database) as db:
            self.document = render_interface(db)
        self.last_seen = time.monotonic()
        super().__init__(('127.0.0.1',0), Handler)

    def server_close(self):
        super().server_close()
        self.local_tutor.close()

    @property
    def url(self):
        return f'http://127.0.0.1:{self.server_port}/{self.token}/'


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def respond(self, content, content_type, status=HTTPStatus.OK):
        self.send_response(status)
        self.send_header('Content-Type',content_type)
        self.send_header('Content-Length',str(len(content)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.end_headers()
        self.wfile.write(content)

    def path_suffix(self):
        prefix = '/' + self.server.token + '/'
        path = urlsplit(self.path).path
        return path[len(prefix):] if path.startswith(prefix) else None

    def do_GET(self):
        suffix = self.path_suffix()
        if suffix == '':
            self.server.last_seen=time.monotonic()
            self.respond(self.server.document,'text/html; charset=utf-8')
        else:
            self.send_error(HTTPStatus.NOT_FOUND)

    def do_POST(self):
        suffix = self.path_suffix()
        if suffix is None or not suffix.startswith('api/'):
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        if self.headers.get('Content-Type') != 'application/json':
            self.send_error(HTTPStatus.UNSUPPORTED_MEDIA_TYPE)
            return
        status = HTTPStatus.OK
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0 < size <= 2_000_000:
                raise ValueError('Деректер өлшемі жарамсыз.')
            data = json.loads(self.rfile.read(size))
            if not isinstance(data,dict):
                raise ValueError('Деректер жарамсыз.')
            self.server.last_seen=time.monotonic()
            route = suffix.removeprefix('api/')
            if route == 'ping':
                result = {}
            elif route == 'tutor':
                result = tutor(data, self.server.local_tutor)
            else:
                with Store(self.server.database) as db:
                    result = action(db, route, data)
        except (ValueError, TypeError, AttributeError) as exc:
            result = {'error':str(exc)}
            status = HTTPStatus.BAD_REQUEST
        except (OSError, psycopg.Error):
            result = {'error':'PostgreSQL дерекқорына жазу мүмкін болмады.'}
            status = HTTPStatus.INTERNAL_SERVER_ERROR
        self.respond(json.dumps(result,ensure_ascii=False).encode(),'application/json; charset=utf-8',status)


def open_window(url):
    for base in (os.environ.get('ProgramFiles(x86)'),os.environ.get('ProgramFiles'),os.environ.get('LOCALAPPDATA')):
        if not base:
            continue
        for relative in ('Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'):
            exe = Path(base)/relative
            if exe.is_file():
                subprocess.Popen([str(exe),f'--app={url}'])
                return
    webbrowser.open(url)


def main():
    parser = argparse.ArgumentParser(description='CodePlay Python + PostgreSQL')
    parser.add_argument('--verify',action='store_true',help='Initialize and verify PostgreSQL, then exit')
    parser.add_argument('--serve',action='store_true',help='Serve without launching the window')
    parser.add_argument('--dsn',default=os.environ.get('CODEPLAY_POSTGRES_DSN'))
    default = Path(os.environ.get('LOCALAPPDATA',str(ROOT))) / 'CodePlay-PostgreSQL'
    parser.add_argument('--data-dir',type=Path,default=default)
    args = parser.parse_args()
    with connect(args.data_dir.resolve(),args.dsn) as database:
        initialize(database)
        if args.verify:
            with Store(database) as db:
                assert db.execute('SELECT count(*) FROM courses').fetchone()[0] == 6
                render_interface(db)
            return
        with AppServer(database,args.data_dir.resolve()) as server:
            if args.serve:
                print(server.url,flush=True)
            else:
                open_window(server.url)
                def watch():
                    while time.monotonic()-server.last_seen < 120:
                        time.sleep(10)
                    server.shutdown()
                threading.Thread(target=watch,daemon=True).start()
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == '__main__':
    main()

