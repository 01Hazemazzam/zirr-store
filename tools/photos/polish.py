"""Second pass on the MacBook Air cut-outs: remove the table edge left along the outline, and even out the photographer's blurred screen."""
import sys; sys.path.insert(0,"tools")
from auto import *
from cut import CUTS,rounded
from PIL import ImageDraw
from scipy.spatial import ConvexHull
def polish(name,lid,notch,corners):
    pat=CUTS[name][0]; raw=Image.open(glob.glob("commons/files/"+pat)[0]); K=max(raw.size)/1400
    im=Image.open(f"commons/cut/{name}.png"); a=np.asarray(im).astype(float).copy()
    full=Image.new("L",raw.size); ImageDraw.Draw(full).polygon([(x*K,y*K) for x,y in rounded(CUTS[name][1])],fill=255)
    from PIL import ImageFilter as F
    bb=full.resize((raw.width*2,raw.height*2)).resize(raw.size,Image.LANCZOS).filter(F.GaussianBlur(K*.45)).getbbox(); ox,oy=bb[0],bb[1]
    # 1. the table is warm, the laptop is not
    m=a[...,3]>128; warm=(a[...,0]-a[...,2]>14)&(a[...,:3].max(2)>45); band=nd.binary_dilation(~np.pad(m,1),iterations=30)[1:-1,1:-1]
    off=nd.binary_propagation(~m,mask=(~m)|(warm&band)); m=~off
    m=nd.binary_opening(nd.binary_closing(np.pad(m,30),iterations=6),iterations=14)[30:-30,30:-30]; lab,n=nd.label(m); m=lab==1+np.argmax(nd.sum(m,lab,range(1,n+1)))
    m=nd.gaussian_filter(m.astype(float),11)>.5; m=nd.binary_erosion(m,iterations=3)
    a[...,3]=(nd.gaussian_filter(m.astype(float),1.1)*255)
    # 2. the screen
    P=Image.new("L",im.size); ImageDraw.Draw(P).polygon([(x*K-ox,y*K-oy) for x,y in lid],fill=255); P=np.asarray(P)>0
    sat=(a[...,:3].max(2)-a[...,:3].min(2)>70)&nd.binary_erosion(P,iterations=round(6*K)); sat=nd.binary_opening(sat,iterations=3); ys,xs=np.nonzero(sat); pts=np.concatenate([np.stack([xs,ys],1)[::7],[(x*K-ox,y*K-oy) for x,y in corners]]); h=pts[ConvexHull(pts).vertices]
    S=Image.new("L",im.size); ImageDraw.Draw(S).polygon([tuple(map(float,q)) for q in h],fill=255); S=np.asarray(S)>0
    x0,y0,x1,y1=[round(v) for v in (notch[0]*K-ox,notch[1]*K-oy,notch[2]*K-ox,notch[3]*K-oy)]; N=np.zeros_like(S); N[y0:y1,x0:x1]=a[y0:y1,x0:x1,:3].max(2)<95; N=nd.binary_closing(nd.binary_opening(N,iterations=2),iterations=6); N=nd.binary_dilation(N,iterations=2)
    core=nd.binary_erosion(S,iterations=round(75*K)); yy,xx=np.mgrid[0:im.height,0:im.width]; u=(xx-xs.mean())/600; v=(yy-ys.mean())/600
    T=[u**i*v**j for i in range(5) for j in range(5-i)]; idx=np.flatnonzero(core)[::53]; M=np.stack([t.ravel()[idx] for t in T],1); W=np.zeros(a.shape[:2]+(3,))
    for c in range(3):
        co,*_=np.linalg.lstsq(M,a[...,c].ravel()[idx],rcond=None); W[...,c]=sum(k*t for k,t in zip(co,T))
    # outside the measured part, carry on with the photo's own colours from its edge
    inner=nd.binary_erosion(core,iterations=12); ni=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True); soft=np.stack([nd.gaussian_filter(a[...,c],8) for c in range(3)],-1); near=soft[ni[0],ni[1]]
    far=np.stack([nd.gaussian_filter(near[...,c],70) for c in range(3)],-1); t=(nd.distance_transform_edt(~inner)/(45*K)).clip(0,1)[...,None]; base=np.where(core[...,None],soft,near); W=base*(1-t)+far*t; W=np.stack([nd.gaussian_filter(W[...,c],22) for c in range(3)],-1).clip(4,250)+np.random.default_rng(2).normal(0,1.2,a.shape[:2]+(1,))
    q=nd.gaussian_filter((nd.binary_erosion(S,iterations=2)&~N).astype(float),1.2)[...,None]; a[...,:3]=a[...,:3]*(1-q)+W*q
    o=Image.fromarray(a.clip(0,255).astype("uint8")); o.save(f"commons/cut/{name}-2.png"); return o
if __name__=="__main__":
    A=polish("air-midnight",[(366,47),(1365,103),(1273,818),(355,692)],(762,84,908,132),[(384,648),(1247,771)]); B=polish("air-starlight",[(463,57),(1378,135),(1250,838),(409,664)],(815,90,950,145),[(441,626),(1238,785)])
    from scene import *
    s=Image.new("RGB",(2800,1400))
    for n,(i,k) in enumerate(((A,"air-midnight"),(B,"air-starlight"))): s.paste(place(backdrop(1400,1400),i,(.05,.05,.9,.88),base=Image.open(f"commons/cut/{k}.base.png")),(1400*n,0))
    s.save("commons/zz.png")
