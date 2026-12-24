"""Every store picture made from the real photos: product pictures and homepage scenes."""
import sys,os; sys.path.insert(0,"tools")
from scene import *; from auto import *
from PIL import ImageDraw
OUT=sys.argv[1]; os.makedirs(OUT+"/p",exist_ok=True); os.makedirs(OUT+"/home",exist_ok=True)
C=lambda n:Image.open(f"commons/cut/{n}.png")
def round_foot(im):
    b=Image.new("L",im.size); ImageDraw.Draw(b).ellipse((im.width*.2,im.height*.87,im.width*.8,im.height*.998),fill=255); return b
import re
F={n:Image.open(f"commons/cut/{n}.base.png") for n in ("air-midnight","air-starlight","mbp-14","mbp-16","studio-display")}
F.update({k+"-2":F[k] for k in ("air-midnight","air-starlight")})
def put(bg,n,box,anchor="center",lift=.4):
    im=C(n)
    if n in F: return place(bg,im,box,"bottom",base=F[n])
    if n.startswith("homepod"): return place(bg,im,box,"bottom",base=round_foot(im))
    return place(bg,im,box,anchor,lift=lift)
light=lambda t:(lambda x:(x.min(2)>t)&(x.max(2)-x.min(2)<30))
def crop(im,x0,y0,x1,y1): return im.crop((int(im.width*x0),int(im.height*y0),int(im.width*x1),int(im.height*y1)))
S={"rog":(load("ASUS_ROG*front*"),light(190)),"mouse":(crop(load("Logitech_MX_Master_3S_HS01*"),.2,0,.9,1),light(120)),"mouse2":(load("Logitech_MX_Master_3S_HS06*"),light(170)),
 "airpods-max":(load("Apple_airpods_max_2*"),lambda x:x.min(2)>215),"s24":(crop(load("Samsung_Galaxy_S24_Ultra_and_Pen_with_grey*"),.1,0,.92,1),lambda x:(x.min(2)>135)&(x.max(2)-x.min(2)<14)),"sony":(load("Sony*.4.jpg"),light(150))}
melt=lambda bg,n,box=(0,0,1,1):soak(bg,S[n][0],box,S[n][1])
B=lambda w=1200,h=1200:backdrop(w,h)
def P():
    lap=(.09,.1,.82,.78); mid=(.1,.08,.8,.84)
    yield "macbook-air-13-m2-1",put(B(),"air-midnight-2",lap); yield "macbook-air-13-m2-2",put(B(),"air-starlight-2",lap); yield "macbook-air-13-m2-3",put(B(),"air-lid",lap)
    yield "macbook-pro-14-m3-1",put(B(),"mbp-14",lap); yield "macbook-pro-16-m1-pro-1",put(B(),"mbp-16",lap)
    yield "rog-strix-g15-1",put(B(),"rog",(.06,.1,.88,.78),lift=.3); yield "rog-strix-g15-2",put(B(),"rog-lid",lap)
    yield "iphone-15-1",put(B(),"iphone-15",mid,lift=.7); yield "iphone-15-pro-max-1",put(B(),"iphone-15-pro-max",mid,lift=.7); yield "galaxy-s24-ultra-1",melt(B(),"s24")
    yield "ipad-mini-6-1",put(B(),"ipad-mini-clean",mid); yield "ipad-10-1",put(B(),"ipad-10",(.1,.15,.8,.7))
    yield "sony-wh-1000xm3-1",put(B(),"sony",(.12,.14,.76,.7),lift=.35); yield "sony-wh-1000xm3-2",put(B(),"sony-case",mid); yield "airpods-max-1",melt(B(),"airpods-max"); yield "airpods-pro-2-1",put(B(),"airpods-pro",(.1,.2,.8,.6),lift=.5)
    yield "homepod-2-1",put(B(),"homepod",(.2,.12,.6,.72)); yield "homepod-mini-1",put(B(),"homepod-mini",(.24,.24,.52,.54)); yield "studio-display-27-1",put(B(),"studio-display",(.07,.1,.86,.76))
    yield "magic-keyboard-1",put(B(),"keyboard",(.06,.1,.88,.8)); yield "mx-master-3s-1",melt(B(),"mouse"); 
def H():
    c=lambda:B(1200,1300); l=(.08,.3,.84,.62)
    yield "real-laptops",put(c(),"air-starlight-2",l); yield "real-phones",put(put(c(),"iphone-15-pro-max",(.08,.28,.42,.64),lift=.7),"iphone-15",(.52,.3,.4,.62),lift=.7)
    yield "real-tablets",put(c(),"ipad-10",(.1,.32,.8,.56)); yield "real-audio",put(put(c(),"homepod",(.08,.27,.5,.6)),"homepod-mini",(.57,.55,.37,.36)); yield "real-monitors",put(c(),"studio-display",(.09,.27,.82,.66))
    yield "real-accessories",melt(put(c(),"keyboard",(.07,.2,.86,.4)),"mouse",(.34,.55,.62,.42))
    w=lambda:B(1400,1120)
    yield "real-macbook-air-13-m2",put(w(),"air-midnight-2",(.12,.08,.76,.82)); yield "real-macbook-pro-14-m3",put(w(),"mbp-14",(.1,.08,.8,.82)); yield "real-macbook-pro-16-m1-pro",put(w(),"mbp-16",(.1,.08,.8,.82)); yield "real-rog-strix-g15",put(w(),"rog",(.09,.08,.82,.82),lift=.3)
    yield "real-headphones",put(B(1000,1200),"sony",(.1,.14,.8,.72),lift=.35); yield "real-tablet",put(B(1000,1200),"ipad-mini-clean",(.14,.1,.72,.8)); yield "real-offer",melt(B(1600,1000),"s24",(.1,.0,.8,1))
    yield "real-cta-wide",put(put(B(2400,1500),"mbp-16",(.13,.5,.36,.46)),"air-midnight-2",(.52,.5,.36,.46)); yield "real-cta-tall",put(put(B(1000,2000),"mbp-16",(.18,.43,.64,.25)),"air-midnight-2",(.17,.7,.66,.27))
for f,g in (("p",P),("home",H)):
    L=[]
    for n,i in g(): i.save(f"{OUT}/{f}/{n}.webp",quality=88,method=6); L.append((n,i))
    k=7; s=Image.new("RGB",(k*360,-(-len(L)//k)*400),"#777")
    for j,(n,i) in enumerate(L): i=i.copy(); i.thumbnail((350,380)); s.paste(i,(j%k*360,j//k*400+14)); ImageDraw.Draw(s).text((j%k*360,j//k*400),n)
    s.save(f"commons/all-{f}.png")
