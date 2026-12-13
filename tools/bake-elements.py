"""Bake repeatable material maps and a looping fire atlas. Requires numpy, scipy and Pillow."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree

out = Path(__file__).resolve().parents[1] / 'public/assets/materials'
out.mkdir(exist_ok=True, parents=True)
rng = np.random.default_rng(431)


def noise(size, x, y):
    return map_coordinates(rng.standard_normal((size, size)), np.broadcast_arrays(y*size, x*size), mode='grid-wrap', order=3)


def palette(heat, stops, colors):
    return np.stack([np.interp(heat, stops, c) for c in zip(*colors)], axis=-1).astype('uint8')


def flame():
    y, x = np.mgrid[0:256, 0:128]
    x = (x-63.5)/64
    y = 1-y/255
    # Each band advects upwards by one complete period over the loop.
    a = np.arange(32)[:, None, None]/32
    u = x*.29 + .041*noise(5, x*.23, y-a) + .018*noise(11, x*.24, y-a)
    v = y-a + .052*noise(5, x*.23, y-a)
    fuel = sum(noise(k, u, (v+a)*.5-a)*amp for k, amp in [(7,.21),(16,.13),(31,.064),(73,.034)])
    core = 1.09-y*1.23 - (x+.17*np.sin(8*y-6.28*a)*y)**2*1.22
    heat = core+fuel*(.56+y) + .08*np.sin(21*x + 13*u)
    heat -= .8*np.abs(x)**8 + .56*y**12
    rgba = palette(heat, [-.25,0,.09,.24,.39,.61,.85,1.1],
                   [(116,12,0,0),(197,20,0,18),(244,46,1,126),(255,88,3,210),
                    (255,147,9,244),(255,214,72,255),(255,252,174,255),(255,255,250,255)])
    rgba[...,3] = rgba[...,3]*np.clip(y*26,0,1)*np.clip((1-y)*12,0,1)*np.clip((1-abs(x))*10,0,1)
    atlas = rgba.reshape(4,8,256,128,4).transpose(0,2,1,3,4).reshape(1024,1024,4)
    Image.fromarray(atlas).save(out/'combustion.webp', quality=91)


def materials():
    size = 256
    y, x = np.mgrid[:size,:size]/size
    grain = rng.normal(0,.023,x.shape)
    cloud = sum(noise(2**k,x,y)/2**(.58*k) for k in range(2,8))
    def ridges(u,v,n):
        cells = cKDTree(rng.random((n,2)),boxsize=1)
        d, idx = cells.query(np.stack((u%1,v%1),axis=-1),k=2)
        return (d[...,1]-d[...,0])*np.sqrt(n), rng.normal(0,1,n)[idx[...,0]]
    # Four columns of the same ice mass, not four copies of one square.
    def shelf():
        h = 128
        sy, sx = np.mgrid[:h,:4*h]/h
        cloud = sum(noise(2**k,sx*.75,sy)/2**(.64*k) for k in range(1,7))
        def cuts(u,v,n):
            points = rng.random((n,2))*[4,1]
            cells = cKDTree(points,boxsize=[4,1])
            d,idx = cells.query(np.stack((u%4,v%1),axis=-1),k=2)
            return (d[...,1]-d[...,0])*np.sqrt(n/4), rng.normal(0,1,n)[idx[...,0]]
        fault, planes = cuts(sx+.016*cloud-.34*sy,sy+.015*cloud,16)
        vein, _ = cuts(sx+.023*cloud,sy,93)
        glow = np.exp(-12*fault)
        detail = noise(32,sx*.5+sy*.56,sy*.24)
        return (.56 + .19*cloud + .06*planes + .04*detail + .42*glow
                + .42*np.exp(-48*fault) - .27*np.roll(glow,2,axis=1)
                + .43*np.exp(-23*vein)*np.clip(.52+cloud,0,1))
    density = shelf()
    streak = noise(26,x+1.35*y,y*.34)
    ice = palette(density,[0,.32,.54,.71,.94,1.18],
                  [(8,40,91),(15,89,145),(43,157,210),(96,213,243),(193,249,255),(255,255,255)])
    img = Image.fromarray(ice)
    pen = ImageDraw.Draw(img,'RGBA')
    for _ in range(17):
        px,py = rng.uniform([6,6],[505,122])
        for _ in range(4):
            r = rng.uniform(.27,1.18)
            pen.ellipse((px-r,py-r,px+r,py+r),(212,255,255,99),(236,255,255,138))
            py -= rng.uniform(2,8)
            px += rng.uniform(-3,3)
    img.save(out/'glacier.webp',quality=97)
    cracks, rocks = ridges(x+.063*cloud,y+.083*cloud,23)
    magma = (.23+.12*rocks+.28*cloud + .58*np.exp(-7*cracks)+.093*streak
             +.78*np.exp(-y*6)+grain*2)
    lava = palette(magma,[0,.18,.3,.46,.62,.87,1.13],
                   [(37,14,26),(82,21,24),(170,24,8),(240,48,4),(255,105,4),(255,193,12),(255,251,147)])
    Image.fromarray(lava).save(out/'basalt.webp',quality=96)


if __name__=='__main__':
    flame()
    materials()
