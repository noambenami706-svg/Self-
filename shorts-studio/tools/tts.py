import sys,asyncio,certifi
certifi.where=lambda: '/root/.ccr/ca-bundle.crt'
import edge_tts, json
async def main(text,voice,rate,out):
    c=edge_tts.Communicate(text,voice,rate=rate,boundary="WordBoundary")
    words=[]
    with open(out+'.mp3','wb') as f:
        async for ch in c.stream():
            if ch['type']=='audio': f.write(ch['data'])
            elif ch['type']=='WordBoundary': words.append([ch['offset']/1e7,(ch['offset']+ch['duration'])/1e7,ch['text']])
    json.dump(words,open(out+'.words.json','w'))
asyncio.run(main(open(sys.argv[1]).read(),sys.argv[2],sys.argv[3],sys.argv[4]))
