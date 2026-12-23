from kit import *
import json
def P(m):return next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
def img_node(m,path,noncolor=True):
    t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.join(HERE,path),check_existing=True)
    if noncolor:t.image.colorspace_settings.name='Non-Color'
    return t
def uvxy(o,x0,y0,w,h):
    me=o.data;uv=me.uv_layers.new(name='UV') if not me.uv_layers else me.uv_layers[0]
    n=len(me.loops);vi=np.empty(n,np.int32);me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)[vi]
    out=np.stack([(co[:,0]-x0)/w,(co[:,1]-y0)/h],-1).astype(np.float32);uv.data.foreach_set('uv',out.ravel())
def cut(o,c):
    m=o.modifiers.new('b','BOOLEAN');m.object=c;m.operation='DIFFERENCE';m.solver='EXACT';c.hide_render=True;c.hide_viewport=False;c.display_type='WIRE'
def bake(o):
    dg=bpy.context.evaluated_depsgraph_get();dg.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me
    for m in list(o.data.materials):pass
    smooth(me,28)
def slotcut(w,h,dep,loc,rot,m):
    o=plate('cut',w,h,dep,min(w,h)/2-.0005,m,None,0,1,loc);o.rotation_euler=rot;return o
def alu(color,rough):
    m=mat('alu',color,metal=1,rough=rough);n=m.node_tree.nodes;l=m.node_tree.links;b=P(m)
    tc=n.new('ShaderNodeTexCoord');z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=260;z.inputs['Detail'].default_value=2;l.new(tc.outputs['Object'],z.inputs[0]);u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=.05;u.inputs['Distance'].default_value=.0012;l.new(z.outputs[0],u.inputs['Height']);l.new(u.outputs[0],b.inputs['Normal'])
    mr=n.new('ShaderNodeMapRange');mr.inputs[3].default_value=rough-.006;mr.inputs[4].default_value=rough+.008;z2=n.new('ShaderNodeTexNoise');z2.inputs['Scale'].default_value=3;l.new(tc.outputs['Object'],z2.inputs[0]);l.new(z2.outputs[0],mr.inputs[0]);l.new(mr.outputs[0],b.inputs['Roughness']);return m
