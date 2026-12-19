#!/usr/bin/env python3
"""Reads the plain game page, lets it build its shapes once in a headless browser, and writes
<out>/index.html + <out>/world.bin, so players load the finished shapes instead of building them.
usage: bake.py game.html outdir"""
import sys,json,base64,zlib,gzip,hashlib,pathlib
import numpy as np
from playwright.sync_api import sync_playwright
src=pathlib.Path(sys.argv[1]).resolve();out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);q=b.new_page();err=[];q.on('pageerror',lambda e:err.append(str(e)));q.add_init_script("window.__stop=1;window.__bake={g:[],m:[]}");q.goto('file://'+str(src));q.wait_for_function("window.game&&window.__load",timeout=120000);assert not err,err
    meta=q.evaluate("({nv:__bake.nv,m:__bake.m.map(L=>L.map(s=>[s.gi,s.o,s.n,s.x,s.y,s.z,s.r,s.fl===undefined?null:s.fl,s.in|0,s.un|0,s.c|0])),n:__bake.g.length})")
    q.evaluate("window.b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},0")
    G=[tuple(base64.b64decode(x) for x in q.evaluate(f"[b64(__bake.g[{i}][0]),b64(__bake.g[{i}][1])]")) for i in range(meta['n'])];b.close()
def zz16(a): return np.diff(a.astype(np.int64),prepend=0).astype(np.int64)&65535
def planes(a,n): return b''.join(((a>>(8*k))&255).astype(np.uint8).tobytes() for k in range(n))
parts=[];gs=[]
for vb,ib in G:
    u=np.frombuffer(vb,np.uint16).reshape(-1,14);f=np.frombuffer(vb,np.float32).reshape(-1,7);i=np.frombuffer(ib,np.uint16).astype(np.int64);gs.append([len(u),len(i)])
    for k in range(3):
        v=np.rint(f[:,k].astype(np.float64)*4096).astype(np.int64);assert np.array_equal((v/4096).astype(np.float32),f[:,k]);d=np.diff(v,prepend=0);z=np.where(d<0,-2*d-1,2*d);assert z.max()<2**32;parts.append(planes(z,4))
    for k in range(6,14): parts.append(planes(zz16(u[:,k]),2))
    hw=np.maximum.accumulate(np.concatenate([[-1],i[:-1]]))+1;c=hw-i;assert c.min()>=0;parts.append(planes(c,2))
def rd(L): return [[a[0],a[1],a[2],*[round(x,3) for x in a[3:6]],round(a[6]+.002,3),*a[7:]] if len(a)>7 else a for a in L]
body=b''.join(parts);m=[rd(L) for L in meta['m']];ver=hashlib.sha256(body+json.dumps(m).encode()+src.read_bytes()).hexdigest()[:12]
H=json.dumps({'ver':ver,'nv':meta['nv'],'g':gs,'m':m},separators=(',',':')).encode();raw=len(H).to_bytes(4,'little')+H+body;gz=gzip.compress(raw,9,mtime=0)
(out/'world.bin').write_bytes(gz);t=src.read_text();assert "const WORLD='';" in t;(out/'index.html').write_text(t.replace("const WORLD='';",f"const WORLD='{ver}:{len(gz)}';",1))
print('verts drawn',meta['nv'],'unique',sum(g[0] for g in gs),'groups',len(gs),'raw MB',round(len(raw)/1e6,1),'file MB',round(len(gz)/1e6,2),ver)
