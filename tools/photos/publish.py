"""Writes the catalog record, the photo credits, the seed file and the one-time switch for a database that already runs."""
import json,re,sys; sys.path.insert(0,"tools")
import catalog
R="C:/Users/drhaz/zirr-work/"; X=catalog.X; J=lambda v:json.dumps(v,ensure_ascii=False,separators=(",",":"))
rows={r["t"][5:]:r for f in ("commons/list.json","commons/cats.json") for v in json.load(open(f,encoding="utf8")).values() for r in v}
CRED=[("macbook-air-13-m2","M2 Macbook Air Midnight model - 1.jpg"),("macbook-air-13-m2","M2 Macbook Air Starlight model.jpg"),("macbook-air-13-m2","MacBook Air (A2681) front.jpg"),("macbook-pro-14-m3","M3 Macbook Pro 14 inch Space Grey model.jpg"),("macbook-pro-16-m1-pro","MacBook Pro 16 (M1 Pro, 2021) - Wikipedia.jpg"),
 ("rog-strix-g15","ASUS ROG Strix G15 (G513QY-HQ012T)-front oblique PNr°0884.jpg"),("rog-strix-g15","ASUS ROG Strix G15 (G513QY-HQ012T)-top cover PNr°0885.jpg"),("iphone-15","IPhone 15 2024.jpg"),("iphone-15-pro-max","IPhone 15 Pro Max and the box, 2023, 02.jpg"),("galaxy-s24-ultra","Samsung Galaxy S24 Ultra and Pen with grey Background.jpg"),
 ("ipad-mini-6","IPad Mini 6 - 1.jpg"),("ipad-10","IPad 10th Generation 2024.jpg"),("sony-wh-1000xm3","Sony-WH-1000XM3-kabellose-Bluetooth-Noise-Cancelling-Kopfhoerer.4.jpg"),("sony-wh-1000xm3","Sony-WH-1000XM3-kabellose-Bluetooth-Noise-Cancelling-Kopfhoerer.2.jpg"),
 ("airpods-max","Apple airpods max 2.jpg"),("airpods-pro-2","AirPods Pro (2nd generation).jpg"),("homepod-2","HomePod 2024.jpg"),("homepod-mini","HomePod mini 2024.jpg"),("studio-display-27","Apple Studio Display 2024.jpg"),("magic-keyboard","Apple Magic Keyboard - US.jpg"),("mx-master-3s","Logitech MX Master 3S HS01.jpg")]
LIC={"CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0/","CC BY 4.0":"https://creativecommons.org/licenses/by/4.0/","CC BY-SA 3.0 de":"https://creativecommons.org/licenses/by-sa/3.0/de/deed.en"}
names={x["slug"]:(x["ar"],x["en"]) for x in X}; cred=[]
for slug,t in CRED:
    r=rows.get(t)
    if not r: print("MISSING",t,[k for k in rows if k.startswith(t[:12])][:6]); continue
    cred.append(dict(slug=slug,title=re.sub(r"\.jpe?g$","",t),author=r["by"],license=r["lic"],licenseUrl=LIC[r["lic"]],page=r["page"]))
