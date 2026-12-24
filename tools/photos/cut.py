"""Cut a product out of its photo along a hand-drawn outline. The product's own pixels are never changed.
Points are in the 1400px-grid scale: (x, y) or (x, y, corner radius)."""
import sys,math,glob
from PIL import Image,ImageDraw,ImageFilter,ImageChops
Image.MAX_IMAGE_PIXELS=None
CUTS={
"air-midnight":("M2_Macbook_Air_Midnight*",[(366,47,24),(1365,103,30),(1273,818,6),(1267,826,8),(1199,1376,34),(15,1143,20),(13,1108,8),(336,700,6),(355,692)]),
"mbp-16":("MacBook_Pro_16*Wikipedia.jpg",[(346,44,20),(1134,61,20),(1112,590,3),(1120,597,6),(1247,993,8),(1243,1027,14),(221,1008,16),(220,975,8),(342,578,5),(347,574)]),
"iphone-15-pro-max":("IPhone_15_Pro_Max_and*",[(223,36,62),(645,37,66),(651,240),(637,885,85),(119,885,95)]),
"iphone-15":("IPhone_15_2024*",[(245,96,88),(706,100,88),(679,1053,88),(227,1043,88)]),
"studio-display":("Apple_Studio_Display_2024*",[(136,59,10),(1200,82,8),(1156,612,8),(243,844,10)],[(577,752),(772,706),(890,852,14),(884,866,8),(702,931,16),(680,918,8)]),
"air-starlight":("M2_Macbook_Air_Starlight*",[(463,57,26),(1378,135,30),(1250,838,6),(1243,842,6),(1066,1355,40),(34,1052,18),(33,1022,8),(390,667,10),(409,664)]),
"air-lid":("MacBook_Air_A2681_front*",[(253,97,34),(1114,103,38),(1144,724,34),(222,726,30)]),
"keyboard":("Apple_Magic_Keyboard_-_US*",[(18,14,24),(1379,14,24),(1389,572,24),(13,574,24)]),
"rog-lid":("ASUS_ROG*top_cover*",[(68,70,14),(1329,70,14),(1332,991,12),(67,995,14)]),
"ipad-mini":("IPad_Mini_6_-_1*",[(133,45,78),(919,76,78),(976,1257,95),(73,1278,98)]),
"ipad-10":("IPad_10th*",[(291,38,55),(1032,42,55),(958,519,40),(354,518,40)]),
"mbp-14":("M3_Macbook*",[(135,95,18),(769,27,18),(873,462,2),(892,463,8),(1287,628,14),(1284,656,10),(782,1022,30),(728,1008,14),(332,712,6),(331,699),(318,699,8)]),
}
BASE={"air-starlight":(3,8),"air-midnight":(3,8),"mbp-16":(3,8),"mbp-14":(3,9)}
STAND={"studio-display"}   # the part that touches the table, for the shadow
def rounded(pts):
    out=[];n=len(pts)
    for i,p in enumerate(pts):
        x,y=p[:2]; r=p[2] if len(p)>2 else 0
        if not r: out.append((x,y)); continue
        a=pts[i-1]; b=pts[(i+1)%n]
        def to(q):
            d=math.hypot(q[0]-x,q[1]-y); k=min(r,d*.45)/d; return x+(q[0]-x)*k,y+(q[1]-y)*k
        s,e=to(a),to(b)
        for t in range(9):
            t/=8; out.append(((1-t)**2*s[0]+2*t*(1-t)*x+t*t*e[0],(1-t)**2*s[1]+2*t*(1-t)*y+t*t*e[1]))
    return out
def cut(name):
    pat,pts,*more=CUTS[name]; im=Image.open(glob.glob("commons/files/"+pat)[0]).convert("RGB")
    k=max(im.size)/1400; ss=2
    m=Image.new("L",(im.width*ss,im.height*ss)); ImageDraw.Draw(m).polygon([(x*k*ss,y*k*ss) for x,y in rounded(pts)],fill=255)
    for q in more: ImageDraw.Draw(m).polygon([(x*k*ss,y*k*ss) for x,y in rounded(q)],fill=255)
    m=m.resize(im.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(k*.45))
    bb=m.getbbox(); a,b=BASE.get(name,(0,len(pts))); base=Image.new("L",im.size); ImageDraw.Draw(base).polygon([(x*k,y*k) for x,y in rounded(more[0] if name in STAND else pts[a:b])],fill=255)
    base.crop(bb).save(f"commons/cut/{name}.base.png")
    im.putalpha(m); im=im.crop(bb); im.save(f"commons/cut/{name}.png"); return im
if __name__=="__main__":
    import os; os.makedirs("commons/cut",exist_ok=True)
    names=sys.argv[2:] or list(CUTS); s=Image.new("RGB",(900*len(names),900),(230,218,205))
    for n,x in enumerate(names):
        i=cut(x); i.thumbnail((860,860)); s.paste(i,(900*n+20,20),i)
    s.save(sys.argv[1])
