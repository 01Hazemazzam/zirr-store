from kit2 import *
def lathe(pts,m,loc,S=128,sub=10):
    p=np.array(pts,float);n=len(p);t=np.linspace(0,n-1,(n-1)*sub+1);out=[]
    for u in t:
        i=min(int(u),n-2);f=u-i;a,b,c,d=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,n-1)];out.append(.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f**3))
    bm=bmesh.new();R=[[bm.verts.new((max(r,1e-4)*math.cos(2*math.pi*k/S),max(r,1e-4)*math.sin(2*math.pi*k/S),z)) for k in range(S)] for r,z in out]
    for a,b in zip(R,R[1:]):
        for k in range(S):bm.faces.new((a[k],a[(k+1)%S],b[(k+1)%S],b[k]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('l');bm.to_mesh(me);bm.free();smooth(me,60);o=obj('lathe',me,m);o.location=loc;return o
def tube(pts,r,m,loc=(0,0,0)):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=10;c.resolution_u=24;c.use_fill_caps=True;s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for b,q in zip(s.bezier_points,pts):b.co=q;b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o);c.materials.append(m);o.location=loc;return o
def speck(name,base,spot,rough=.42,coat=.25):
    m=mat(name,base,rough=rough,coat=coat);n=m.node_tree.nodes;l=m.node_tree.links;tc=n.new('ShaderNodeTexCoord');v=n.new('ShaderNodeTexNoise');v.inputs['Scale'].default_value=26;v.inputs['Detail'].default_value=4;l.new(tc.outputs['Object'],v.inputs[0]);r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.30;e[0].color=lin(spot);e[1].position=.35;e[1].color=lin(base);l.new(v.outputs[0],r.inputs[0]);l.new(r.outputs[0],P(m).inputs['Base Color']);return m
def cloth(name,color,scale=60):
    m=mat(name,color,rough=.9,spec=.2);n=m.node_tree.nodes;l=m.node_tree.links;t=img_node(m,'ph/rough_linen/nor_gl.jpg');tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale/40,)*3;l.new(tc.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],t.inputs[0]);nm=n.new('ShaderNodeNormalMap');nm.inputs[0].default_value=.8;l.new(t.outputs[0],nm.inputs['Color']);l.new(nm.outputs[0],P(m).inputs['Normal']);return m
def mug(loc,rot=0,base='#ebe4d8',spot='#9b8b78',s=1.0):
    m=speck('mug'+base,base,spot);e=bpy.data.objects.new('mug',None);bpy.context.collection.objects.link(e)
    a=lathe([(.001,.03),(.24,.03),(.27,.0),(.30,.0),(.35,.04),(.385,.14),(.395,.45),(.395,.85),(.393,.885),(.38,.90),(.367,.885),(.362,.85),(.36,.45),(.34,.15),(.26,.09),(.001,.085)],m,(0,0,0));c=lathe([(.001,.74),(.20,.74),(.361,.745)],mat('cof','#23110a',rough=.06,coat=.6),(0,0,0));h=tube([(.375,0,.70),(.60,0,.68),(.66,0,.47),(.58,0,.27),(.372,0,.22)],.045,m)
    for o in(a,c,h):o.parent=e
    e.location=loc;e.rotation_euler=(0,0,rot);e.scale=(s,)*3
def book(w,h,t,color,loc,rz=0,standing=False):
    e=bpy.data.objects.new('book',None);bpy.context.collection.objects.link(e);c=cloth('bk'+color,color);pg=mat('pg','#efe8da',rough=.95)
    n=pg.node_tree.nodes;l=pg.node_tree.links;tc=n.new('ShaderNodeTexCoord');wv=n.new('ShaderNodeTexWave');wv.bands_direction='Z';wv.inputs['Scale'].default_value=38;wv.inputs['Distortion'].default_value=.6;l.new(tc.outputs['Object'],wv.inputs[0]);b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.35;b.inputs['Distance'].default_value=.004;l.new(wv.outputs[0],b.inputs['Height']);l.new(b.outputs[0],P(pg).inputs['Normal'])
    P_=[plate('c1',w,h,.022,.012,c,e,.006,3,(0,0,t/2-.011)),plate('c2',w,h,.022,.012,c,e,.006,3,(0,0,-t/2+.011)),plate('sp',.03,h,t,.010,c,e,.008,3,(-w/2+.015,0,0)),plate('pp',w-.07,h-.07,t-.044,.004,pg,e,0,1,(.005,0,0))]
    if standing:e.rotation_euler=Matrix(((0,0,1),(1,0,0),(0,1,0))).to_euler()
    else:e.rotation_euler=(0,0,rz)
    e.location=loc;return e