assert {c["slug"] for c in cred}==set(names)
open(R+"src/lib/photo-credits.ts","w",encoding="utf8",newline="\n").write('/** The photographs behind the product pictures, from Wikimedia Commons. The background was changed; see tools/photos. */\nexport const photoCredits = [\n'+"".join("  { "+", ".join(f"{k}: {json.dumps(v,ensure_ascii=False)}" for k,v in dict(product=dict(ar=names[c['slug']][0],en=names[c['slug']][1])).items())+", "+", ".join(f"{k}: {json.dumps(c[k],ensure_ascii=False)}" for k in ("title","author","license","licenseUrl","page"))+" },\n" for c in cred)+"] as const;\n")
open(R+"supabase/catalog/real-products.json","w",encoding="utf8",newline="\n").write(json.dumps(dict(note="Real products. Specs come from the makers' pages listed in source. Prices, stock and costs are demo figures, not market prices.",products=[dict(slug=x["slug"],name=x["en"],specs=[[s[1],s[3]] for s in x["sp"]],source=x["source"],photos=[c["page"] for c in cred if c["slug"]==x["slug"]]) for x in X]),ensure_ascii=False,indent=1)+"\n")
keep=("slug","cat","ar","en","tar","ten","dar","den","feat","age","at","sp","va","w","pics")
data=" "+",\n ".join(J({k:x[k] for k in keep}) for x in X); assert "'" not in "" 
cols="slug text, cat text, ar text, en text, tar text, ten text, dar text, den text, feat boolean, age int, at jsonb, sp jsonb, va jsonb, w int, pics jsonb"
SUG='{"enabled":true,"suggestions_ar":["عايز لابتوب خفيف للجامعة تحت 40 ألف","قارن بين ماك بوك إير 13 M2 وماك بوك برو 14 M3","إيه سياسة الاسترجاع؟"],"suggestions_en":["A light laptop for university under 40,000","Compare MacBook Air 13 M2 and MacBook Pro 14 M3","What is the return policy?"]}'
images="""insert into public.product_images(product_id, path, alt_ar, alt_en, sort)
select p.id, '/img/p/' || p.slug || '-' || o || '.webp', a->>0, a->>1, o
from seed_products s join public.products p using (slug) cross join lateral jsonb_array_elements(s.pics) with ordinality e(a, o);
"""
s=open(R+"supabase/seed.sql",encoding="utf8").read()
s=s.replace("-- Demo data. Products, brands, prices, customers and orders are all fictional.","-- Demo data. The products are real and their specs come from the makers' pages (supabase/catalog/real-products.json).\n-- Prices, stock, costs, customers and orders are invented for the demo.")
s=re.sub(r"\('assistant','.*?',true\);",lambda m:f"('assistant','{SUG}',true);",s,flags=re.S)
s=re.sub(r"create temporary table seed_products as .*?w int\);",lambda m:f"create temporary table seed_products as select * from jsonb_to_recordset($json$[\n{data}\n]$json$::jsonb) as t({cols});",s,flags=re.S)
s=re.sub(r"insert into public\.product_images.*?(?=insert into public\.product_variants)",lambda m:images,s,flags=re.S)
s=s.replace("x.slug = 'hams-h1' and d < 28 then 1.9 else 1 end)    -- Hams H1 takes off","x.slug = 'sony-wh-1000xm3' and d < 28 then 1.9 else 1 end)    -- the Sony headphones take off").replace("v.price < 3000 and random() < .15","v.price < 10000 and random() < .15")
open(R+"supabase/seed.sql","w",encoding="utf8",newline="\n").write(s)
part=lambda a,b:s[s.index(a):s.index(b)]
ins=part("insert into public.products(category_id","-- Demo orders: 150 days").replace("from public.inventory where quantity > 0;","from public.inventory where quantity > 0 and variant_id in (select v.id from public.product_variants v join public.products p on p.id = v.product_id join seed_products using (slug));"); assert "using (slug));" in ins
MAP=[("NA14-512","MBP14M3-512"),("NA14-1T","MBP14M3-1T"),("NP14-1T","MBP14M3-512"),("NP14-2T","MBP14M3-1T"),("NM13-256","IPAD10-64"),("NM13-512","IPAD10-64"),("RM15-512","MBA13M2-256"),("SH16-1T","ROGG15-1T"),("NB2-128","IP15-128"),("NB2-256","IP15-256"),("NB2P-256","IP15PM-256"),("NB2P-512","IP15PM-512"),("NBL-128","S24U-256"),
 ("LH11-128","IPM6-64"),("LH11-256","IPM6-256"),("LH13-256","IPM6-256"),("HH1","XM3"),("HO1","APMAX"),("HB1","APP2"),("SD1","HP2"),("SDM","HPMINI"),("OF27","ASD27"),("OF32","ASD27"),("NQK1","MKEY"),("NQM1","MXM3S")]
