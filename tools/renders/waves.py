import numpy as np
from PIL import Image
W,H=3072,1920;x,y=np.meshgrid(np.linspace(0,1.6,W),np.linspace(0,1,H));h=lambda c:np.array([int(c[i:i+2],16)/255 for i in(1,3,5)])**2.2
def ramp(t,cs):
    t=np.clip(t,0,1)*(len(cs)-1);i=np.minimum(t.astype(int),len(cs)-2);f=(t-i)[...,None];f=f*f*(3-2*f);C=np.array([h(c) for c in cs]);return C[i]*(1-f)+C[i+1]*f
im=ramp(y*.9+x*.15,['#081a3a','#123a6b','#2f6f9f'])
L=[(.30,.16,1.25,.2,['#1b4f8a','#0d2c5c','#071633']),(.40,.17,1.1,.9,['#2f86b5','#155488','#0a2450']),(.50,.17,1.0,1.5,['#ffb48a','#f0694f','#8e2a55','#2a1748']),(.585,.16,.95,2.0,['#ff8d68','#d1425a','#5b1f5c','#180f38']),(.68,.15,.9,2.45,['#3aa0b8','#17648e','#0b2c5a','#061330']),(.79,.13,.85,2.9,['#1d6a93','#0f3a6b','#07183a']),(.90,.10,.8,3.3,['#0f3f72','#081d45','#040c22'])]
for b,a,f,p,cs in L:
    e=b+.10-(x/1.6)*.22+a*np.sin(x*f*2.9+p)*.62+a*.28*np.sin(x*f*5.3+p*2.1)
    d=y-e
    sh=np.exp(-np.clip(-d,0,1)/.055)*.55*(d<0);im=im*(1-sh)[...,None]
    aa=np.clip(d*H/1.4+.5,0,1)[...,None]
    c=ramp(np.clip(d,0,1)/.42+.12*np.sin(x*3+p),cs);rim=np.exp(-np.clip(d,0,1)/.0035)*.5+np.exp(-np.clip(d,0,1)/.03)*.18;c=c+rim[...,None]*h(cs[0])*(.5+.5*np.sin(x*2.2+p))[...,None]
    im=im*(1-aa)+c*aa
o=np.clip(im,0,1)**(1/2.2)+np.random.default_rng(1).normal(0,.004,(H,W,1));Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save('out/wave0.png')
