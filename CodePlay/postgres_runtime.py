from contextlib import contextmanager
import json
import os
from pathlib import Path
import secrets
import subprocess
import time

from database import psycopg
from psycopg import sql
from psycopg.conninfo import make_conninfo

ROOT = Path(__file__).resolve().parent


def portable_path(path):
    if os.name != 'nt' or str(path).isascii():
        return path
    import ctypes
    for parent in (path, *path.parents):
        if str(parent).isascii():
            break
        buffer = ctypes.create_unicode_buffer(32768)
        ctypes.windll.kernel32.GetShortPathNameW(str(parent), buffer, len(buffer))
        if buffer.value:
            candidate = Path(buffer.value) / path.relative_to(parent)
            if str(candidate).isascii() and candidate.exists() and candidate.samefile(path):
                return candidate
    return path


def pg_tool(command, env=None):
    options = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {}
    result = subprocess.run(command, env=env, capture_output=True, text=True,
                            encoding='utf-8', errors='replace', timeout=65, **options)
    if result.returncode:
        raise RuntimeError((result.stderr or result.stdout).strip() or 'PostgreSQL could not start.')


@contextmanager
def connect(data_root, external_dsn=None):
    if external_dsn:
        yield external_dsn
        return
    binaries = portable_path(ROOT/'pg'/'bin')
    data_root.mkdir(parents=True, exist_ok=True)
    data_root = portable_path(data_root)
    cluster = data_root/'pgdata'
    config = data_root/'pg-connection.json'
    if config.exists():
        settings = json.loads(config.read_text(encoding='utf8'))
    else:
        settings = dict(host='127.0.0.1', port=55432, dbname='codeplay',
                        user='codeplay_admin', password=secrets.token_urlsafe(24))
        with config.open('x',encoding='utf8') as file:
            json.dump(settings,file,indent=2)
    env = dict(os.environ, PATH=str(binaries)+os.pathsep+os.environ.get('PATH',''))
    if not (cluster/'PG_VERSION').is_file():
        pw_file = data_root/'init-password.txt'
        pw_file.write_text(settings['password']+'\n',encoding='ascii')
        try:
            pg_tool([str(binaries/'initdb.exe'),'-D',str(cluster),'-U',settings['user'],
                     '-A','scram-sha-256','--encoding=UTF8','--locale=C','--pwfile='+str(pw_file)],env)
        finally:
            pw_file.unlink(missing_ok=True)
    maintenance = {**settings,'dbname':'postgres'}
    process = None
    try:
        try:
            with psycopg.connect(**maintenance, connect_timeout=2) as db:
                registered = db.execute('SHOW data_directory').fetchone()[0]
                if not Path(registered).samefile(cluster):
                    raise RuntimeError('PostgreSQL: port 55432 is already used by another database server.')
        except psycopg.OperationalError:
            log = data_root/'postgres.log'
            with log.open('ab') as stream:
                options = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {}
                process = subprocess.Popen(
                    [str(binaries/'postgres.exe'),'-D',str(cluster),'-h','127.0.0.1','-p',str(settings['port'])],
                    env=env,stdout=stream,stderr=stream,**options,
                )
            deadline = time.monotonic()+30
            while True:
                try:
                    psycopg.connect(**maintenance,connect_timeout=2).close()
                    break
                except psycopg.OperationalError:
                    if process.poll() is not None or time.monotonic()>deadline:
                        raise RuntimeError(log.read_text(encoding='utf8',errors='replace')[-3500:]) from None
                    time.sleep(0.25)
        with psycopg.connect(**maintenance,autocommit=True,connect_timeout=5) as db:
            if not db.execute('SELECT 1 FROM pg_database WHERE datname=%s',(settings['dbname'],)).fetchone():
                db.execute(sql.SQL('CREATE DATABASE {}').format(sql.Identifier(settings['dbname'])))
        yield make_conninfo(**settings)
    finally:
        if process and process.poll() is None:
            pg_tool([str(binaries/'pg_ctl.exe'),'-D',str(cluster),'-m','fast','-w','stop'],env)

