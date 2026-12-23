import re
src=open('waves.py').read();body=src[:src.index("im=ramp(y*.9")];rest=src[src.index("L=[("):]
PAL={'blue':None,
'sand':(['#f7e7cf','#efcfa3','#d99a63'],[['#e9b987','#c97f4e','#8a4a33'],['#f4d3a6','#dca066','#a55f3f'],['#fff1dc','#f0b98a','#b8694b'],['#d7835a','#a34a3d','#5a2230'],['#7a3b3a','#4c2030','#27101f'],['#4f2a35','#2d1624','#180a16'],['#3a1d2a','#1f0f1c','#0f0710']]),
'night':(['#0d0b26','#2a1f5c','#5b3fa0'],[['#3a2a86','#221a5c','#0f0b30'],['#6a4bc4','#3d2b8a','#1a1346'],['#ff9ec4','#d1549f','#5a2280'],['#a26bff','#5f38c4','#2a1a6a'],['#2f7fd1','#1d4c9a','#0d1f55'],['#1c3f8a','#12265c','#080f30'],['#131f55','#0b1236','#04071a']]),
'green':(['#e4efd9','#bcd9a9','#86b57f'],[['#8fc08a','#5a9466','#2f6650'],['#bfe0a0','#7fb27a','#3f7d5c'],['#fff0c2','#f0c46a','#c98a3a'],['#4f9a78','#2a6e5c','#12443f'],['#2c7a70','#16504f','#0a2f34'],['#1b5a58','#0f3a3f','#062127'],['#12403f','#0a282c','#04161a']]),
'rose':(['#fde7e4','#f6c2c0','#e58d99'],[['#f2a3a6','#d86f86','#973e66'],['#ffd0c2','#f29a92','#c7576f'],['#fff3e6','#ffc7a3','#ee8a6e'],['#c94f78','#8e2f66','#4a1a4a'],['#6f3a86','#452560','#23123a'],['#4a2a68','#2c1945','#150b26'],['#33204f','#1e1233','#0d071a']])}
G=dict()
for nm,p in PAL.items():
    if p is None:continue
    sky,cols=p;r=rest
    for c in cols:
        r=re.sub(r"\['#\w{6}','#\w{6}','#\w{6}'(?:,'#\w{6}')?\]","@@",r,count=0) if '@@' not in r else r
    for c in cols:r=r.replace('@@',repr(c),1)
    exec(body+"im=ramp(y*.9+x*.15,%r)\n"%sky+r.replace("out/wave0.png",f"out/wave_{nm}.png"),{})
