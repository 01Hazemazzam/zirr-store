from PIL import Image,ImageDraw
# speaker-hole mask for the deck: 3.126 x 2.212 dm
S=1400;W,H=int(3.126*S),int(2.212*S);im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im);p=.0125;r=.0040
for side in(-1,1):
    for i in range(8):
        x=side*(1.418+i*p)
        n=0
        y=-.02+(p/2 if i%2 else 0)
        while y<1.0:
            cx=(x+1.563)*S;cy=(1.106-y)*S;q=r*S;d.ellipse((cx-q,cy-q,cx+q,cy+q),fill=255);y+=p
im.save('holes.png')