skus={v[0] for x in X for v in x["va"]}; assert all(b in skus for _,b in MAP),[b for _,b in MAP if b not in skus]
sw=f"""-- One-time switch of a local database that still holds the first, invented catalog. Nothing is deleted:
-- the old products are hidden, and each demo order line moves to the real product that took its place.
begin;
create temporary table seed_products on commit drop as select * from jsonb_to_recordset($json$[
{data}
]$json$::jsonb) as t({cols});
update public.products set is_active = false, is_featured = false where slug in ('nawa-air-14','nawa-pro-14','nawa-mini-13','rimal-15','sahm-16','nabda-2','nabda-2-pro','nabda-lite','loh-11','loh-13','hams-h1','hams-one','hams-buds','sada-speaker','sada-mini','ofoq-27','ofoq-32','naqra-keyboard','naqra-mouse');
{ins}
update public.store_settings set value = '{SUG}' where key = 'assistant';
create temporary table sku_map(old text primary key, new text) on commit drop;
insert into sku_map values {", ".join(f"('{a}','{b}')" for a,b in MAP)};
update public.order_items i set product_id = p.id, variant_id = v.id, sku = v.sku, name_ar = p.name_ar, name_en = p.name_en, variant_ar = v.name_ar, variant_en = v.name_en, image = '/img/p/' || p.slug || '-1.webp', unit_price = v.price, discount_share = 0
from sku_map m join public.product_variants v on v.sku = m.new join public.products p on p.id = v.product_id, public.orders o where i.sku = m.old and o.id = i.order_id and o.is_demo;
update public.order_item_costs c set unit_cost = h.unit_cost from public.order_items i join public.orders o on o.id = i.order_id and o.is_demo join public.product_cost_history h on h.variant_id = i.variant_id where i.id = c.order_item_id;
with t as (select order_id, sum(line_total) sub from public.order_items group by 1),
     d as (select o.id, t.sub, case o.coupon_code when 'ZIRR10' then least(round(t.sub * .10, 2), 1500) when 'SAVE500' then 500 else 0 end disc, o.delivery_method from public.orders o join t on t.order_id = o.id where o.is_demo),
     f as (select *, case when delivery_method = 'express' then 150 when sub - disc >= 5000 then 0 else 75 end fee from d)
update public.orders o set subtotal = f.sub, discount = f.disc, delivery_fee = f.fee, total = f.sub - f.disc + f.fee from f where f.id = o.id;
with r as (select i.id, o.discount, o.subtotal, i.line_total, row_number() over (partition by i.order_id order by i.id) n, count(*) over (partition by i.order_id) c, i.order_id from public.order_items i join public.orders o on o.id = i.order_id where o.is_demo and o.discount > 0),
     s as (select *, round(discount * line_total / subtotal, 2) part from r)
update public.order_items i set discount_share = case when s.n < s.c then s.part else s.discount - coalesce((select sum(x.part) from s x where x.order_id = s.order_id and x.n < s.c), 0) end from s where s.id = i.id;
update public.payments p set amount = o.total from public.orders o where o.id = p.order_id and o.is_demo;
update public.refunds r set amount = o.subtotal - o.discount from public.orders o where o.id = r.order_id and o.is_demo;
update public.products p set sold_count = coalesce((select sum(i.quantity) from public.order_items i join public.orders o on o.id = i.order_id where i.product_id = p.id and o.status not in ('cancelled','refunded')), 0);
commit;
"""
open("commons/switch.sql","w",encoding="utf8",newline="\n").write(sw)
print(len(X),"products",sum(len(x["va"]) for x in X),"versions",len(cred),"photos")
