"""Rebuild the static dataset and logistic model with Python 3.10+."""
import base64
import csv
import gzip
import json
import math
import sqlite3
import statistics
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RAW = ROOT/'raw'
SOURCES = {'era.html':'https://raw.githubusercontent.com/endfr1/era-draft-82-0/main/index.html',
           'games.csv':'https://raw.githubusercontent.com/fivethirtyeight/data/master/nba-elo/nbaallelo.csv'}


def prepare():
    RAW.mkdir(exist_ok=True)
    for file, url in SOURCES.items():
        if not (RAW/file).exists():
            urllib.request.urlretrieve(url, RAW/file)


def season_data():
    source = (RAW/'era.html').read_text(encoding='utf8')
    data = json.loads(source.split('id="nba-data">')[1].split('</script>')[0])
    db = sqlite3.connect(':memory:')
    db.execute('CREATE TABLE rows (player, yr, team, games, pos, pts, reb, ast, stl, blk, minutes, fga, fta, three, tov)')
    db.executemany('INSERT INTO rows VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', data['seasons'])
    # Mid-season trades are separate rows. Rank box production within a season.
    query = """WITH base AS (
        SELECT *, pts+1.2*reb+1.5*ast+2*(stl+blk)-coalesce(tov,0) AS production
        FROM rows WHERE games>=20)
        SELECT player,yr,team,games,pos,pts,reb,ast,stl,blk,minutes,three,
        round(50*pts/nullif(fga+0.44*fta,0),1),
        round(100*percent_rank() OVER(PARTITION BY yr ORDER BY production),2)
        FROM base ORDER BY yr DESC, player, team"""
    data['seasons'] = db.execute(query).fetchall()
    db.close()
    return data


def prob(x, intercept, slope):
    return 1/(1+math.exp(-intercept-slope*x))


def fit(games):
    # Two-parameter logistic regression with Newton updates.
    b = w = 0
    for _ in range(10):
        g = h = a = c = d = 0
        for x,y in games:
            p = prob(x,b,w)
            v = p*(1-p)
            g += y-p
            h += (y-p)*x
            a += v
            c += x*v
            d += x*x*v
        det = a*d-c*c
        b += (g*d-h*c)/det
        w += (h*a-g*c)/det
    return b,w


def model():
    train, test, teams = [], [], {}
    with (RAW/'games.csv').open(encoding='utf8') as f:
        for r in csv.DictReader(f):
            y = int(r['year_id'])
            if r['lg_id']!='NBA' or y<1980 or r['is_playoffs']!='0' or r['game_location']!='H':
                continue
            x = (float(r['elo_i'])-float(r['opp_elo_i']))/100
            (train if y<=2010 else test).append((x,int(r['game_result']=='W')))
            if y>=2011:
                teams.setdefault((y,r['team_id']),[]).append(float(r['elo_i']))
    b,w = fit(train)
    scores = [(prob(x,b,w),y) for x,y in test]
    return dict(b=b,w=w,train=len(train),test=len(test),
                accuracy=statistics.mean((p>=.5)==y for p,y in scores),
                baseline=statistics.mean(y for _,y in scores),
                brier=statistics.mean((p-y)**2 for p,y in scores),
                teams=[[year,team,round(statistics.mean(values))] for (year,team),values in sorted(teams.items())])


if __name__=='__main__':
    prepare()
    data=season_data()
    data['model']=model()
    print(len(data['seasons']),{k:v for k,v in data['model'].items() if k!='teams'})
    payload=json.dumps(data,separators=(',',':')).encode()
    encoded=base64.b64encode(gzip.compress(payload,mtime=0)).decode()
    (ROOT/'stats.js').write_text("const packed='"+encoded+"';\n",encoding='ascii')
