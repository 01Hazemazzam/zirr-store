import sys
from decor import *
import argparse
a=argparse.ArgumentParser();a.add_argument('--w',type=int,default=1440);a.add_argument('--h',type=int,default=900);a.add_argument('--spp',type=int,default=64);a.add_argument('--view',default='hero');a.add_argument('--dir',type=int,default=1);a.add_argument('--out',default='t3');A_=a.parse_args();G=A_.dir;port=A_.view=='port'
s=reset(A_.w,A_.h,A_.spp);s.cycles.max_bounces=12;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.006
L=laptop2('out/screen.png',es=1.35,body='#cfd1d3');L.location=((1.05 if not port else .05)*G,0 if not port else -.4,0);L.rotation_euler=(0,0,math.radians((-22 if not port else -13)*G))
oak=pbr('oak','oak_veneer_03',.10,math.radians(90),.85,(.5,1.0,.93),.8);plate('desk',26,12,.32,.03,oak,None,.022,4,(1*G,1.15,-.16))
wall=pbr('wall','white_stucco',.09,0,1,(.5,.55,1.12),.4,'Generated');next(n for n in wall.node_tree.nodes if n.type=='MAPPING').inputs['Scale'].default_value=(5,2.6,1)
o=plate('wall',44,24,.1,.01,wall,None,0,1,(0,7.2,6));o.rotation_euler=(math.pi/2,0,0);plate('floor',60,60,.1,.01,mat('floor','#b9a48c',rough=.6),None,0,1,(0,0,-7.4))
if not port:
    asset('potted_plant_04',(-3.4*G,-.5,0),.6,5.0)
    sh=pbr('oak2','oak_veneer_03',.12,0,.95,(.5,1.12,.93),.9);shelf(2.9*G,2.95,6.6,sh)
    x=lambda v:v*G
    zt=2.95+.087
    for k,(c,t,hh,ww) in enumerate((('#e7e1d6',.20,1.42,1.05),('#6f8f86',.17,1.30,1.0),('#d9b36b',.13,1.36,.98),('#2f4a5e',.24,1.22,.95),('#efe9df',.15,1.40,1.0))):
        xx=1.05+sum((.20,.17,.13,.24,.15)[:k])+k*.012+t/2;book(ww,hh,t,c,(x(xx),6.35,zt+ww/2 if False else zt+hh/2),0,True)
    asset('ceramic_vase_04',(x(3.0),6.25,zt),2.2 if G>0 else .9,4.6)
    book(1.25,.92,.15,'#c9846a',(x(4.7),6.25,zt+.075),.12);book(1.12,.84,.12,'#e9e3d7',(x(4.68),6.27,zt+.21),-.06)
    mug((x(4.68),6.27,zt+.27),.6 if G>0 else 2.5,'#8fa79c','#5f776d',.72)
    lamp((x(4.35),3.3,0),math.pi if G>0 else 0)
    mug((x(-1.05),.55,0),2.4 if G>0 else .7)
hdri('relax_inn_seaview_suite',.30,150)
d=sun(208 if G>0 else -28,33,'#ffdfb8',8.6,.7)
g=mat('gobo','#ffffff');side=Vector((-d.y,d.x,0)).normalized();up=side.cross(d).normalized()*-1;up=up if up.z>0 else -up;base=Vector((1.2*G,4.5,2.6))+d*16
def bar(a,b,bw,bh):
    o=plate('bar',bw,bh,.05,.01,g,None,0);o.location=base+side*a+up*b;M=Matrix((side,up,side.cross(up))).transposed().to_4x4();o.rotation_euler=M.to_euler()
K=-G
for q in((-3.6,.24),(.9,.24),):bar(q[0]*G,0,q[1],40)
bar(0,-1.2,40,.24);bar(-10.6*G,0,8,40);bar(8.4*G,0,6,40);bar(0,16,40,8);bar(0,-9.4,40,6)
area((-7*G,-3.5,7),(1*G,0,.6),4.5,150,'#f3f7ff');area((7.5*G,1.5,4.2),(1.2*G,0,1),2.5,70,'#ffe9d2')
if A_.view=='hero':cam((-1.9*G,-13.6,3.85),(-.10*G,0,1.86),61,.8,(1.0*G,-.3,.6))
if port:cam((-.9*G,-15.5,4.4),(.10*G,0,1.98),79,.95,(0,-.6,.6))
if port:asset('potted_plant_04',(-2.05*G,3.4,0),.6,5.6)
if A_.view=='key':cam((-1.35,-4.1,3.1),(.93,.12,.14),80,1.3,(.85,.25,.14))
if A_.view=='side':cam((7.2,-3.6,1.15),(2.2,.1,.32),85,.8,(2.45,-.1,.12))
s.view_settings.exposure=.36;render(A_.out)
