import bpy,bmesh,math,os,numpy as np
from mathutils import Vector,Matrix,Euler
HERE=os.path.dirname(os.path.abspath(__file__))
def lin(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple(x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c)+(1,)
def reset(w=1600,h=1000,spp=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES'
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
    for d in p.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU';s.cycles.samples=spp;s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE'
    s.render.resolution_x=w;s.render.resolution_y=h;s.view_settings.view_transform='AgX'
    try:s.view_settings.look='AgX - Medium High Contrast'
    except Exception as e:print(e)
    s.world=bpy.data.worlds.new('w');s.world.use_nodes=True;return s
def mat(name,color,metal=0,rough=.5,coat=0,emit=None,es=0,img=None,spec=.5):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED');i=b.inputs
    i['Base Color'].default_value=lin(color);i['Metallic'].default_value=metal;i['Roughness'].default_value=rough;i['Coat Weight'].default_value=coat;i['Specular IOR Level'].default_value=spec
    if emit:i['Emission Color'].default_value=lin(emit);i['Emission Strength'].default_value=es
    if img:
        t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img,check_existing=True);l.new(t.outputs[0],i['Emission Color']);i['Emission Strength'].default_value=es
    return m
def brushed(m,scale=900,strength=.04):
    n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=scale;u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=strength;u.inputs['Distance'].default_value=.002
    c=n.new('ShaderNodeTexCoord');l.new(c.outputs['Object'],t.inputs['Vector']);l.new(t.outputs[0],u.inputs['Height']);l.new(u.outputs[0],b.inputs['Normal']);return m
def obj(name,me,m,parent=None):
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    if m:me.materials.append(m)
    if parent:o.parent=parent
    return o
def smooth(me,a=35):
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(a))
SEG=16
def plate(name,w,h,t,r,m,parent=None,bev=.01,seg=4,loc=(0,0,0)):
    """rounded-rectangle slab in XY, thickness t along Z, centred"""
    bm=bmesh.new();vs=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for k in range(SEG+1):
            a=math.radians(a0+k*90/SEG);vs.append(bm.verts.new((cx+math.cos(a)*r,cy+math.sin(a)*r,-t/2)))
    f=bm.faces.new(vs);e=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,vec=(0,0,t),verts=[v for v in e['geom'] if isinstance(v,bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bev:
        ed=[x for x in bm.edges if abs(x.verts[0].co.z-x.verts[1].co.z)<1e-6];bmesh.ops.bevel(bm,geom=ed,offset=min(bev,t*.49),segments=seg,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();smooth(me);o=obj(name,me,m,parent);o.location=loc;return o
def screen(name,w,h,img,es,parent,loc,r=.05):
    o=plate(name,w,h,.002,r,mat(name,'#000000',rough=.12,img=img,es=es),parent,bev=0,loc=loc);me=o.data
    uv=me.uv_layers.new();
    for lp in me.loops:
        c=me.vertices[lp.vertex_index].co;uv.data[lp.index].uv=(c.x/w+.5,c.y/h+.5)
    return o
def laptop(w=3.12,d=2.18,t=.11,body='#aebbc4',key='#15181c',img=None,es=1.6,open_=112,rough=.33):
    root=bpy.data.objects.new('laptop',None);bpy.context.collection.objects.link(root)
    al=brushed(mat('alu',body,metal=1,rough=rough));km=mat('key',key,rough=.55);well=mat('well','#0a0b0d',rough=.7);gl=mat('glass','#020203',rough=.08,coat=1)
    plate('base',w,d,t,.11,al,root,.022,5,(0,0,t/2+.012))
    top=t+.012
    kw,kh=w*.87,d*.46;ky=d*.16
    plate('well',kw+.05,kh+.05,.004,.05,well,root,0,1,(0,ky,top))
    cols=[[1]*14,[1]*13+[1.5],[1.5]+[1]*12+[1.2],[1.8]+[1]*11+[1.9],[2.3]+[1]*10+[2.4],[1,1,1,1.25,5.6,1.25,1,1,1,1]]
    bm=bmesh.new();rh=kh/len(cols)
    for i,row in enumerate(cols):
        s=sum(row);x=-kw/2;hh=rh*(.62 if i==0 else 1.07)
        y=ky+kh/2-(0 if i==0 else rh*.62+(i-1)*rh*1.076)
        for u in row:
            ww=u/s*kw;g=.028;M=Matrix.Translation((x+ww/2,y-hh/2,top+.012))@Matrix.Diagonal((ww-g,hh-g,.018,1));bmesh.ops.create_cube(bm,size=1,matrix=M);x+=ww
    bmesh.ops.bevel(bm,geom=[e for e in bm.edges],offset=.006,segments=2,affect='EDGES')
    me=bpy.data.meshes.new('keys');bm.to_mesh(me);bm.free();smooth(me);obj('keys',me,km,root)
    pad=brushed(mat('pad',body,metal=1,rough=rough+.08));plate('padgap',w*.405,d*.295,.003,.05,well,root,0,1,(0,-d*.29,top));plate('pad',w*.4,d*.285,.006,.045,pad,root,.002,2,(0,-d*.29,top+.001))
    lid=bpy.data.objects.new('lid',None);bpy.context.collection.objects.link(lid);lid.parent=root;lid.location=(0,d/2-.03,top+.005);lid.rotation_euler=(math.radians(open_),0,0)
    H=d*.99  # lid lies along -y when closed; stands along +y local after rotation
    plate('lid',w,H,.05,.11,al,lid,.018,5,(0,H/2,0));plate('bezel',w-.04,H-.04,.006,.095,gl,lid,.002,2,(0,H/2,.027))
    screen('scr',w-.17,H-.2,img,es,lid,(0,H/2+.03,.0315),.045)
    c=bpy.data.meshes.new('hinge');bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=32,radius1=.05,radius2=.05,depth=w*.74,matrix=Matrix.Rotation(math.pi/2,4,'Y'));bm.to_mesh(c);bm.free();smooth(c);h=obj('hinge',c,mat('hg','#0c0d10',rough=.5,metal=.6),root);h.location=(0,d/2-.045,top-.015)
    return root
def cam(loc,look,lens=50,fstop=None,focus=None):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();c.lens=lens
    if fstop:c.dof.use_dof=True;c.dof.aperture_fstop=fstop;c.dof.focus_distance=(Vector(focus or look)-Vector(loc)).length
    bpy.context.scene.camera=o;return o
def sun(az,el,color,power,angle=1.0):
    L=bpy.data.lights.new('sun','SUN');L.energy=power;L.color=lin(color)[:3];L.angle=math.radians(angle);o=bpy.data.objects.new('sun',L);bpy.context.collection.objects.link(o)
    d=Vector((math.cos(math.radians(el))*math.cos(math.radians(az)),math.cos(math.radians(el))*math.sin(math.radians(az)),math.sin(math.radians(el))));o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();return d
def area(loc,look,size,power,color='#ffffff',sy=None):
    L=bpy.data.lights.new('a','AREA');L.energy=power;L.color=lin(color)[:3];L.size=size
    if sy:L.shape='RECTANGLE';L.size_y=sy
    o=bpy.data.objects.new('a',L);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def sky(stops,strength=1,sundir=None,glow='#ffb070',gs=0,power=18):
    nt=bpy.context.scene.world.node_tree;n=nt.nodes;l=nt.links;n.clear();o=n.new('ShaderNodeOutputWorld');b=n.new('ShaderNodeBackground');b.inputs[1].default_value=strength;l.new(b.outputs[0],o.inputs[0])
    tc=n.new('ShaderNodeTexCoord');sp=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Generated'],sp.inputs[0]);r=n.new('ShaderNodeValToRGB');l.new(sp.outputs[2],r.inputs[0]);e=r.color_ramp.elements
    while len(e)>1:e.remove(e[-1])
    e[0].position=stops[0][0];e[0].color=lin(stops[0][1])
    for p,c in stops[1:]:x=e.new(p);x.color=lin(c)
    out=r.outputs[0]
    if sundir and gs:
        d=n.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';d.inputs[1].default_value=sundir;l.new(tc.outputs['Generated'],d.inputs[0]);c=n.new('ShaderNodeMath');c.operation='MAXIMUM';c.inputs[1].default_value=0;l.new(d.outputs['Value'],c.inputs[0]);pw=n.new('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=power;l.new(c.outputs[0],pw.inputs[0])
        bg=n.new('ShaderNodeBackground');bg.inputs[0].default_value=lin(glow);ml=n.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=gs;l.new(pw.outputs[0],ml.inputs[0]);l.new(ml.outputs[0],bg.inputs[1]);a=n.new('ShaderNodeAddShader');l.new(b.outputs[0],a.inputs[0]);l.new(bg.outputs[0],a.inputs[1]);l.new(a.outputs[0],o.inputs[0])
    l.new(out,b.inputs[0])
def vnoise(x,y,seed):
    r=np.random.default_rng(seed);g=r.random((256,256));xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);fx=x-xi;fy=y-yi;fx=fx*fx*fx*(fx*(fx*6-15)+10);fy=fy*fy*fy*(fy*(fy*6-15)+10)
    a=g[xi%256,yi%256];b=g[(xi+1)%256,yi%256];c=g[xi%256,(yi+1)%256];d=g[(xi+1)%256,(yi+1)%256];return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
FAR=[1.0]
def dune_h(x,y,seed=3):
    big=vnoise(x*.045+7,y*.06+3,seed)*9-4.2
    ridge=1-np.abs(2*vnoise(x*.028+1.3+.012*y,y*.05+9,seed+1)-1);far=np.clip((y-5)/30,0,1);z=(big*.5+ridge**2.2*7)*far*FAR[0]
    z+=(vnoise(x*.35,y*.35,seed+2)-.5)*.35
    wx=x*.55+y*1.0+1.1*vnoise(x*.42,y*.42,seed+3)+.5*vnoise(x*1.1,y*1.1,seed+4);ph=(wx*2.3)%1.0
    rip=np.where(ph<.68,ph/.68,(1-ph)/.32);rip=rip*rip*(3-2*rip);amp=.05+.05*vnoise(x*.3+4,y*.3,seed+5)
    return z+rip*amp
def dune(color='#d9a56f',haze='#e8a070',haze_d=(25,120),flat=None,seed=3):
    # polar-ish grid: dense near camera
    N=1500;u=np.linspace(-1,1,N);v=np.linspace(0,1,N);U,Vv=np.meshgrid(u,v,indexing='ij');Y=-9+130*Vv**2.3+4*Vv;X=U*(9+Y*0+95*Vv**1.8)
    Z=dune_h(X,Y,seed)
    if flat:
        fx,fy,rad,z0,rx=flat;D=np.sqrt(((X-fx)/rx)**2+(Y-fy)**2);m=np.clip((D-rad)/(1.0),0,1);m=m*m*(3-2*m);Z=Z*m+(z0+(Z-Z.mean())*0+.25*(dune_h(X,Y,seed)-.05-vnoise(X*.35,Y*.35,seed+2)*0)*0)*(1-m)
    co=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32);idx=np.arange(N*N).reshape(N,N);q=np.stack([idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]],-1).reshape(-1,4)
    me=bpy.data.meshes.new('dune');me.vertices.add(len(co));me.vertices.foreach_set('co',co.ravel());me.loops.add(q.size);me.loops.foreach_set('vertex_index',q.ravel().astype(np.int32));me.polygons.add(len(q));me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype=np.int32));me.update();me.polygons.foreach_set('use_smooth',np.ones(len(q),bool))
    m=mat('sand',color,rough=.92,spec=.15);n=m.node_tree.nodes;l=m.node_tree.links;b=next(k for k in n if k.type=='BSDF_PRINCIPLED');o=next(k for k in n if k.type=='OUTPUT_MATERIAL')
    tc=n.new('ShaderNodeTexCoord');g=n.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=70;g.inputs['Detail'].default_value=3;l.new(tc.outputs['Object'],g.inputs[0]);bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.35;bu.inputs['Distance'].default_value=.012;l.new(g.outputs[0],bu.inputs['Height']);l.new(bu.outputs[0],b.inputs['Normal'])
    g2=n.new('ShaderNodeTexNoise');g2.inputs['Scale'].default_value=160;l.new(tc.outputs['Object'],g2.inputs[0]);r=n.new('ShaderNodeValToRGB');c=lin(color);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[0].color=tuple(k*.62 for k in c[:3])+(1,);r.color_ramp.elements[1].position=.7;r.color_ramp.elements[1].color=tuple(min(1,k*1.22) for k in c[:3])+(1,);l.new(g2.outputs[0],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color'])
    cd=n.new('ShaderNodeCameraData');mr=n.new('ShaderNodeMapRange');mr.inputs[1].default_value=haze_d[0];mr.inputs[2].default_value=haze_d[1];mr.inputs[4].default_value=.92;l.new(cd.outputs['View Distance'],mr.inputs[0]);em=n.new('ShaderNodeEmission');em.inputs[0].default_value=lin(haze);em.inputs[1].default_value=1;mx=n.new('ShaderNodeMixShader');l.new(mr.outputs[0],mx.inputs[0]);l.new(b.outputs[0],mx.inputs[1]);l.new(em.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],o.inputs[0])
    return obj('dune',me,m)
def render(name):
    s=bpy.context.scene;s.render.image_settings.file_format='PNG';s.render.filepath=os.path.join(HERE,'out',name+'.png');bpy.ops.render.render(write_still=True);print('DONE',name,flush=True)
