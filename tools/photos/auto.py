"""Automatic cut-outs where the product differs clearly from its backdrop."""
import sys,glob,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
def load(p,mx=2600):
    im=Image.open(glob.glob("commons/files/"+p)[0]).convert("RGB"); im.thumbnail((mx,mx),Image.LANCZOS); return im
def finish(im,m,name,keep=1,holes=.0015,grow=-1,soft=1.0):
    lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1)); ids=np.argsort(sz)[::-1][:keep]+1; m=np.isin(lab,ids)
    inv,n=nd.label(~m); sz=nd.sum(~m,inv,range(1,n+1)); m=m|np.isin(inv,[i+1 for i in range(n) if sz[i]<holes*m.size])
    m=nd.binary_opening(nd.binary_closing(np.pad(m,20),iterations=4),iterations=4)[20:-20,20:-20]
    if grow<0: m=nd.binary_erosion(m,iterations=-grow)
    a=Image.fromarray((nd.gaussian_filter(m.astype(float),soft+.8)*2-.5).clip(0,1).__mul__(255).astype("uint8"))
    im=im.copy(); im.putalpha(a); im=im.crop(a.point(lambda v:255*(v>8)).getbbox()); im.save(f"commons/cut/{name}.png"); print(name,im.size); return im
A=lambda im:np.asarray(im).astype(float)
def airpods_max():
    im=load("Apple_airpods_max_2*"); x=A(im).max(2); return finish(im,x<128,"airpods-max",holes=.0006)
def airpods_pro():
    im=load("AirPods_Pro_2nd*"); x=A(im); warm=x[...,0]-x[...,2]; return finish(im,(warm>4)|(x.max(2)>205),"airpods-pro",keep=3,holes=.01)
def homepod():
    im=load("HomePod_2024*"); x=A(im); return finish(im,(x[...,2]>x[...,0]+4),"homepod",holes=.05)
def homepod_mini():
    im=load("HomePod_mini_2024*"); x=A(im); s=x[...,0]-x[...,1]; return finish(im,(s>95),"homepod-mini",holes=.05)
def mouse():
    im=load("Logitech_MX_Master_3S_HS01*"); x=A(im); return finish(im,x.max(2)<92,"mouse",holes=.03)
def s24():
    im=load("Samsung_Galaxy_S24_Ultra_and_Pen_with_grey*"); return im
if __name__=="__main__":
    F=[airpods_pro,homepod,homepod_mini]; s=Image.new("RGB",(700*4,700),(120,170,120))
    for n,f in enumerate(F):
        i=f(); i.thumbnail((680,680)); s.paste(i,(700*n+10,10),i)
    s.save("commons/c2.png")
