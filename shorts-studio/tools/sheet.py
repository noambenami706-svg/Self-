import json,glob,os,sys
from PIL import Image,ImageDraw
root=sys.argv[1]; dl=sys.argv[2]
for vd in sorted(glob.glob(root+'/*/')):
    vid=os.path.basename(vd.rstrip('/'))
    info=json.load(open(f'{dl}/{vid}.info.json')); dur=info['duration']
    frames=[]
    for fp in sorted(glob.glob(vd+'frag*.jpg')):
        im=Image.open(fp); W,H=im.size; cw,ch=W//3,H//3
        for r in range(3):
            for c in range(3):
                t=im.crop((c*cw,r*ch,(c+1)*cw,(r+1)*ch))
                if t.getbbox() and sum(t.convert('L').resize((4,4)).getdata())>20: frames.append(t)
    n=len(frames); step=dur/ n
    idx=[round(i*(n-1)/29) for i in range(30)]
    tw,th=202,360
    sheet=Image.new('RGB',(tw*10,(th+18)*3),'black'); d=ImageDraw.Draw(sheet)
    for k,i in enumerate(idx):
        x=(k%10)*tw; y=(k//10)*(th+18)
        sheet.paste(frames[i].resize((tw,th),Image.LANCZOS),(x,y+18)); d.text((x+4,y+3),f'#{k+1} {i*step:.0f}s',fill='yellow')
    sheet.save(f'{root}/{vid}_sheet.jpg',quality=88)
    cap=f'{vd}cap.json'; txt=[]
    if os.path.exists(cap):
        for e in json.load(open(cap)).get('events',[]):
            s=''.join(x.get('utf8','') for x in e.get('segs',[]) or []).strip()
            if s: txt.append(f"[{e['tStartMs']/1000:.0f}s] {s}")
    open(f'{root}/{vid}_transcript.txt','w').write(info['title']+f' | {info["view_count"]:,} views | {dur}s\n'+' '.join(txt))
    print(vid,n,'frames')