def lamp(loc,yaw=0,on=0):
    w=mat('lampw','#efeeea',rough=.38,coat=.2);o1=lathe([(.001,.10),(.10,.10),(.62,.085),(.66,.06),(.66,.0),(.001,.0)],w,loc,sub=6);x,y,z=loc;c,s=math.cos(yaw),math.sin(yaw);tube([(x,y,z+.08),(x,y,z+1.9),(x+.08*c,y+.08*s,z+2.55),(x+.55*c,y+.55*s,z+2.95),(x+1.05*c,y+1.05*s,z+2.86)],.035,w)
    sh=lathe([(.10,.62),(.13,.60),(.17,.50),(.42,.20),(.60,.0),(.585,.0),(.41,.19),(.155,.485),(.10,.55)],w,(x+1.12*c,y+1.12*s,z+2.32));sh.rotation_euler=(0,math.radians(14)*c,0)
    bl=mat('bulb','#ffffff',emit='#ffd9a8',es=on);bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=16,radius=.17);me=bpy.data.meshes.new('b');bm.to_mesh(me);bm.free();smooth(me);b=obj('bulb',me,bl);b.location=(x+1.12*c,y+1.12*s,z+2.52)
def shelf(xc,z,width,wood,y=7.12,d=1.7):
    plate('shelf',width,d,.17,.02,wood,None,.012,3,(xc,y-d/2,z))
    w=mat('brk','#f1f0ec',rough=.4)
    for sx in(-1,1):
        q=xc+sx*(width/2-.7);tube([(q,y-.04,z-.95),(q,y-.04,z-.12),(q,y-.10,z-.095),(q,y-d+.25,z-.095)],.028,w);tube([(q,y-.05,z-.85),(q,y-d+.45,z-.10)],.02,w)
def curtain(x0,x1,y,z0,z1,folds=9,depth=.22):
    nx,nz=900,80;u=np.linspace(0,1,nx);v=np.linspace(0,1,nz);U,Vv=np.meshgrid(u,v,indexing='ij');X=x0+(x1-x0)*U;ph=U*folds*2*np.pi+1.1*np.sin(U*7);Y=y+depth*np.sin(ph)*(.75+.25*np.sin(U*19+Vv*1.5))+.05*np.sin(ph*2.3+Vv*2);X=X+.05*np.cos(ph);Z=z0+(z1-z0)*Vv
    co=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32);i=np.arange(nx*nz).reshape(nx,nz);q=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);me=bpy.data.meshes.new('cu');me.vertices.add(len(co));me.vertices.foreach_set('co',co.ravel());me.loops.add(q.size);me.loops.foreach_set('vertex_index',q.ravel().astype(np.int32));me.polygons.add(len(q));me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype=np.int32));me.update();me.polygons.foreach_set('use_smooth',np.ones(len(q),bool))
    m=cloth('cur','#f3efe6',50);n=m.node_tree.nodes;l=m.node_tree.links;tr=n.new('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=lin('#fff6e6');mx=n.new('ShaderNodeMixShader');mx.inputs[0].default_value=.45;o=next(z for z in n if z.type=='OUTPUT_MATERIAL');l.new(P(m).outputs[0],mx.inputs[1]);l.new(tr.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],o.inputs[0]);return obj('curtain',me,m)
def frame(loc,w,h,wood,img):
    e=bpy.data.objects.new('fr',None);bpy.context.collection.objects.link(e);t=.09
    for ww,hh,x,y in((w,t,0,h/2-t/2),(w,t,0,-h/2+t/2),(t,h-2*t,w/2-t/2,0),(t,h-2*t,-w/2+t/2,0)):plate('f',ww,hh,.12,.006,wood,e,.006,2,(x,y,0))
    plate('mt',w-t,h-t,.02,.002,mat('mt','#f7f4ee',rough=.95),e,0,1,(0,0,.0));p=plate('pr',(w-t)*.68,(h-t)*.70,.002,.001,mat('prm','#ffffff',rough=.8),e,0,1,(0,0,.012));m=p.data.materials[0];ti=img_node(m,img,False);m.node_tree.links.new(ti.outputs[0],P(m).inputs['Base Color']);uvxy(p,-(w-t)*.34,-(h-t)*.35,(w-t)*.68,(h-t)*.70);e.location=loc;e.rotation_euler=(math.pi/2-.06,0,0);return e
