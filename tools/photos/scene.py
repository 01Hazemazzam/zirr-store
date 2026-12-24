"""Place a cut-out on the store's plain warm backdrop with a soft floor shadow."""
import numpy as np
from PIL import Image,ImageFilter,ImageChops
def backdrop(w,h,top=(239,230,219),bottom=(222,207,190)):
    y=np.linspace(0,1,h)[:,None]; x=np.linspace(-1,1,w)[None,:]
    t=np.clip(y**1.4*.9+.10*x**2,0,1)[...,None]
    a=np.array(top)*(1-t)+np.array(bottom)*t
    a+=np.random.default_rng(1).normal(0,.8,(h,w,1))
    return Image.fromarray(a.clip(0,255).astype("uint8"))
def place(bg,im,box,anchor="bottom",base=None,lift=1.0):
    """box = x,y,w,h in fractions; the cut-out is fitted inside it. base = mask of what touches the table."""
    W,H=bg.size; bx,by,bw,bh=box; k=min(bw*W/im.width,bh*H/im.height); size=(round(im.width*k),round(im.height*k))
    im=im.resize(size,Image.LANCZOS); foot=base.resize(size) if base else im.getchannel("A")
    x=round((bx+bw/2)*W-im.width/2); y=round((by+bh)*H-im.height) if anchor=="bottom" else round((by+bh/2)*H-im.height/2)
    full=Image.new("L",bg.size); full.paste(foot,(x,y)); s=min(im.size)*lift; ink=Image.new("RGB",bg.size,(58,42,30)); out=bg.copy()
    for dx,dy,blur,op in ((.05,.07,.07,.26),(.022,.032,.026,.30),(.004,.010,.008,.42)):
        m=Image.new("L",bg.size); m.paste(full,(round(dx*s),round(dy*s)))
        out.paste(ink,(0,0),m.filter(ImageFilter.GaussianBlur(blur*s)).point(lambda v:int(v*op)))
    out.paste(im,(x,y),im); return out

def fit_bg(x,mask):
    """Smooth model of a photo's own plain backdrop, fitted where mask is true."""
    h,w=x.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; u=xx/w-.5; v=yy/h-.5
    T=np.stack([u*0+1,u,v,u*u,v*v,u*v,u**3,v**3,u*u*v,u*v*v],-1)
    idx=np.flatnonzero(mask)[::97]; c,*_=np.linalg.lstsq(T.reshape(-1,10)[idx],x.reshape(-1,3)[idx],rcond=None)
    return (T@c).clip(1,255)
def soak(bg,im,box,mask_fn,feather=.06,hi=1.12,lo=.84):
    """For products shot on a plain backdrop: swap that backdrop for ours and keep the photo's own shadow."""
    W,H=bg.size; bx,by,bw,bh=box; k=min(bw*W/im.width,bh*H/im.height); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    x=np.asarray(im).astype(float); r=(x/fit_bg(x,mask_fn(x))).clip(0,hi)
    l=r.min(2,keepdims=True); t=((l-lo)/.1).clip(0,1); r=r+(1-r)*t*t*(3-2*t)   # near-backdrop pixels become our backdrop
    h,w=r.shape[:2]; f=int(min(w,h)*feather); e=np.minimum.reduce(np.broadcast_arrays(np.arange(w)[None,:],np.arange(w)[::-1][None,:],np.arange(h)[:,None],np.arange(h)[::-1][:,None])).clip(0,f)/f
    r=1+(r-1)*(e*e*(3-2*e))[...,None]
    X=round((bx+bw/2)*W-w/2); Y=round((by+bh/2)*H-h/2); o=np.asarray(bg).astype(float).copy(); y0,x0=max(Y,0),max(X,0); y1,x1=min(Y+h,H),min(X+w,W); o[y0:y1,x0:x1]*=r[y0-Y:y1-Y,x0-X:x1-X]
    return Image.fromarray(o.clip(0,255).astype("uint8"))
