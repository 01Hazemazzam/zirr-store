"""Two small repairs: the holder's shadow and serial line on the iPad mini, and the open lid beside the Sony case."""
import sys; sys.path.insert(0,"tools")
from scene import *; from auto import *
from PIL import ImageDraw
from scipy.interpolate import splprep,splev
i=Image.open("commons/cut/ipad-mini.png"); K=4032/1400; ox,oy=73*K,45*K
a=np.asarray(i).astype(float).copy()
def bridge(x0,y0,x1,y1,f=16):
    x0,x1=[max(0,min(a.shape[1],round(v*K-ox))) for v in (x0,x1)]; y0,y1=[round(v*K-oy) for v in (y0,y1)]; b=30
    blur=lambda v:nd.gaussian_filter1d(v,18,axis=0,mode="nearest")
    def row(y):   # skip pixels outside the product
        s=a[y-b:y+b,x0:x1]; w=(s[...,3:]>250); m=(s[...,:3]*w).sum(0)/np.maximum(w.sum(0),1); ok=np.flatnonzero(w.sum((0,2))>5)
        return blur(np.stack([np.interp(np.arange(m.shape[0]),ok,m[ok,c]) for c in range(3)],-1))
    T,B=row(y0),row(y1); t=np.linspace(0,1,y1-y0)[:,None,None]; g=a[250:250+y1-y0,900:900+x1-x0,:3]; g=g-nd.gaussian_filter(g,(6,6,0))
    n=T[None]*(1-t)+B[None]*t+g; e=np.minimum(np.arange(y1-y0),np.arange(y1-y0)[::-1]).clip(0,f)/f; m=np.ones((y1-y0,x1-x0))*e[:,None]
    r=np.arange(x1-x0); m*=((r if x0>0 else r*0+99)).clip(0,f)/f if x0>0 else 1
    m*=(r[::-1].clip(0,f)/f if x1<a.shape[1]-5 else 1)
    a[y0:y1,x0:x1,:3]=a[y0:y1,x0:x1,:3]*(1-m[...,None])+n*m[...,None]
bridge(60,395,185,640); bridge(925,470,990,760); bridge(455,1085,632,1125,8)
j=Image.fromarray(a.clip(0,255).astype("uint8")); j.save("commons/cut/ipad-mini-clean.png")
P=[(453,197),(600,239),(711,313),(794,420),(829,516),(838,626),(834,737),(818,866),(775,995),(702,1105),(600,1179),(471,1210),(343,1188),(232,1114),(149,1013),(94,884),(66,755),(61,608),(75,497),(122,387),(195,295),(306,225)]
im=load("Sony*.2.jpg"); k=im.height/1400; p=np.array(P+P[:1],float).T; t,_=splprep(p,per=1,s=300); q=np.array(splev(np.linspace(0,1,400),t)).T; c=np.array([450,700]); q=c+(q-c)*1.012
m=Image.new("L",im.size); ImageDraw.Draw(m).polygon([tuple(v*k) for v in q],fill=255)
x=A(im); finish(im,(np.asarray(m)>0)&(x.max(2)<150),"sony-case",holes=.2,grow=-2)
if __name__=="__main__":
    s=Image.new("RGB",(2000,1000)); s.paste(place(backdrop(1200,1200),j,(.1,.08,.8,.84),"center",lift=.4).resize((1000,1000)),(0,0)); s.paste(place(backdrop(1200,1200),Image.open("commons/cut/sony-case.png"),(.1,.08,.8,.84),"center",lift=.5).resize((1000,1000)),(1000,0)); s.save("commons/t6.png")
