import json,os,urllib.request as u
H={'User-Agent':'asset-fetch/1.0'}
def get(url,p):
    if os.path.exists(p):return
    os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(u.urlopen(u.Request(url,headers=H),timeout=120).read())
def files(a):return json.loads(u.urlopen(u.Request('https://api.polyhaven.com/files/'+a,headers=H),timeout=60).read())
for a in 'potted_plant_04 potted_plant_02 ceramic_vase_04 ceramic_vase_01 decorative_book_set_01 round_spectacles'.split():
    b=files(a)['blend']['2k']['blend'];get(b['url'],f'ph/{a}/{a}.blend')
    for k,v in b['include'].items():get(v['url'],f'ph/{a}/{k}')
    print(a,len(b['include']))
for a in 'oak_veneer_03 oak_veneer_05 smoked_walnut_veneer white_stucco rough_linen'.split():
    f=files(a)
    for m in('Diffuse','Rough','nor_gl'):
        if m in f:get(f[m]['4k']['jpg']['url'],f'ph/{a}/{m}.jpg')
    print(a,[m for m in f][:12])
for a in 'relax_inn_seaview_suite small_empty_room_1'.split():get(files(a)['hdri']['4k']['hdr']['url'],f'ph/{a}.hdr')
