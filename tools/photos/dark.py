"""Cut dark products out of a plain light backdrop, without the backdrop's own shadow."""
import sys; sys.path.insert(0,"tools")
from auto import *
from scene import *
def dark(pat,name,thr,light_thr,red=False,holes=.05):
    im=load(pat).convert("RGB"); x=np.asarray(im).astype(float); r=(x/fit_bg(x,light(light_thr)(x))); l=nd.gaussian_filter(r.max(2),1.2); s=r.max(2)-r.min(2)
    m=l<thr
    if red: m|=(nd.gaussian_filter(s,1.5)>.3)
    m=nd.binary_opening(m,iterations=2); lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1)); m=np.isin(lab,1+np.flatnonzero(sz>sz.max()*.02))
    m=nd.binary_closing(np.pad(m,20),iterations=8)[20:-20,20:-20]
    hl,hn=nd.label(~m); hs=nd.sum(~m,hl,range(1,hn+1)); med=nd.median(l,hl,range(1,hn+1)); m|=np.isin(hl,1+np.flatnonzero((hs<m.size*holes)&~((np.array(med)>.8)&(hs>m.size*.0008))))   # a bright gap is the backdrop showing through
    m=nd.gaussian_filter(m.astype(float),3)>.5; m=nd.binary_erosion(m,iterations=2); al=nd.gaussian_filter(m.astype(float),1.1)
    # edge pixels take the colour of the product, so no pale rim is left
    inn=nd.binary_erosion(m,iterations=4); ni=nd.distance_transform_edt(~inn,return_distances=False,return_indices=True); near=x[ni[0],ni[1]]; rim=(~inn)[...,None]*.7; x=np.where(near<x,x*(1-rim)+near*rim,x)
    o=Image.fromarray(np.dstack([x,al*255]).clip(0,255).astype("uint8"),"RGBA"); o=o.crop(o.getchannel("A").getbbox()); o.save(f"commons/cut/{name}.png"); return o
light=lambda t:(lambda x:(x.min(2)>t)&(x.max(2)-x.min(2)<30))
if __name__=="__main__":
    a=dark("Sony*.4.jpg","sony",.6,150); b=dark("ASUS_ROG*front*","rog",.5,190,red=True)
    s=Image.new("RGB",(2800,1400)); s.paste(place(backdrop(1400,1400),a,(.13,.13,.74,.7),lift=.35),(0,0)); s.paste(place(backdrop(1400,1400),b,(.08,.1,.84,.78),lift=.3),(1400,0)); s.save("commons/zz.png"); print(a.size,b.size)
