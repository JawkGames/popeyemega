# =====================================================================
#  MODEL ÖNİZLEME ÇİZİCİSİ (WebGL gerektirmez)
#  tools/export-models.mjs --png tarafından çağrılır:
#  python3 tools/render-preview.py <meshler.json> <çıktı.png> [yaw] [ymin,ymax] [genişlik]
#  Basit yarı-perspektifsiz çizim: önizleme içindir, oyundaki ışık birebir değildir.
# =====================================================================
import json, sys, math
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
yaw = float(sys.argv[3]) if len(sys.argv)>3 else 0.5
region = [float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None  # ymin,ymax world
W = int(sys.argv[5]) if len(sys.argv)>5 else 512
meshes = json.load(open(src))
# camera direction: looking from direction d toward origin; d rotated from +X by yaw toward -Z
d = np.array([math.cos(yaw), 0.08, -math.sin(yaw)]); d/=np.linalg.norm(d)
up = np.array([0,1.0,0]); right = np.cross(up, d); right/=np.linalg.norm(right); up2 = np.cross(d, right)
allp = np.concatenate([np.array(m['p']).reshape(-1,3) for m in meshes])
if region:
    sel = (allp[:,1]>region[0])&(allp[:,1]<region[1])
    pts = allp[sel]
else: pts = allp
cx = pts.mean(0)
px = (pts-cx)@right; py=(pts-cx)@up2
span = max(px.max()-px.min(), py.max()-py.min())*1.08
H = W
img = np.zeros((H,W,3)); img[:] = [0.85,0.55,0.4]  # arka plan (sonra saydam yapılır)
zb = np.full((H,W), -1e9)
L1 = np.array([-.83,-1,.24]); L1/=np.linalg.norm(L1)
L2 = np.array([.65,-.22,-1]); L2/=np.linalg.norm(L2)
for m in meshes:
    P = np.array(m['p']).reshape(-1,3); N=np.array(m['n']).reshape(-1,3)
    C = np.array(m['c']).reshape(-1,4)[:,:3] if m['c'] else np.ones((len(P),3))
    I = np.array(m['i']).reshape(-1,3)
    if m['alpha']<0.5: continue
    sx = ((P-cx)@right - (px.min()+px.max())/2)/span*W + W/2
    sy = H/2 - ((P-cx)@up2 - (py.min()+py.max())/2)/span*H
    sz = (P-cx)@d
    diff=np.array(m['diff']); emis=np.array(m['emis'])
    hemi = 0.64*(0.5+0.5*N[:,1])[:,None]*np.array([.92,.95,1]) + 0.64*(0.5-0.5*N[:,1])[:,None]*np.array([.45,.46,.66])
    s1 = 0.74*np.clip(N@(-L1),0,1)[:,None]*np.array([1,.87,.72])
    s2 = 1.17*np.clip(N@(-L2),0,1)[:,None]*np.array([.47,.78,1])*0.5
    col = C*diff*(hemi+s1+s2)+emis if not m['unlit'] else C
    col = np.clip(col,0,1)
    for t in I:
        x=sx[t]; y=sy[t]
        x0=max(int(x.min()),0); x1=min(int(x.max())+1,W-1); y0=max(int(y.min()),0); y1=min(int(y.max())+1,H-1)
        if x0>x1 or y0>y1: continue
        den = (y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(den)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        a=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/den
        b=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/den
        c=1-a-b
        ins=(a>=0)&(b>=0)&(c>=0)
        if not ins.any(): continue
        z=a*sz[t[0]]+b*sz[t[1]]+c*sz[t[2]]
        sub=zb[y0:y1+1,x0:x1+1]
        upd=ins&(z>sub)
        if not upd.any(): continue
        sub[upd]=z[upd]
        cc=a[...,None]*col[t[0]]+b[...,None]*col[t[1]]+c[...,None]*col[t[2]]
        img[y0:y1+1,x0:x1+1][upd]=cc[upd]
rgba = np.dstack([img, (zb > -1e9).astype(float)])
Image.fromarray((rgba*255).astype(np.uint8), 'RGBA').save(out)
