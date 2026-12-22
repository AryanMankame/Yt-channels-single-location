import json,sys,base64,urllib.request
model=sys.argv[1]
text="This looks easy. It isn't.\nA courier must cross a river with a cat, a fish, a parrot, and a melon.\nHis boat holds him, and one item.\nLeft alone, the cat eats the fish. Or the parrot.\nEvery trip counts. Even coming back.\nWhat's the fewest trips to get everything across?\nAnd no. It's not seven.\nComment your number. I'll like every correct one."
r=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/FGr8QGkaG37Ub1YI8tEG/with-timestamps?output_format=mp3_44100_128",json.dumps({"text":text,"model_id":model,"voice_settings":{"stability":.5,"similarity_boost":.75}}).encode(),{"xi-api-key":"x","content-type":"application/json"})
try: d=json.load(urllib.request.urlopen(r,timeout=60))
except urllib.error.HTTPError as e: print(e.code,e.read()[:400]); sys.exit(1)
open("voice.mp3","wb").write(base64.b64decode(d["audio_base64"]))
a=d["alignment"]; W=[];w="";s=0
for c,b,e in zip(a["characters"],a["character_start_times_seconds"],a["character_end_times_seconds"]):
    if c.isspace():
        if w: W.append((w,round(s,2),round(pe,2)));w=""
    else:
        if not w: s=b
        w+=c;pe=e
if w: W.append((w,round(s,2),round(pe,2)))
json.dump(W,open("words.json","w")); print(W)
