"""Rebuild compact display data after editing the original data/*.json files."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'data'
def read(name):return json.loads((root/name).read_text())
items=read('items.json');extras=[];details={}
for e in read('ref2va-extra.json'):
 extras.append(dict(id=e['id'],set=e['collection'],task=e['task'],image_id=e['reference_image'],sample_id=e['sample_id'],duration=e['duration'],width=e['width'],height=e['height'],orientation='landscape' if e['width']>=e['height'] else 'portrait',weights={e['weight']:e['proxy_url']},default_weight=e['weight'],poster=e['poster'],posters={e['weight']:e['poster']},prompt=e.get('prompt',''),segments=e.get('segments',[]),caption='',status=e.get('review',''),reference_url=e['reference_image']))
ids={i['id'] for i in items};items += [e for e in extras if e['id'] not in ids]
for i in items:
 details[i['id']]={'prompt':i.get('prompt',''),'segments':i.get('segments',[])}
 i.pop('prompt',None)
 i['segments']=[{k:v for k,v in s.items() if k!='prompt'} for s in i.get('segments',[])]
def write(name,data):(root/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
write('item-details.json',details)
write('showcase.json',dict(items=items,extras=extras,board=read('board.json'),posters=read('orbit-posters.json')))

# Keep the first visible poster discoverable before JavaScript renders the deck.
import re,html
board=read('board.json');posters=read('orbit-posters.json');hidden=set(board.get('hidden',[]));order=board.get('showcase_order',[])
entries=[e for g in board.get('preview_groups',[]) for e in g['items'] if e['id'] not in hidden]
entries.sort(key=lambda e:order.index(e['id']) if e['id'] in order else len(order))
poster=posters.get(entries[0]['id']+'|'+entries[0]['weight'],{}).get('src') if entries else None
preload=f'    <link rel="preload" as="image" href="{html.escape(poster,quote=True)}" fetchpriority="high" />\n' if poster else ''
page=root.parent/'index.html';source=page.read_bytes().decode()
source=re.sub(r'    <!-- showcase-preload -->.*?    <!-- /showcase-preload -->','    <!-- showcase-preload -->\n'+preload+'    <!-- /showcase-preload -->',source,flags=re.S)
page.write_bytes(source.encode())