def laptop2(img,body='#c9cbcd',es=1.0,open_=110,rough=.3,W=3.126,D=2.212):
    import kit;kit.SEG=40
    root=bpy.data.objects.new('laptop',None);bpy.context.collection.objects.link(root);col=[]
    T=.112;F=.018;top=F+T
    A=alu(body,rough);dark=mat('dark','#050506',rough=.6);blk=mat('blk','#0b0b0c',rough=.45)
    # body: soft bottom edge, crisp top edge
    b=plate('base',W,D,T,.115,A,None,0,1,(0,0,F+T/2))
    bv=b.data;bm=bmesh.new();bm.from_mesh(bv)
    lo=[e for e in bm.edges if all(v.co.z<-T/2+1e-5 for v in e.verts) and len(e.link_faces)==2];bmesh.ops.bevel(bm,geom=lo,offset=.05,segments=10,profile=.55,affect='EDGES')
    hi=[e for e in bm.edges if all(v.co.z>T/2-1e-5 for v in e.verts)];bmesh.ops.bevel(bm,geom=hi,offset=.007,segments=4,profile=.5,affect='EDGES');bm.to_mesh(bv);bm.free()
    u=.1885;KW=14.5*u;KH=6*u;kx=0;kyT=D/2-.165;kyc=kyT-KH/2
    b.data.materials.append(dark)
    well=plate('w',KW+.022,KH+.022,.06,.03,dark,None,0,1,(0,kyc,top-.018+.03));cut(b,well);col.append(well)
    PW,PH=1.33,.80;py=-D/2+.055+PH/2
    pg=plate('pg',PW+.008,PH+.008,.03,.036,dark,None,0,1,(0,py,top-.006+.015));cut(b,pg);col.append(pg)
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=96,v_segments=48,radius=1,matrix=Matrix.Translation((0,-D/2-.018,top+.020))@Matrix.Diagonal((.31,.046,.036,1)));me=bpy.data.meshes.new('nt');bm.to_mesh(me);bm.free();me.materials.append(A);nt=bpy.data.objects.new('nt',me);bpy.context.collection.objects.link(nt);cut(b,nt);col.append(nt)
    hg=plate('hgcut',W*.80,.10,.09,.02,dark,None,0,1,(0,D/2-.02,top));cut(b,hg);col.append(hg)
    R=(math.pi/2,0,math.pi/2);pz=F+T*.56
    for y in(.62,.44):                        # left: two slots, audio
        c=slotcut(.088,.030,.14,(-W/2,y,pz),R,dark);cut(b,c);col.append(c)
    c=slotcut(.0375,.0375,.14,(-W/2,.24,pz),R,dark);cut(b,c);col.append(c)
    c=slotcut(.088,.030,.14,(W/2,.62,pz),R,dark);cut(b,c);col.append(c)
    c=plate('hd',.150,.050,.14,.010,dark,None,0,1,(W/2,.36,pz));c.rotation_euler=R;cut(b,c);col.append(c)
    bake(b);b.parent=root
    for c in col:bpy.data.objects.remove(c)
    for x,y in((-W/2+.045,.62),(-W/2+.045,.44),(W/2-.045,.62)):   # connector tongues
        o=plate('tg',.058,.007,.05,.003,blk,root,0,1,(x,y,pz));o.rotation_euler=R
    lin_=mat('port','#8d9095',metal=1,rough=.35);o=plate('hdl',.118,.018,.06,.003,blk,root,0,1,(W/2-.05,.36,pz+.004));o.rotation_euler=R
    for q,(dw,dh,oy,oz) in enumerate(((.146,.005,0,.0215),(.146,.005,0,-.0215),(.005,.046,.0715,0),(.005,.046,-.0715,0))):
        o=plate('hdf',dw,dh,.05,.0015,lin_,root,0,1,(W/2-.032,.36+oy,pz+oz));o.rotation_euler=R
    # deck speaker holes through shader
    uvxy(b,-W/2,-D/2,W,D)
    A2=A;n=A2.node_tree.nodes;l=A2.node_tree.links;h=img_node(A2,'holes.png');h.extension='CLIP';g=n.new('ShaderNodeNewGeometry');s=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Normal'],s.inputs[0]);k=n.new('ShaderNodeMath');k.operation='GREATER_THAN';k.inputs[1].default_value=.9;l.new(s.outputs[2],k.inputs[0]);ml=n.new('ShaderNodeMath');ml.operation='MULTIPLY';l.new(h.outputs[0],ml.inputs[0]);l.new(k.outputs[0],ml.inputs[1])
    bk=n.new('ShaderNodeBsdfDiffuse');bk.inputs[0].default_value=(.004,.004,.004,1);mx=n.new('ShaderNodeMixShader');o=next(z for z in n if z.type=='OUTPUT_MATERIAL');l.new(ml.outputs[0],mx.inputs[0]);l.new(P(A2).outputs[0],mx.inputs[1]);l.new(bk.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],o.inputs[0])
    # keys
    K=mat('key','#0a0a0b',rough=.42,spec=.45);n=K.node_tree.nodes;l=K.node_tree.links;t=img_node(K,'legend.png');t.interpolation='Cubic';mixc=n.new('ShaderNodeMix');mixc.data_type='RGBA';ci=[i for i in mixc.inputs if i.type=='RGBA'];co=[i for i in mixc.outputs if i.type=='RGBA'][0];ci[0].default_value=lin('#0c0c0d');ci[1].default_value=lin('#dfe2e6');l.new(t.outputs[0],mixc.inputs[0]);l.new(co,P(K).inputs['Base Color']);l.new(co,P(K).inputs['Emission Color']);em=n.new('ShaderNodeMath');em.operation='MULTIPLY';em.inputs[1].default_value=.0;l.new(t.outputs[0],em.inputs[0]);l.new(em.outputs[0],P(K).inputs['Emission Strength'])
    tc=n.new('ShaderNodeTexCoord');z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=420;l.new(tc.outputs['Object'],z.inputs[0]);bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.12;bu.inputs['Distance'].default_value=.001;l.new(z.outputs[0],bu.inputs['Height']);l.new(bu.outputs[0],P(K).inputs['Normal'])
    gap=.0265;rows=json.load(open(os.path.join(HERE,'keys.json')));kz=top-.018+.0125
    kit.SEG=10
    def key(x,y,w,h,name='k'):
        o=plate(name,w,h,.021,.021,K,root,.0045,4,(0,0,0));me=o.data;me.transform(Matrix.Translation((x,y,0)))
        co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);hi=co[:,2]>.0104;co[hi,2]-=.0  # flat cap
        o.location=(0,0,kz);uvxy(o,-KW/2,kyT-KH,KW,KH)
    for i,row in enumerate(rows):
        x=-KW/2;y=kyT-(i+.5)*u
        for w,cl in row:
            ww=w*u-gap;hh=u-gap
            if cl=='v':
                q=(hh-.010)/2;key(x+w*u/2,y+q/2+.005,ww,q);key(x+w*u/2,y-q/2-.005,ww,q)
            elif cl=='a':
                q=(hh-.010)/2;key(x+w*u/2,y,ww,hh)
            else:key(x+w*u/2,y,ww,hh)
            x+=w*u
    padm=alu(body,rough+.06);plate('pad',PW,PH,.02,.033,padm,root,.0025,3,(0,py,top-.0112))
    kit.SEG=40
    ft=mat('ft','#17181a',rough=.8)
    for x in(-1.25,1.25):
        for y in(-.85,.85):
            bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=40,radius1=.075,radius2=.085,depth=.02);me=bpy.data.meshes.new('f');bm.to_mesh(me);bm.free();smooth(me);o=obj('foot',me,ft,root);o.location=(x,y,.010)
    # lid
    lid=bpy.data.objects.new('lid',None);bpy.context.collection.objects.link(lid);lid.parent=root;lid.location=(0,D/2-.045,top+.004);lid.rotation_euler=(math.radians(open_),0,0)
    H=D-.03;LT=.036
    lp=plate('lid',W,H,LT,.115,alu(body,rough),lid,.012,6,(0,H/2+.005,0))
    gask=mat('gask','#0a0a0b',rough=.7);plate('gasket',W-.020,H-.020,.006,.106,gask,lid,.002,2,(0,H/2+.005,LT/2+.0015))
    gl=mat('glass','#010102',rough=.045,spec=.5);plate('glass',W-.034,H-.034,.004,.099,gl,lid,.0015,3,(0,H/2+.005,LT/2+.0045))
    sw=W-.034-.076;sh=sw/1.6;sy=H-.012-.062-sh/2
    s=screen('scr',sw,sh,os.path.join(HERE,img),es,lid,(0,sy,LT/2+.0062),.035);P(s.data.materials[0]).inputs['Roughness'].default_value=.10;P(s.data.materials[0]).inputs['Specular IOR Level'].default_value=.16
    for r_,m_,dz in((.0125,mat('camr','#08090c',rough=.2),.0071),(.0065,mat('caml','#0a1424',rough=.02,coat=1),.0078)):
        me=bpy.data.meshes.new('cm');bm=bmesh.new();bmesh.ops.create_circle(bm,cap_ends=True,segments=40,radius=r_);bm.to_mesh(me);bm.free();o=obj('cam',me,m_,lid);o.location=(0,sy+sh/2+.028,LT/2+dz)
    kit.SEG=16
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=48,radius1=.040,radius2=.040,depth=W*.785,matrix=Matrix.Rotation(math.pi/2,4,'Y'));me=bpy.data.meshes.new('hinge');bm.to_mesh(me);bm.free();smooth(me);o=obj('hinge',me,mat('hgm','#141516',rough=.42,metal=.3),root);o.location=(0,D/2-.038,top-.012)
    return root
