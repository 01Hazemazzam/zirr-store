import sys,argparse,kit
from decor import *
a=argparse.ArgumentParser();a.add_argument('--k',type=float,default=1);a.add_argument('ids',nargs='*');a.add_argument('--s',type=int,default=1400);a.add_argument('--spp',type=int,default=180);a.add_argument('--pre',default='P_');A_=a.parse_args()
def E(n='e'):
    e=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(e);return e
def put(e,loc=(0,0,0),r=(0,0,0)):e.location=loc;e.rotation_euler=[math.radians(v) for v in r];return e
def join(o,e):o.parent=e;return o
def scr(e,w,h,img,z,r,es=1.2,rot=False):
    o=screen('scr',w,h,os.path.join(HERE,img),es,e,(0,0,z),r);P(o.data.materials[0]).inputs['Roughness'].default_value=.08;P(o.data.materials[0]).inputs['Specular IOR Level'].default_value=.25
    if rot:   # cover-crop a landscape wallpaper into a portrait screen
        uv=o.data.uv_layers[0].data;k=(w/h)/1.6
        for q in uv:q.uv=(.5+(q.uv[0]-.5)*k+rot,q.uv[1])
    return o
def sell(rx,ry,rz,n,m,loc=(0,0,0),e=2.0,cut_z=None):  # super-ellipsoid
    U=np.linspace(-math.pi,math.pi,129)[:-1];Vv=np.linspace(-math.pi/2,math.pi/2,65);s=lambda t,p:np.sign(t)*np.abs(t)**p;bm=bmesh.new();g=[[bm.verts.new((rx*s(np.cos(v),2/n)*s(np.cos(u),2/e),ry*s(np.cos(v),2/n)*s(np.sin(u),2/e),rz*s(np.sin(v),2/n))) for u in U] for v in Vv]
    for A,B in zip(g,g[1:]):
        for k in range(128):bm.faces.new((A[k],A[(k+1)%128],B[(k+1)%128],B[k]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('se');bm.to_mesh(me);bm.free();smooth(me,70);o=obj('se',me,m);o.location=loc;return o
def cyl(r,h,m,loc,rot=(0,0,0),bev=.01,seg=96):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=h);ed=[x for x in bm.edges if abs(x.verts[0].co.z-x.verts[1].co.z)<1e-6]
    if bev:bmesh.ops.bevel(bm,geom=ed,offset=bev,segments=4,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new('cy');bm.to_mesh(me);bm.free();smooth(me,40);o=obj('cy',me,m);o.location=loc;o.rotation_euler=rot;return o
def phone_(col,back,wall,lens=2,off=0.0):
    kit.SEG=40;e=E('phone');w,h,t=.715,1.475,.078;fr=alu(col,.26);plate('fr',w,h,t,.115,fr,e,.014,6);gl=mat('pg','#030304',rough=.05);plate('g',w-.016,h-.016,.004,.108,gl,e,.0015,3,(0,0,t/2+.001));scr(e,w-.046,h-.046,wall,t/2+.0035,.092,1.3,off or 1e-6)
    cm=mat('ch','#000000',rough=.3);join(cyl(.017,.002,cm,(0,h/2-.075,t/2+.005),bev=0),e)
    bk=mat('bk',back,rough=.38,coat=.15);plate('b',w-.014,h-.014,.004,.109,bk,e,.0015,3,(0,0,-t/2-.001))
    isl=mat('isl',back,rough=.22,coat=.5);plate('isl',.33 if lens<3 else .36,.33 if lens<3 else .36,.022,.085,isl,e,.008,5,(-w/2+.215,h/2-.215,-t/2-.010))
    ring=mat('rg','#b9bcc0',metal=1,rough=.2);lg=mat('lg','#030509',rough=.03,coat=1);bl=mat('lb','#0a1836',rough=.05,coat=1)
    P_=[(-.068,.068),(-.068,-.068),(.075,0)] if lens>2 else ([(-.068,.068),(.068,-.068)] if lens==2 else [(0,0)])
    for x,y in P_:
        X,Y=-w/2+.215+x,h/2-.215+y;join(cyl(.062,.028,ring,(X,Y,-t/2-.022),bev=.004),e);join(cyl(.054,.030,lg,(X,Y,-t/2-.0225),bev=.003),e);join(cyl(.024,.031,bl,(X,Y,-t/2-.0226),bev=0),e)
    for y,l in((.30,.19),(.02,.10),(-.13,.10)):o=plate('btn',.028,l,.012,.012,fr,e,.003,2,(w/2+.003,y,0));o.rotation_euler=(0,math.pi/2,0)
    kit.SEG=16;return e
def block(w,d,h,x,y,rz=0):
    k=pbr('ob','oak_veneer_05',.14,0,.9,(.5,1,.95),.8);o=plate('blk',w,d,h,.02,k,None,.01,3,(x,y,h/2));o.rotation_euler=(0,0,math.radians(rz))
def stand_lean(e,H,tilt,x,y,rz):  # stand on its bottom edge and lean back
    e.rotation_mode='XYZ';t=math.radians(90-tilt);e.rotation_euler=(t,0,math.radians(rz));e.location=(x,y,H/2*math.sin(t)+.039*math.cos(t))
def lap(col,wall,rz=-24,open_=110,**k):
    L=laptop2(wall,es=1.3,body=col,open_=open_,**k);L.rotation_euler=(0,0,math.radians(rz));return L
def headphones(col,pad,met,band=None):
    e=E('hp');m=mat('hp',col,rough=.42,coat=.1);z=m.node_tree;n=z.nodes;l=z.links;t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=300;b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.08;b.inputs['Distance'].default_value=.001;l.new(t.outputs[0],b.inputs['Height']);l.new(b.outputs[0],P(m).inputs['Normal']);pd=cloth('pad',pad,130);me=mat('met',met,metal=1,rough=.24)
    def arc(r1,r2,wid,th,mt,a0,a1,n_=120,bv=.02):
        bm=bmesh.new();R=[]
        for i in range(n_+1):
            A=math.radians(a0+(a1-a0)*i/n_);c=Vector((math.cos(A)*r1,0,math.sin(A)*r2));nrm=Vector((math.cos(A)/r1,0,math.sin(A)/r2)).normalized();f=min(1,(min(i,n_-i)/n_)*7+.62);ring=[]
            for k in range(28):
                q=2*math.pi*k/28;s_=lambda v,p:math.copysign(abs(v)**p,v);ring.append(bm.verts.new(c+Vector((0,1,0))*wid/2*f*s_(math.cos(q),.55)+nrm*th/2*s_(math.sin(q),.8)))
            R.append(ring)
        for A,B in zip(R,R[1:]):
            for k in range(28):bm.faces.new((A[k],A[(k+1)%28],B[(k+1)%28],B[k]))
        bm.faces.new(R[0]);bm.faces.new(R[-1][::-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);M=bpy.data.meshes.new('arc');bm.to_mesh(M);bm.free();smooth(M,50);return join(obj('arc',M,mt),e)
    a=arc(.80,.86,.30,.055,m,18,162);a.location.z=.98;a=arc(.755,.812,.25,.075,pd,38,142);a.location.z=.98
    for s in(-1,1):
        join(tube([(s*.765,0,1.24),(s*.80,0,1.02),(s*.835,0,.80),(s*.84,0,.60)],.026,me),e)
        o=sell(.135,.345,.42,2.7,m,(s*.80,0,.47),2.3);join(o,e);o.rotation_euler=(0,math.radians(-5*s),0)
        bm=bmesh.new();TT=72;S2=28;R=[]
        for i in range(TT):
            A=2*math.pi*i/TT;R.append([bm.verts.new((math.cos(2*math.pi*k/S2)*.085,math.cos(A)*(.225+.085*math.sin(2*math.pi*k/S2)),math.sin(A)*(.30+.085*math.sin(2*math.pi*k/S2)))) for k in range(S2)])
        for i in range(TT):
            for k in range(S2):bm.faces.new((R[i][k],R[(i+1)%TT][k],R[(i+1)%TT][(k+1)%S2],R[i][(k+1)%S2]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces);M=bpy.data.meshes.new('pad');bm.to_mesh(M);bm.free();smooth(M,80);o=join(obj('pad',M,pd),e);o.location=(s*.645,0,.47);o.rotation_euler=(0,math.radians(-5*s),0)
        o=join(cyl(.24,.02,mat('mesh','#1b1b1c',rough=.9),(s*.67,0,.47),(0,math.pi/2,0)),e);o=join(cyl(.165,.012,me,(s*.934,0,.47),(0,math.pi/2,0),.004),e);o.rotation_euler=(0,math.radians(90-5*s),0)
    return e
def hpstand():
    w=mat('st','#efeeea',rough=.4,coat=.2);k=pbr('ob','oak_veneer_05',.14,0,.9,(.5,1,.95),.8);cyl(.55,.09,k,(0,0,.045),bev=.012);tube([(0,.05,.08),(0,.05,1.0),(0,.05,1.93)],.035,w);o=cyl(.055,.42,w,(0,0,1.955),(math.pi/2,0,0),.02)
def keyboardx(col):
    kit.SEG=40;e=E('kb');u=.19;KW=14.5*u;KH=6*u;A=alu(col,.3);plate('tr',KW+.07,KH+.07,.07,.06,A,e,.014,5,(0,0,.05));plate('wl',KW+.02,KH+.02,.01,.03,mat('dk','#08090a',rough=.7),e,0,1,(0,0,.0805));kit.SEG=10
    K=mat('key','#f1f1ef',rough=.45,spec=.45);n=K.node_tree.nodes;l=K.node_tree.links;t=img_node(K,'legend.png');mx=n.new('ShaderNodeMix');mx.data_type='RGBA';ci=[i for i in mx.inputs if i.type=='RGBA'];co=[i for i in mx.outputs if i.type=='RGBA'][0];ci[0].default_value=lin('#efefec');ci[1].default_value=lin('#1c1e21');l.new(t.outputs[0],mx.inputs[0]);l.new(co,P(K).inputs['Base Color'])
    for i,row in enumerate(json.load(open(os.path.join(HERE,'keys.json')))):
        x=-KW/2;y=KH/2-(i+.5)*u
        for w,cl in row:
            hh=u-.0265;q=(hh-.01)/2;L_=[(x+w*u/2,y+q/2+.005,q),(x+w*u/2,y-q/2-.005,q)] if cl=='v' else [(x+w*u/2,y,hh)]
            for X,Y,H_ in L_:
                o=plate('k',w*u-.0265,H_,.03,.021,K,e,.0045,4);o.data.transform(Matrix.Translation((X,Y,0)));o.location=(0,0,.098);uvxy(o,-KW/2,-KH/2,KW,KH)
            x+=w*u
    kit.SEG=16;return e
def monitor_(W_,wall,dark):
    kit.SEG=30;H_=W_*9/16+.10;e=E('mon');b=mat('mb','#26282b' if dark else '#e9eaec',rough=.45);A=alu('#55585c' if dark else '#cfd1d3',.3);z=1.15+H_/2;pn=E('pn');pn.parent=e;pn.location=(0,0,z);pn.rotation_euler=(math.radians(86),0,0)
    plate('bk',W_,H_,.16,.09,b,pn,.05,6,(0,0,-.05));plate('fr',W_,H_,.05,.09,A,pn,.012,4,(0,0,.05));plate('gl',W_-.03,H_-.03,.006,.078,mat('mg','#040405',rough=.12),pn,.001,2,(0,0,.076));o=scr(pn,W_-.11,H_-.12,wall,.0805,.02,1.2);uv=o.data.uv_layers[0].data;k=(9/16)/(1/1.6)
    for q in uv:q.uv=(q.uv[0],.5+(q.uv[1]-.5)*k)
    plate('ft',2.5,1.9,.07,.10,A,e,.015,5,(0,.35,.035));o=plate('nk',.62,2.2,.10,.04,A,e,.012,4,(0,.62,1.15));o.rotation_euler=(math.radians(84),0,0);kit.SEG=16;return e
def tablet_(W_,H_,col,wall):
    kit.SEG=40;e=E('tb');A=alu(col,.3);plate('b',W_,H_,.056,.115,A,e,.012,5);plate('g',W_-.012,H_-.012,.004,.110,mat('tg','#030304',rough=.05),e,.0015,3,(0,0,.029));o=scr(e,W_-.15,H_-.15,wall,.0325,.045,1.25);uv=o.data.uv_layers[0].data;k=1.6/((W_-.15)/(H_-.15))
    for q in uv:q.uv=(.5+(q.uv[0]-.5)/k,q.uv[1])
    kit.SEG=16;return e
def pencil(x,y,rz):
    w=mat('pw','#f7f7f5',rough=.3,coat=.2);o=lathe([(.001,0),(.010,.015),(.043,.17),(.044,.22),(.044,1.60),(.040,1.655),(.001,1.665)],w,(x,y,.044));o.rotation_euler=(0,math.pi/2,math.radians(rz))
def buds(col):
    m=mat('bd',col,rough=.22,coat=.6);sell(.30,.115,.235,4.2,m,(-.05,.25,.235),2.6);cyl(.012,.003,mat('ld','#58d68d',emit='#58d68d',es=2),(-.05,.137,.27),(math.pi/2,0,0),0);sm=mat('sm','#c9c7c2',rough=.6);plate('seam',.598,.226,.003,.10,sm,None,0,1,(-.05,.25,.33));t=mat('tip','#8b8d8f',rough=.6)
    for x,y,rz in((.45,-.10,25),(.12,-.32,-20)):
        e=E('bud');join(sell(.085,.080,.080,2.2,m,(0,0,.0)),e);join(tube([(.03,0,-.03),(.05,0,-.16),(.055,0,-.30)],.034,m),e);join(sell(.045,.052,.052,2,t,(-.09,0,.01)),e);join(cyl(.026,.004,mat('gr','#222325',rough=.8),(.055,0,-.334),bev=0),e);e.rotation_euler=(math.radians(82),0,math.radians(rz));e.location=(x,y,.082)
def speaker(col,r,h):
    c=cloth('spk',col,120);lathe([(.001,.0),(r*.86,.0),(r*.97,.035),(r,.12),(r,h*.5),(r,h-.14),(r*.975,h-.05),(r*.90,h-.012),(r*.84,h)],c,(0,0,.02));w=mat('stp','#f2f1ed',rough=.35,coat=.3);cyl(r*.845,.03,w,(0,0,h+.012),bev=.01);bm=bmesh.new()
    cyl(r*.88,.03,mat('rb','#2b2b2c',rough=.9),(0,0,.012));ic=mat('ic','#9a9c9e',rough=.5)
    for x,y,ww,hh in((-r*.45,0,r*.22,.018),(r*.45,0,r*.22,.018),(r*.45,0,.018,r*.22)):plate('i',ww,hh,.004,.005,ic,None,0,1,(x,y,h+.028))
    o=lathe([(.001,0),(r*.09,0),(r*.09,.004),(.001,.004)],ic,(0,0,h+.026),sub=2)
def mouse(col):
    m=mat('ms',col,rough=.25,coat=.5);o=sell(.29,.565,.215,2.5,m,(0,0,.02),2.35);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(0,0,1),clear_inner=True);bm.to_mesh(o.data);bm.free();A=alu('#cfd1d3',.28);q=sell(.284,.558,.05,3,A,(0,0,.045),2.35);plate('sm',.006,.42,.003,.002,mat('sl','#a9abad',rough=.6),None,0,1,(0,.30,.196))
W0,WS,WN,WG,WR='out/screen.png','out/wave_sand.png','out/wave_night.png','out/wave_green.png','out/wave_rose.png'
def C(loc,look,lens,f=1.2,foc=None):return lambda:cam(loc,look,lens,f,foc)
LC=C((-1.7,-10.2,3.9),(.02,0,.86),89,1.0,(0,-.6,.4));LB=lambda:cam((6.4,7.6,3.4),(.05,.3,.90),86,1.0,(.2,1,.8))
def nabda(col,back,wall,lens,off=0.0):
    def f():
        p=phone_(col,back,wall,lens,off);stand_lean(p,1.475,14,.36,-.02,-16);q=phone_(col,back,wall,lens,off);q.rotation_euler=(math.radians(76),0,math.radians(180+14));q.location=(-.42,.30,.735);block(.5,.22,.5,-.42,.62,14);block(.5,.22,.42,.44,.33,-16)
    return f
def nabda2(col,back,wall,lens,off=0.0):
    def f():
        q=phone_(col,back,wall,lens,off);q.rotation_euler=(math.pi,0,math.radians(28));q.location=(0,0,.075)
    return f
def tab(W_,H_,col,wall,pen=True):
    def f():
        t=tablet_(W_,H_,col,wall);stand_lean(t,H_,20,0,.1,-14);block(.9,.4,.55,.15,.78,-14)
        if pen:pencil(-1.0,-.75,-8)
    return f
R={
'nawa-air-14':[(lambda:lap('#cfd1d3',W0),LC),(lambda:lap('#cfd1d3',W0,rz=0,open_=100),LB)],
'nawa-pro-14':[(lambda:lap('#6a6d72',WN),LC),(lambda:lap('#6a6d72',WN,rz=0,open_=100),LB)],
'rimal-15':[(lambda:lap('#dcc3a1',WS,W=3.40,D=2.36),LC),(lambda:lap('#dcc3a1',WS,rz=0,open_=100,W=3.40,D=2.36),LB)],
'sahm-16':[(lambda:lap('#3d4046',WR,W=3.57,D=2.48),LC),(lambda:lap('#3d4046',WR,rz=0,open_=100,W=3.57,D=2.48),LB)],
'nawa-mini-13':[(lambda:lap('#8fa3b5',WG,W=3.0,D=2.14),LC),(lambda:lap('#8fa3b5',WG,rz=0,open_=100,W=3.0,D=2.14),LB)],
'nabda-2':[(nabda('#a9c0bd','#8fb0ab',WG,2,.12),C((-.75,-5.0,1.75),(0,.1,.72),80,1.3,(.2,0,.8))),(nabda2('#a9c0bd','#8fb0ab',WG,2),C((-1.0,-3.4,2.7),(0,.04,.03),80,1.4,(0,.1,.08)))],
'nabda-2-pro':[(nabda('#b8b1a6','#3a3b3e',WN,3,.1),C((-.75,-5.0,1.75),(0,.1,.72),80,1.3,(.2,0,.8))),(nabda2('#b8b1a6','#3a3b3e',WN,3),C((-1.0,-3.4,2.7),(0,.04,.03),80,1.4,(0,.1,.08)))],
'nabda-lite':[(nabda('#e9b7a3','#e79a80',WR,1,.1),C((-.75,-5.0,1.75),(0,.1,.72),80,1.3,(.2,0,.8))),(nabda2('#e9b7a3','#e79a80',WR,1),C((-1.0,-3.4,2.7),(0,.04,.03),80,1.4,(0,.1,.08)))],
'loh-11':[(tab(2.48,1.78,'#cfd1d3',WR),C((-1.4,-8.2,2.9),(-.02,.1,.80),92,1.1,(0,0,.8)))],
'loh-13':[(tab(2.81,2.15,'#6a6d72',W0),C((-1.4,-9.4,3.2),(-.02,.1,.92),92,1.1,(0,0,.9)))],
'hams-h1':[(lambda:(put(headphones('#e9e3d8','#d9cfbf','#cfc8bc'),(0,0,.115),(0,0,34)),hpstand()),C((-.9,-6.4,2.2),(0,0,1.0),80,1.2,(-.3,-.4,.8)))],
'hams-one':[(lambda:(put(headphones('#5f7d70','#3f5349','#b8b1a0'),(0,0,.115),(0,0,-30)),hpstand()),C((.6,-6.4,2.2),(0,0,1.0),80,1.2,(.3,-.4,.8)))],
'hams-buds':[(lambda:buds('#f6f5f1'),C((-.45,-3.3,1.35),(.07,.02,.20),80,1.5,(.1,0,.2)))],
'sada-speaker':[(lambda:speaker('#8a8f94',.62,1.35),C((-.8,-6.2,2.7),(0,0,.68),80,1.2,(0,-.5,.9)))],
'sada-mini':[(lambda:speaker('#c26f4e',.50,.72),C((-.7,-4.4,2.1),(0,0,.36),80,1.2,(0,-.45,.5)))],
'ofoq-27':[(lambda:put(monitor_(6.12,W0,False),(0,0,0),(0,0,-14)),C((-2.4,-21,5.4),(0,0,2.42),82,.9,(0,-.3,2.6)))],
'ofoq-32':[(lambda:put(monitor_(7.14,WN,True),(0,0,0),(0,0,14)),C((2.6,-24.5,6),(0,0,2.72),82,.9,(0,-.3,2.9)))],
'naqra-keyboard':[(lambda:put(keyboardx('#d3d5d7'),(0,0,0),(0,0,-20)),C((-.9,-6.6,4.9),(0,0,.05),92,1.2,(0,-.2,.1)))],
'naqra-mouse':[(lambda:put_mouse(),C((-.9,-3.9,2.2),(0,0,.12),104,1.4,(0,-.2,.2)))]}
def put_mouse():
    b=set(bpy.data.objects);mouse('#f7f6f3');e=E('m')
    for o in set(bpy.data.objects)-b:
        if o!=e and not o.parent:o.parent=e
    e.rotation_euler=(0,0,math.radians(-32))

def two(*f):return lambda:[g() for g in f]
def at(mk,x,y,rz):
    def f():L=mk();L.location=(x,y,0);L.rotation_euler=(0,0,math.radians(rz))
    return f
air=lambda:lap('#cfd1d3',W0);rim=lambda:lap('#dcc3a1',WS,W=3.40,D=2.36)
mini=lambda:lap('#8fa3b5',WG,W=3.0,D=2.14)
def grp(mk,x,y,rz=0):
    def f():
        b=set(bpy.data.objects);mk();e=E('g')
        for o in set(bpy.data.objects)-b:
            if o!=e and not o.parent:o.parent=e
        e.location=(x,y,0);e.rotation_euler=(0,0,math.radians(rz))
    return f
hone=lambda:(put(headphones('#5f7d70','#3f5349','#b8b1a0'),(0,0,.115),(0,0,-30)),hpstand())
hcream=lambda:(put(headphones('#e9e3d8','#d9cfbf','#cfc8bc'),(0,0,.115),(0,0,28)),hpstand())
ST={
'st-nawa-air-14':(1400,1120,lambda:lap('#cfd1d3',W0,rz=0,open_=106),C((8.4,-8.0,1.9),(.05,.05,.80),86,6,(.9,-.6,.5)),0,1,318),
'st-rimal-15':(1400,1120,lambda:lap('#dcc3a1',WS,rz=0,open_=106,W=3.40,D=2.36),C((0,-10.6,2.5),(0,0,.98),84,1.1,(0,.2,.9)),0,1,212),
'st-nawa-pro-14':(1400,1120,two(lambda:put(monitor_(5.0,W0,True),(-2.1,3.0,0),(0,0,10)),at(lambda:lap('#6a6d72',WN),.35,-1.0,-18)),C((-1.5,-12.6,3.9),(.1,-.4,1.0),72,.9,(.3,-1.2,.9)),0,1.5,212),
'st-sahm-16':(1400,1120,lambda:lap('#3d4046',WR,rz=-32,W=3.57,D=2.48),C((-3.3,-5.6,2.5),(.02,.05,.80),50,1.1,(.1,.1,.4)),0,1,212),
'cat-laptops':(1200,1300,lambda:lap('#6a6d72',WN),C((-1.7,-10.2,3.9),(.02,0,.95),76,1.0,(0,-.6,.4)),.12,1,212),
'cat-phones':(1200,1300,nabda('#a9c0bd','#8fb0ab',WG,2,.12),C((-.75,-5.0,1.75),(0,.1,.76),66,1.3,(.2,0,.8)),.13,1,212),
'cat-tablets':(1200,1300,tab(2.48,1.78,'#cfd1d3',WR),C((-1.4,-8.2,2.9),(-.05,.1,.78),78,1.1,(0,0,.8)),.13,1,212),
'cat-audio':(1200,1300,two(grp(hcream,-.62,.1),grp(lambda:speaker('#c26f4e',.50,.72),.92,-.42),grp(lambda:speaker('#8a8f94',.42,1.05),1.2,1.0)),C((-.5,-7.6,2.6),(.18,0,.98),62,1.6,(0,-.4,.8)),.14,1,212),
'cat-monitors':(1200,1300,lambda:put(monitor_(6.12,W0,False),(0,0,0),(0,0,-14)),C((-2.4,-21,5.4),(0,0,2.42),82,.9,(0,-.3,2.6)),.12,2.2,212),
'cat-accessories':(1200,1300,two(lambda:put(keyboardx('#d3d5d7'),(-.25,.15,0),(0,0,-14)),lambda:put_mouse(1.62,-.55)),C((-.7,-6.9,4.0),(.22,0,.05),62,1.2,(0,-.2,.1)),.12,1,212),
'cat-offer':(1600,1000,hone,C((3.4,-3.9,1.55),(.0,-.0,1.02),45,2.2,(.62,-.45,.6)),0,1,212),
'cat-headphones':(1000,1200,lambda:(put(headphones('#e9e3d8','#d9cfbf','#cfc8bc'),(0,0,.115),(0,0,34)),hpstand()),C((-.9,-6.4,2.2),(0,0,1.0),70,1.2,(-.3,-.4,.8)),.02,1,212),
'cat-tablet-pen':(1000,1200,tab(2.48,1.78,'#cfd1d3',WR),C((-1.4,-8.2,3.4),(-.05,.0,.62),82,1.1,(0,0,.8)),.03,1,212),
'cta-wide':(2400,1500,two(at(mini,-1.9,0,-20),at(rim,1.95,.1,20)),C((0,-14.5,3.6),(0,0,.95),58,1.0,(0,-.6,.5)),.165,1,212),
'cta-tall':(1000,2000,two(at(mini,-.22,3.0,-13),at(rim,.12,-1.7,11)),C((0,-15.5,9.0),(0,.5,.72),60,2,(0,-.8,.5)),.155,1,212),
}
def put_mouse(x=0,y=0):
    b=set(bpy.data.objects);mouse('#f7f6f3');e=E('m')
    for o in set(bpy.data.objects)-b:
        if o!=e and not o.parent:o.parent=e
    e.rotation_euler=(0,0,math.radians(-24));e.location=(x,y,0)
for pid in (A_.ids or ST):
    W,H,mk,cm,sh,sc,az=ST[pid];s=reset(int(W*A_.k),int(H*A_.k),A_.spp);s.cycles.max_bounces=12;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.008;kit.SEG=16
    yb=9 if sc>1 else 5.2
    oak=pbr('oak','oak_veneer_03',.10,math.radians(90),.85,(.5,1.0,.93),.8);plate('desk',40,24,.32,.03,oak,None,.022,4,(0,yb-12+.2,-.16))
    wl=pbr('wall','white_stucco',.09,0,1,(.5,.55,1.12),.4,'Generated');next(n for n in wl.node_tree.nodes if n.type=='MAPPING').inputs['Scale'].default_value=(5,2.6,1);o=plate('wall',60,40,.1,.01,wl,None,0,1,(0,yb,8));o.rotation_euler=(math.pi/2,0,0)
    if pid=='st-nawa-air-14':o.rotation_euler=(math.pi/2,0,math.radians(58));o.location=(-6.5,4.2,8)
    mk();hdri('relax_inn_seaview_suite',.36,150);d=sun(az,40,'#ffe3c2',6.4,1.6);area((-6,-4,6.5),(0,0,.5),4.5,150,'#f3f7ff');area((6,2,4),(0,0,.5),2.5,60,'#ffe9d2')
    g=mat('gobo','#ffffff');side=Vector((-d.y,d.x,0)).normalized();up=side.cross(d).normalized()*-1;up=up if up.z>0 else -up
    o=plate('bar',.26*sc,40,.05,.01,g,None,0);o.location=Vector((1.7*sc,yb,2.0*sc))+d*16;o.rotation_euler=Matrix((side,up,side.cross(up))).transposed().to_euler()
    cm();s.camera.data.shift_y=sh;s.view_settings.exposure=.34;render(A_.pre+pid)
