import sys
from kit2 import *
G=-1 if len(sys.argv)>6 else 1
w,h,spp,view,name=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]
s=reset(w,h,spp);s.cycles.max_bounces=10;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.008
L=laptop2('out/screen.png',es=1.25);L.location=(1.05*G,0,0);L.rotation_euler=(0,0,math.radians(-22*G))
desk=pbr('desk','oak_veneer_05',.11,math.radians(90),.92,(.495,1.02,.80),.8);plate('desk',26,12,.32,.03,desk,None,.022,4,(1*G,1.15,-.16))
wall=pbr('wall','white_stucco',.09,0,1,(.5,1.0,.92),.55,'Generated');wall.node_tree.nodes['Mapping'].inputs['Scale'].default_value=(5,2.6,1) if 'Mapping' in wall.node_tree.nodes else (5,3,1)
o=plate('wall',44,24,.1,.01,wall,None,0,1,(0,7.2,6));o.rotation_euler=(math.pi/2,0,0)
fl=mat('floor','#a08c78',rough=.6);plate('floor',60,60,.1,.01,fl,None,0,1,(0,0,-7.4))
asset('potted_plant_04',(-2.75*G,2.9,0),.6,7.2)
hdri('relax_inn_seaview_suite',.55,150)
d=sun(208 if G>0 else -28,31,'#ffdfb6',7.2,.7)
# window grid and plant leaves cut the sunlight
g=mat('gobo','#ffffff');side=Vector((-d.y,d.x,0)).normalized();up=side.cross(d).normalized()*-1;up=up if up.z>0 else -up;base=Vector((1.2*G,4.5,2.6))+d*16
def bar(a,b,bw,bh):
    o=plate('bar',bw,bh,.05,.01,g,None,0);o.location=base+side*a+up*b;M=Matrix((side,up,side.cross(up))).transposed().to_4x4();o.rotation_euler=M.to_euler()
bar(-2.7*G,0,.2,16);bar(.4*G,0,.2,16);bar(3.5*G,0,.2,16);bar(0,3.0,16,.2);bar(0,-.6,16,.2);bar(0,-4.4,16,.2);bar(-9.4*G,0,8,24);bar(9.6*G,0,8,24);bar(0,14.2,30,8);bar(0,6.8,16,.2);bar(0,-9,30,6)
area((-7*G,-3.5,6.5),(1*G,0,.6),4.5,360,'#f3f7ff');area((7.5*G,1.5,4.2),(1.2*G,0,1),2.5,120,'#ffe9d2')
if view=='hero':cam((-1.9*G,-12.2,4.3),(-.1*G,0,1.86),66,.8,(1.0*G,-.3,.6))
if view=='key':cam((-1.35,-4.1,3.1),(.93,.12,.14),80,1.3,(.85,.25,.14))
if view=='side':cam((7.2,-3.6,1.15),(2.2,.1,.32),85,.8,(2.45,-.1,.12))
s.view_settings.exposure=.30;render(name)