def pbr(name,folder,scale,rot=0,rmul=1.0,tint=None,nstr=1,coord='Object'):
    m=mat(name,'#ffffff');n=m.node_tree.nodes;l=m.node_tree.links;b=P(m);tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;mp.inputs['Rotation'].default_value=(0,0,rot);l.new(tc.outputs[coord],mp.inputs[0])
    d=img_node(m,f'ph/{folder}/Diffuse.jpg',False);r=img_node(m,f'ph/{folder}/Rough.jpg');k=img_node(m,f'ph/{folder}/nor_gl.jpg')
    for t in(d,r,k):l.new(mp.outputs[0],t.inputs[0])
    c=d.outputs[0]
    if tint:
        hs=n.new('ShaderNodeHueSaturation');hs.inputs['Hue'].default_value=tint[0];hs.inputs['Saturation'].default_value=tint[1];hs.inputs['Value'].default_value=tint[2];l.new(c,hs.inputs['Color']);c=hs.outputs[0]
    l.new(c,b.inputs['Base Color']);mm=n.new('ShaderNodeMath');mm.operation='MULTIPLY';mm.inputs[1].default_value=rmul;l.new(r.outputs[0],mm.inputs[0]);l.new(mm.outputs[0],b.inputs['Roughness']);nm=n.new('ShaderNodeNormalMap');nm.inputs[0].default_value=nstr;l.new(k.outputs[0],nm.inputs['Color']);l.new(nm.outputs[0],b.inputs['Normal']);return m
def asset(a,loc,rot=0,scale=10,only=None):
    with bpy.data.libraries.load(os.path.join(HERE,f'ph/{a}/{a}.blend')) as (f,t):t.objects=[o for o in f.objects if only is None or o in only]
    e=bpy.data.objects.new(a,None);bpy.context.collection.objects.link(e)
    os_=[o for o in t.objects if o and o.type in('MESH','EMPTY')]
    for o in os_:
        if o.name not in bpy.context.collection.objects:bpy.context.collection.objects.link(o)
        if not o.parent:o.parent=e
    e.location=loc;e.rotation_euler=(0,0,rot);e.scale=(scale,)*3;return e,os_
def hdri(name,strength,rot=0):
    nt=bpy.context.scene.world.node_tree;n=nt.nodes;l=nt.links;n.clear();o=n.new('ShaderNodeOutputWorld');b=n.new('ShaderNodeBackground');b.inputs[1].default_value=strength;e=n.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(os.path.join(HERE,f'ph/{name}.hdr'));tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,math.radians(rot));l.new(tc.outputs['Generated'],mp.inputs[0]);l.new(mp.outputs[0],e.inputs[0]);l.new(e.outputs[0],b.inputs[0]);l.new(b.outputs[0],o.inputs[0])
