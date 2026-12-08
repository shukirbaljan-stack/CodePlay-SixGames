from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'vendor'))
import psycopg
from psycopg.types.json import Jsonb

GAMES = ('snake','race','rush','memory','depot','patch','output','builder')


class Store:
    def __init__(self, connection):
        self.connection = psycopg.connect(connection, connect_timeout=5,
                                          options='-c search_path=codeplay,public')

    def __enter__(self):
        return self.connection.__enter__()

    def __exit__(self, *error):
        return self.connection.__exit__(*error)


def install_schema(db):
    db.execute("SELECT pg_advisory_xact_lock(7845102026)")
    db.execute((ROOT/'schema.sql').read_text(encoding='utf-8-sig'))
    if db.execute('SELECT 1 FROM courses LIMIT 1').fetchone():
        return
    html = (ROOT/'interface.html').read_text(encoding='utf8')
    courses, _ = json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>',html).group(1))
    for course in courses:
        db.execute('INSERT INTO courses VALUES (%s,%s,%s)',
                   (course['id'],course['name'],course['desc']))
        for lesson in course['lessons']:
            db.execute('INSERT INTO lessons VALUES (%s,%s,%s,%s,%s,%s)',
                       (lesson['key'],course['id'],lesson['idx'],lesson['title'],lesson['theory'],lesson['code']))
            db.cursor().executemany('INSERT INTO exercises VALUES (%s,%s,%s,%s)',
                [(lesson['key'],i,exercise[0],Jsonb(exercise)) for i,exercise in enumerate(lesson['ex'])])


def state(db):
    active = db.execute("SELECT value FROM app_settings WHERE key='active'").fetchone()
    active = active[0] if active else None
    users = {}
    for login,name,xp,streak,goal,color,last,coins,owned,outfit,vocabulary in db.execute(
        'SELECT login,display_name,xp,streak,daily_goal,avatar_color,last_active,coins,owned,outfit,vocabulary FROM users'
    ):
        days = {str(day):value for day,value in db.execute(
            'SELECT activity_date,xp FROM daily_xp WHERE login=%s',(login,))}
        user = {'name':name,'days':days}
        users[login] = user
        if login != active:
            continue
        user.update(xp=xp,streak=streak,goal=goal,color=color,last=str(last) if last else '')
        user.update(coins=coins,owned=owned,outfit=outfit,vocabulary=vocabulary)
        progress = list(db.execute(
            'SELECT lesson_key,best_accuracy,latest_accuracy FROM lesson_progress WHERE login=%s',(login,)))
        user['done'] = {key:best for key,best,_ in progress}
        user['answers'] = {key:latest for key,_,latest in progress if latest is not None}
        scores = dict(db.execute('SELECT game_id,score FROM game_records WHERE login=%s',(login,)))
        user['records'] = [scores.get(game,0) for game in GAMES]
        user['gameStats'] = {}
        for lang,kind,score in db.execute('SELECT language,kind,score FROM language_games WHERE login=%s',(login,)):
            user['gameStats'].setdefault(lang,{})[kind] = score
        user['notes'] = [
            dict(id=i,lesson=key,title=title,body=body) for i,key,title,body in db.execute(
            'SELECT note_id,lesson_key,title,body FROM notes WHERE login=%s ORDER BY position',(login,))]
    return {'users':users,'active':active if active in users else None}


def save_profile(db, login, data):
    db.execute('''UPDATE users SET display_name=%s,xp=%s,streak=%s,daily_goal=%s,
                  avatar_color=%s,last_active=%s WHERE login=%s''',
               (data['name'],data['xp'],data['streak'],data['goal'],data['color'],data['last'] or None,login))
    db.cursor().executemany('''INSERT INTO lesson_progress VALUES (%s,%s,%s,%s)
        ON CONFLICT (login,lesson_key) DO UPDATE SET
        best_accuracy=GREATEST(lesson_progress.best_accuracy,excluded.best_accuracy),
        latest_accuracy=excluded.latest_accuracy''',
        [(login,key,best,data['answers'].get(key)) for key,best in data['done'].items()])
    db.cursor().executemany('''INSERT INTO daily_xp VALUES (%s,%s,%s)
        ON CONFLICT (login,activity_date) DO UPDATE SET xp=excluded.xp''',
        [(login,day,xp) for day,xp in data['days'].items()])
    db.cursor().executemany('''INSERT INTO game_records VALUES (%s,%s,%s)
        ON CONFLICT (login,game_id) DO UPDATE SET score=GREATEST(game_records.score,excluded.score)''',
        [(login,game,score) for game,score in zip(GAMES,data['records'])])
    db.execute('DELETE FROM notes WHERE login=%s AND note_id <> ALL(%s::text[])',
               (login,[n['id'] for n in data['notes']]))
    db.cursor().executemany('''INSERT INTO notes VALUES (%s,%s,%s,%s,%s,%s)
        ON CONFLICT (login,note_id) DO UPDATE SET lesson_key=excluded.lesson_key,
        title=excluded.title,body=excluded.body,position=excluded.position''',
        [(login,n['id'],n['lesson'],n['title'],n['body'],i) for i,n in enumerate(data['notes'])])


def render_interface(db):
    html=(ROOT/'interface.html').read_text(encoding='utf8')
    marker=re.search(r'(<script id="data" type="application/json">)(.*?)(</script>)',html)
    courses,scores=json.loads(marker[2])
    metadata={c['id']:c for c in courses}
    records={}
    for cid,name,description in db.execute('SELECT id,name,description FROM courses'):
        if cid in metadata:
            records[cid]={**metadata[cid],'name':name,'desc':description,'lessons':[]}
    exercises={}
    for key,payload in db.execute('SELECT lesson_key,content FROM exercises ORDER BY lesson_key,position'):
        exercises.setdefault(key,[]).append(payload)
    lessons={}
    for key,cid,pos,title,theory,code in db.execute(
        'SELECT lesson_key,course_id,position,title,theory,sample_code FROM lessons ORDER BY course_id,position'
    ):
        if cid in records:
            lesson=dict(key=key,course=cid,idx=pos,title=title,theory=theory,code=code,ex=exercises.get(key,[]))
            records[cid]['lessons'].append(lesson)
            lessons[key]=lesson
    for course in records.values():
        course['units']=[{**unit,'lessons':[lessons[l['key']] for l in unit['lessons'] if l['key'] in lessons]}
                         for unit in course['units']]
    payload=json.dumps([[records[c['id']] for c in courses if c['id'] in records],scores],
                       ensure_ascii=False).replace('<',chr(92)+'u003c')
    html = html[:marker.start(2)]+payload+html[marker.end(2):]
    for name, tag in (('extras.css','style'),('extras.js','script'),('game-content.js','script'),('missions.js','script')):
        content = (ROOT/name).read_text(encoding='utf-8')
        html = html.replace('<!-- '+name+' -->',f'<{tag}>{content}</{tag}>')
    return html.encode()
