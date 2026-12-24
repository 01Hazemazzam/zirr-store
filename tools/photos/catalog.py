import json
L="لابتوب كمبيوتر محمول laptop notebook "; P="موبايل هاتف تليفون جوال phone mobile smartphone "; H="سماعة سماعات هيدفون headphones headset بلوتوث عزل "
def sp(*r): return [list(x) for x in r]
A="https://support.apple.com/en-us/"
def item(slug,cat,ar,en,tar,ten,dar,den,feat,age,at,s,va,w,photo,src):
    return dict(slug=slug,cat=cat,ar=ar,en=en,tar=tar,ten=ten,dar=dar,den=den,feat=feat,age=age,at=at,sp=s,va=va,w=w,photo=photo,source=src)
gb=lambda n:(f"{n} جيجابايت",f"{n} GB")
one=("النسخة الأساسية","Standard")
X=[
item("macbook-air-13-m2","laptops","ماك بوك إير 13 M2","MacBook Air 13 M2","خفيف، وبطاريته تكفي اليوم كله","Light, with battery for the whole day",
"لابتوب 13.6 بوصة وزنه 1.24 كجم. مناسب للدراسة والشغل والسفر، ومش مخصص للألعاب الثقيلة.","A 13.6-inch laptop that weighs 1.24 kg. Good for study, work and travel, and not meant for heavy games.",True,60,
{"ram":8,"ssd":256,"gpu":0,"kg":1.24,"battery_h":15,"inch":13.6,"uses":["study","work","travel"],"keywords":L+"ultrabook apple macbook ابل آبل ماك جامعة شغل"},
sp(("الشاشة","Screen","13.6 بوصة، 2560×1664","13.6-inch, 2560×1664"),("المعالج","Processor","Apple M2","Apple M2"),("الذاكرة","Memory","8 جيجابايت","8 GB"),("الوزن","Weight","1.24 كجم","1.24 kg"),("البطارية","Battery","حتى 15 ساعة تصفح","Up to 15 hours of web browsing"),("المنافذ","Ports","2 Thunderbolt، MagSafe، سماعة","2 Thunderbolt, MagSafe, headphone jack")),
[["MBA13M2-256",*gb(256),38900,41900,24,31100],["MBA13M2-512",*gb(512),45500,None,11,36400]],10,"6M9bAK5l4_o",[A+"111867"]),
item("surface-laptop-7-13","laptops","سيرفس لابتوب 13.8","Surface Laptop 13.8","شاشة لمس وحركة ناعمة","A touchscreen with smooth motion",
"الجيل السابع من سيرفس لابتوب، بشاشة لمس 13.8 بوصة وذاكرة 16 جيجابايت. معالجه Snapdragon، فاتأكد إن برامجك بتشتغل عليه.","The 7th Edition Surface Laptop, with a 13.8-inch touchscreen and 16 GB of memory. It has a Snapdragon processor, so check that your programs support it.",True,35,
{"ram":16,"ssd":512,"gpu":0,"kg":1.34,"battery_h":13,"inch":13.8,"uses":["study","work","travel"],"keywords":L+"microsoft surface مايكروسوفت سيرفس ويندوز windows"},
sp(("الشاشة","Screen","13.8 بوصة لمس، 2304×1536، حتى 120 هرتز","13.8-inch touch, 2304×1536, up to 120 Hz"),("المعالج","Processor","Snapdragon X","Snapdragon X"),("الذاكرة","Memory","16 جيجابايت","16 GB"),("الوزن","Weight","1.34 كجم","1.34 kg"),("البطارية","Battery","حتى 13 ساعة تصفح","Up to 13 hours of web browsing"),("المنافذ","Ports","2 USB-C، USB-A، سماعة، Surface Connect","2 USB-C, USB-A, headphone jack, Surface Connect")),
[["SL7-512",*gb(512),54900,59900,8,45400],["SL7-1T","1 تيرابايت","1 TB",62900,None,4,51200]],6,"Guoh4Xpv2m4",["https://learn.microsoft.com/en-us/surface/tech-specs/surface-laptop-snapdragon-tech-specs"]),
item("iphone-15","phones","آيفون 15","iPhone 15","مقاس مريح وكاميرا 48 ميجابكسل","A comfortable size and a 48 MP camera",
"موبايل بشاشة 6.1 بوصة ومنفذ USB-C. مقاوم للماء، ووزنه 171 جرام.","A phone with a 6.1-inch screen and a USB-C port. It is water resistant and weighs 171 g.",True,50,
{"ssd":128,"battery_h":20,"inch":6.1,"cameras":2,"uses":["photo","daily"],"keywords":P+"apple iphone ابل آبل ايفون آيفون"},
sp(("الشاشة","Screen","6.1 بوصة، 2556×1179","6.1-inch, 2556×1179"),("المعالج","Processor","A16 Bionic","A16 Bionic"),("الكاميرات","Cameras","48 + 12 ميجابكسل","48 + 12 MP"),("البطارية","Battery","حتى 20 ساعة فيديو","Up to 20 hours of video"),("المقاومة","Resistance","الماء والغبار (IP68)","Water and dust (IP68)"),("الشحن","Charging","USB-C و MagSafe","USB-C and MagSafe")),
[["IP15-128",*gb(128),33900,None,31,27800],["IP15-256",*gb(256),38900,None,17,31900]],12,"Slc8y6wmtQI",[A+"111831"]),
item("iphone-15-pro-max","phones","آيفون 15 برو ماكس","iPhone 15 Pro Max","شاشة كبيرة وتقريب بصري 5×","A large screen and 5x optical zoom",
"موبايل بشاشة 6.7 بوصة وإطار تيتانيوم وثلاث كاميرات. بطاريته أطول من آيفون 15، ووزنه 221 جرام.","A phone with a 6.7-inch screen, a titanium frame and three cameras. The battery lasts longer than the iPhone 15's, and it weighs 221 g.",False,50,
{"ssd":256,"battery_h":29,"inch":6.7,"cameras":3,"uses":["photo","daily","work"],"keywords":P+"apple iphone ابل آبل ايفون آيفون كاميرا"},
sp(("الشاشة","Screen","6.7 بوصة، حتى 120 هرتز","6.7-inch, up to 120 Hz"),("المعالج","Processor","A17 Pro","A17 Pro"),("الكاميرات","Cameras","48 + 12 + 12 ميجابكسل","48 + 12 + 12 MP"),("البطارية","Battery","حتى 29 ساعة فيديو","Up to 29 hours of video"),("المقاومة","Resistance","الماء والغبار (IP68)","Water and dust (IP68)"),("الشحن","Charging","USB-C","USB-C")),
[["IP15PM-256",*gb(256),58900,None,12,48900],["IP15PM-512",*gb(512),66900,None,0,55500]],5,"zxi4HT2Rww8",[A+"111828"]),
item("galaxy-s24-ultra","phones","جالاكسي S24 ألترا","Galaxy S24 Ultra","قلم وكاميرا 200 ميجابكسل","A pen and a 200 MP camera",
"موبايل بشاشة 6.8 بوصة وأربع كاميرات خلفية، ويدعم قلم S Pen. حجمه كبير، ووزنه 232 جرام.","A phone with a 6.8-inch screen, four rear cameras and S Pen support. It is a large phone and weighs 232 g.",True,95,
{"ram":12,"ssd":256,"inch":6.8,"cameras":4,"pen":True,"uses":["photo","daily","work"],"keywords":P+"samsung galaxy سامسونج جالكسي جالاكسي اندرويد android قلم"},
sp(("الشاشة","Screen","6.8 بوصة، 3120×1440، حتى 120 هرتز","6.8-inch, 3120×1440, up to 120 Hz"),("المعالج","Processor","Snapdragon 8 Gen 3","Snapdragon 8 Gen 3"),("الكاميرات","Cameras","200 + 50 + 12 + 10 ميجابكسل","200 + 50 + 12 + 10 MP"),("الذاكرة","Memory","12 جيجابايت","12 GB"),("البطارية","Battery","5000 مللي أمبير","5,000 mAh"),("الشحن","Charging","45 واط","45 W")),
[["S24U-256",*gb(256),49900,54900,14,41200],["S24U-512",*gb(512),55900,None,9,46300]],13,"aVsbUg8UPvg",["https://news.samsung.com/global/enter-the-new-era-of-mobile-ai-with-samsung-galaxy-s24-series","https://www.samsung.com/uk/support/mobile-devices/comparison-between-the-galaxy-s24-ultra-s24-plus-and-s24/"]),
item("ipad-mini-6","tablets","آيباد ميني 6","iPad mini 6","تابلت صغير تمسكه بإيد واحدة","A small tablet you can hold in one hand",
"الجيل السادس من آيباد ميني، بشاشة 8.3 بوصة ووزن 293 جرام. مناسب للقراءة والملاحظات والسفر.","The 6th generation iPad mini, with an 8.3-inch screen and a weight of 293 g. Good for reading, notes and travel.",True,70,
{"ssd":64,"battery_h":10,"inch":8.3,"kg":0.293,"uses":["study","reading","travel"],"keywords":"تابلت جهاز لوحي ايباد آيباد tablet ipad apple ابل آبل ميني"},
sp(("الشاشة","Screen","8.3 بوصة، 2266×1488","8.3-inch, 2266×1488"),("المعالج","Processor","A15 Bionic","A15 Bionic"),("الوزن","Weight","293 جرام","293 g"),("البطارية","Battery","حتى 10 ساعات تصفح أو فيديو","Up to 10 hours of web or video"),("المنافذ","Ports","USB-C","USB-C")),
[["IPM6-64",*gb(64),19900,None,19,15900],["IPM6-256",*gb(256),25900,None,10,20900]],7,"b-GxqNTloyQ",[A+"111886"]),
item("airpods-max","audio","إيربودز ماكس","AirPods Max","سماعة رأس بعزل ضوضاء","Over-ear headphones with noise cancelling",
"سماعة رأس بعزل نشط للضوضاء، وتشتغل حتى 20 ساعة في الشحنة. وزنها 386 جرام، أثقل من سماعة سوني.","Over-ear headphones with active noise cancelling and up to 20 hours per charge. They weigh 386 g, more than the Sony pair.",False,100,
{"battery_h":20,"anc":True,"wireless":True,"uses":["home","work"],"keywords":H+"apple airpods ابل آبل ايربودز"},
sp(("عزل الضوضاء","Noise cancelling","نشط","Active"),("البطارية","Battery","حتى 20 ساعة","Up to 20 hours"),("الاتصال","Connection","بلوتوث 5.0","Bluetooth 5.0"),("الوزن","Weight","386 جرام","386 g")),
[["APMAX",*one,27900,None,6,22900]],8,"ax23KYiUdJc",[A+"121205"]),
item("sony-wh-1000xm3","audio","سوني WH-1000XM3","Sony WH-1000XM3","عزل ضوضاء، وشحنة تدوم 30 ساعة","Noise cancelling, 30 hours per charge",
"سماعة رأس بعزل نشط للضوضاء، ووزنها 255 جرام. شحن 10 دقايق يكفي حوالي 5 ساعات تشغيل.","Over-ear headphones with active noise cancelling that weigh 255 g. A 10-minute charge gives about 5 hours of playback.",True,120,
{"battery_h":30,"anc":True,"wireless":True,"uses":["study","work","travel"],"keywords":H+"sony سوني xm3"},
sp(("عزل الضوضاء","Noise cancelling","نشط","Active"),("البطارية","Battery","حتى 30 ساعة مع العزل","Up to 30 hours with cancelling on"),("الاتصال","Connection","بلوتوث 4.2","Bluetooth 4.2"),("الوزن","Weight","255 جرام","255 g")),
[["XM3",*one,10900,None,6,8300]],12,"",["https://www.sony.com/electronics/support/wireless-headphones-bluetooth-headphones/wh-1000xm3/specifications","https://www.sony.co.uk/electronics/support/wireless-headphones-bluetooth-headphones/wh-1000xm3/specifications"]),
item("homepod-mini","audio","هوم بود ميني","HomePod mini","سماعة صغيرة للبيت","A small speaker for the home",
"سماعة منزلية ارتفاعها 8.4 سم، وتشتغل بالكهرباء بدون بطارية. محتاجة آيفون أو آيباد لتشغيلها أول مرة.","A home speaker 8.4 cm tall. It runs on mains power and has no battery. You need an iPhone or iPad to set it up.",False,85,
{"wireless":True,"portable":False,"uses":["home"],"keywords":"سماعة سبيكر مكبر صوت speaker بلوتوث منزل apple ابل آبل homepod هوم بود"},
sp(("المقاس","Size","8.4 × 9.8 سم","8.4 × 9.8 cm"),("الاتصال","Connection","واي فاي وبلوتوث 5.0","Wi-Fi and Bluetooth 5.0"),("الوزن","Weight","345 جرام","345 g"),("الطاقة","Supply","كهرباء فقط","Mains only")),
[["HPMINI",*one,6900,None,33,5300]],9,"sz6W3auVnHQ",[A+"111914"]),
item("studio-display-27","monitors","آبل ستوديو ديسبلاي 27","Apple Studio Display 27","شاشة 27 بوصة بدقة 5K","A 27-inch 5K monitor",
"شاشة 5K بكاميرا وست سماعات. كابل واحد ينقل الصورة ويشحن اللابتوب.","A 5K monitor with a camera and six speakers. One cable carries the picture and charges the laptop.",True,115,
{"inch":27,"resolution":"5K","uses":["work","design"],"keywords":"شاشة مونيتور monitor screen display 5k apple ابل آبل"},
sp(("المقاس","Size","27 بوصة","27 inches"),("الدقة","Resolution","5120×2880","5120×2880"),("الكاميرا","Camera","12 ميجابكسل","12 MP"),("المنافذ","Ports","Thunderbolt 3 بقدرة 96 واط، 3 USB-C","Thunderbolt 3 with 96 W, 3 USB-C")),
[["ASD27",*one,84900,None,14,70500]],6,"pV2SB9Qa-NE",[A+"111890"]),
item("mx-master-3s","accessories","لوجيتك MX ماستر 3S","Logitech MX Master 3S","ماوس مريح للشغل الطويل","A comfortable mouse for long work days",
"ماوس لاسلكي يشتغل على معظم الأسطح، حتى الزجاج. شحن دقيقة واحدة يكفي 3 ساعات.","A wireless mouse that works on most surfaces, even glass. A one-minute charge gives three hours of use.",False,90,
{"wireless":True,"uses":["work","design"],"keywords":"ماوس فأرة mouse لاسلكي بلوتوث logitech لوجيتك"},
sp(("الدقة","Precision","حتى 8000 نقطة","Up to 8,000 dpi"),("الاتصال","Connection","بلوتوث أو وصلة USB","Bluetooth or USB receiver"),("البطارية","Battery","حتى 70 يومًا","Up to 70 days"),("الوزن","Weight","141 جرام","141 g")),
[["MXM3S",*one,5900,6500,46,4500]],13,"",["https://support.logi.com/hc/en-us/articles/5218070669847-Specification-MX-Master-3S"]),
item("macbook-pro-14-m3","laptops","ماك بوك برو 14 M3","MacBook Pro 14 M3","شاشة أنعم ومنافذ أكتر من الإير","A smoother screen and more ports than the Air",
"لابتوب 14.2 بوصة بشاشة تصل إلى 120 هرتز، ومعاه HDMI وقارئ كروت SD. وزنه 1.55 كجم.","A 14.2-inch laptop with a screen up to 120 Hz, HDMI and an SD card reader. It weighs 1.55 kg.",True,35,
{"ram":8,"ssd":512,"gpu":0,"kg":1.55,"battery_h":15,"inch":14.2,"uses":["work","programming"],"keywords":L+"apple macbook ابل آبل ماك برمجة مونتاج"},
sp(("الشاشة","Screen","14.2 بوصة، 3024×1964، حتى 120 هرتز","14.2-inch, 3024×1964, up to 120 Hz"),("المعالج","Processor","Apple M3","Apple M3"),("الذاكرة","Memory","8 جيجابايت","8 GB"),("الوزن","Weight","1.55 كجم","1.55 kg"),("البطارية","Battery","حتى 15 ساعة تصفح","Up to 15 hours of web browsing"),("المنافذ","Ports","2 Thunderbolt، HDMI، قارئ SD، MagSafe","2 Thunderbolt, HDMI, SD reader, MagSafe")),
[["MBP14M3-512",*gb(512),64900,None,9,53400],["MBP14M3-1T","1 تيرابايت","1 TB",73900,None,4,60900]],4,"",[A+"117735"]),
item("macbook-pro-16-m1-pro","laptops","ماك بوك برو 16 M1 Pro","MacBook Pro 16 M1 Pro","أكبر شاشة بين لابتوبات آبل عندنا","The largest screen of our Apple laptops",
"لابتوب 16.2 بوصة من سنة 2021 بذاكرة 16 جيجابايت. وزنه 2.1 كجم، فمناسب للمكتب أكتر من السفر.","A 16.2-inch laptop from 2021 with 16 GB of memory. At 2.1 kg it suits a desk more than travel.",False,130,
{"ram":16,"ssd":512,"gpu":0,"kg":2.1,"battery_h":14,"inch":16.2,"uses":["work","programming","home"],"keywords":L+"apple macbook ابل آبل ماك برمجة مونتاج"},
sp(("الشاشة","Screen","16.2 بوصة، 3456×2234، حتى 120 هرتز","16.2-inch, 3456×2234, up to 120 Hz"),("المعالج","Processor","Apple M1 Pro","Apple M1 Pro"),("الذاكرة","Memory","16 جيجابايت","16 GB"),("الوزن","Weight","2.1 كجم","2.1 kg"),("البطارية","Battery","حتى 14 ساعة تصفح","Up to 14 hours of web browsing"),("المنافذ","Ports","3 Thunderbolt 4، HDMI، قارئ SD، MagSafe","3 Thunderbolt 4, HDMI, SD reader, MagSafe")),
[["MBP16M1P-512",*gb(512),71900,None,4,59300]],9,"",[A+"111901"]),
item("rog-strix-g15","laptops","روج ستريكس G15","ROG Strix G15","بطاقة رسومات منفصلة للألعاب والتصميم","Dedicated graphics for games and design",
"نسخة Advantage Edition موديل G513QY، ببطاقة رسومات Radeon RX 6800M ذاكرتها 12 جيجابايت. وزنه 2.5 كجم، فمكانه الطبيعي على المكتب.","The Advantage Edition, model G513QY, with Radeon RX 6800M graphics and 12 GB of graphics memory. At 2.5 kg it belongs on a desk.",True,80,
{"ram":16,"ssd":1000,"gpu":12,"kg":2.5,"inch":15.6,"hz":165,"uses":["gaming","design","programming"],"keywords":L+"asus rog اسوس أسوس روج ألعاب جيمنج gaming مونتاج"},
sp(("الشاشة","Screen","15.6 بوصة، 2560×1440، 165 هرتز","15.6-inch, 2560×1440, 165 Hz"),("المعالج","Processor","AMD Ryzen 9 5900HX","AMD Ryzen 9 5900HX"),("الذاكرة","Memory","16 جيجابايت","16 GB"),("بطاقة الرسومات","Graphics","Radeon RX 6800M، 12 جيجابايت","Radeon RX 6800M, 12 GB"),("الوزن","Weight","2.5 كجم","2.5 kg"),("البطارية","Battery","90 واط ساعة","90 Wh")),
[["ROGG15-1T","1 تيرابايت","1 TB",59900,64900,8,49300]],6,"",["https://rog.asus.com/laptops/rog-strix/2021-rog-strix-g15-advantage-edition-series/spec/"]),
item("ipad-10","tablets","آيباد الجيل العاشر","iPad 10th generation","شاشة أكبر بسعر أقل من الميني","A larger screen for less than the mini",
"تابلت 10.9 بوصة وزنه 477 جرام. مناسب للمذاكرة والفيديو والبيت.","A 10.9-inch tablet that weighs 477 g. Good for study, video and home.",False,25,
{"ssd":64,"battery_h":10,"inch":10.9,"kg":0.477,"uses":["study","reading","home"],"keywords":"تابلت جهاز لوحي ايباد آيباد tablet ipad apple ابل آبل"},
sp(("الشاشة","Screen","10.9 بوصة، 2360×1640","10.9-inch, 2360×1640"),("المعالج","Processor","A14 Bionic","A14 Bionic"),("الوزن","Weight","477 جرام","477 g"),("البطارية","Battery","حتى 10 ساعات تصفح أو فيديو","Up to 10 hours of web or video"),("المنافذ","Ports","USB-C","USB-C")),
[["IPAD10-64",*gb(64),19900,None,9,16100]],3,"",[A+"111840"]),
item("airpods-pro-2","audio","إيربودز برو 2","AirPods Pro 2","سماعات أذن بعزل ضوضاء","Earbuds with noise cancelling",
"الجيل الثاني من إيربودز برو، بعزل نشط للضوضاء. 6 ساعات في الشحنة، و30 ساعة مع العلبة.","The 2nd generation AirPods Pro, with active noise cancelling. 6 hours per charge and 30 with the case.",False,45,
{"battery_h":30,"anc":True,"wireless":True,"uses":["sport","daily","travel"],"keywords":"سماعة سماعات ايربودز إيربودز بادز earbuds buds بلوتوث رياضة apple ابل آبل"},
sp(("عزل الضوضاء","Noise cancelling","نشط","Active"),("البطارية","Battery","6 ساعات، و30 مع العلبة","6 hours, 30 with the case"),("المقاومة","Resistance","العرق والماء","Sweat and water"),("الاتصال","Connection","بلوتوث 5.3","Bluetooth 5.3")),
[["APP2",*one,12900,None,38,10200]],14,"",[A+"111851",A+"111834"]),
item("homepod-2","audio","هوم بود الجيل الثاني","HomePod 2nd generation","صوت يملأ غرفة المعيشة","Sound that fills the living room",
"سماعة منزلية وزنها 2.3 كجم، وتشتغل بالكهرباء بدون بطارية. محتاجة آيفون أو آيباد لتشغيلها أول مرة.","A home speaker that weighs 2.3 kg. It runs on mains power and has no battery. You need an iPhone or iPad to set it up.",False,140,
{"wireless":True,"portable":False,"uses":["home"],"keywords":"سماعة سبيكر مكبر صوت speaker بلوتوث منزل apple ابل آبل homepod هوم بود"},
sp(("السماعات","Speakers","ووفر 4 بوصة و5 تويتر","4-inch woofer and 5 tweeters"),("الاتصال","Connection","واي فاي وبلوتوث 5.0","Wi-Fi and Bluetooth 5.0"),("الوزن","Weight","2.3 كجم","2.3 kg"),("الطاقة","Supply","كهرباء فقط","Mains only")),
[["HP2",*one,17900,None,16,14100]],4,"",[A+"111843"]),
item("magic-keyboard","accessories","ماجيك كيبورد","Magic Keyboard","لوحة مفاتيح لاسلكية نحيفة","A slim wireless keyboard",
"لوحة مفاتيح آبل اللاسلكية بحروف إنجليزية. بطاريتها بتقعد حوالي شهر أو أكتر بين الشحنات.","Apple's wireless keyboard, with English letters. The battery lasts about a month or more between charges.",False,90,
{"wireless":True,"uses":["work","study","home"],"keywords":"كيبورد لوحة مفاتيح keyboard لاسلكي بلوتوث apple ابل آبل"},
sp(("الحروف","Letters","إنجليزي","English"),("الاتصال","Connection","بلوتوث","Bluetooth"),("البطارية","Battery","حوالي شهر أو أكتر","About a month or more")),
[["MKEY",*one,5900,None,29,4600]],10,"",[A+"121955"]),
]
FIX={'macbook-air-13-m2': (60, 10), 'surface-laptop-7-13': (110, 7), 'iphone-15': (50, 12), 'iphone-15-pro-max': (50, 5), 'galaxy-s24-ultra': (95, 13), 'ipad-mini-6': (70, 7), 'airpods-max': (100, 8), 'homepod-mini': (85, 9), 'studio-display-27': (115, 6)}
for x in X:
    if x["slug"] in FIX: x["age"],x["w"]=FIX[x["slug"]]
by={x["slug"]:x for x in X}
by["airpods-max"]["va"]=[["APMAX",*one,27900,31900,27,21900]]
by["surface-laptop-7-13"]["va"]=[["SL7-512",*gb(512),52900,None,18,43400],["SL7-1T","1 تيرابايت","1 TB",59900,None,13,49500]]
by["galaxy-s24-ultra"]["va"]=[["S24U-256",*gb(256),49900,54900,42,41200],["S24U-512",*gb(512),55900,None,9,46300]]
by["ipad-mini-6"]["va"]=[["IPM6-64",*gb(64),23900,None,19,19400],["IPM6-256",*gb(256),29900,None,10,24500]]
order="macbook-air-13-m2 macbook-pro-14-m3 macbook-pro-16-m1-pro rog-strix-g15 iphone-15 iphone-15-pro-max galaxy-s24-ultra ipad-mini-6 ipad-10 sony-wh-1000xm3 airpods-max airpods-pro-2 homepod-2 homepod-mini studio-display-27 magic-keyboard mx-master-3s".split()
X=[by[o] for o in order]
# age in days and demand weight: the same shape the demo history always had
AW={"macbook-air-13-m2":(130,11),"macbook-pro-14-m3":(60,7),"macbook-pro-16-m1-pro":(150,0),"rog-strix-g15":(80,5),"iphone-15":(50,12),"iphone-15-pro-max":(50,5),"galaxy-s24-ultra":(95,12),
 "ipad-mini-6":(70,6),"ipad-10":(110,8),"sony-wh-1000xm3":(120,11),"airpods-max":(100,8),"airpods-pro-2":(45,14),"homepod-2":(140,5),"homepod-mini":(85,9),"studio-display-27":(115,5),"magic-keyboard":(90,10),"mx-master-3s":(90,13)}
PICS={"macbook-air-13-m2":[("ماك بوك إير 13 M2 باللون الأزرق الداكن، مفتوح","MacBook Air 13 M2 in Midnight, open"),("ماك بوك إير 13 M2 باللون الفاتح، مفتوح","MacBook Air 13 M2 in Starlight, open"),("غطاء ماك بوك إير 13 M2 مقفول","The closed lid of the MacBook Air 13 M2")],
 "macbook-pro-14-m3":[("ماك بوك برو 14 M3 مفتوح","MacBook Pro 14 M3, open")],"macbook-pro-16-m1-pro":[("ماك بوك برو 16 M1 Pro مفتوح","MacBook Pro 16 M1 Pro, open")],
 "rog-strix-g15":[("روج ستريكس G15 مفتوح","ROG Strix G15, open"),("غطاء روج ستريكس G15 مقفول","The closed lid of the ROG Strix G15")],
 "iphone-15":[("آيفون 15 من الأمام","iPhone 15 from the front")],"iphone-15-pro-max":[("آيفون 15 برو ماكس الأزرق من الخلف","iPhone 15 Pro Max in blue, from the back")],"galaxy-s24-ultra":[("جالاكسي S24 ألترا والقلم خارج منه","Galaxy S24 Ultra with its pen pulled out")],
 "ipad-mini-6":[("آيباد ميني من الخلف","iPad mini from the back")],"ipad-10":[("آيباد الجيل العاشر من الأمام","iPad 10th generation from the front")],
 "sony-wh-1000xm3":[("سماعة سوني WH-1000XM3 السوداء","Sony WH-1000XM3 headphones in black"),("السماعة مطوية في شنطتها ومعاها الكابل","The headphones folded in their case with the cable")],
 "airpods-max":[("سماعة إيربودز ماكس باللون الداكن","AirPods Max in a dark finish")],"airpods-pro-2":[("إيربودز برو 2 وعلبة الشحن","AirPods Pro 2 with the charging case")],"homepod-2":[("هوم بود الجيل الثاني باللون الداكن","HomePod 2nd generation in a dark finish")],"homepod-mini":[("هوم بود ميني البرتقالي","HomePod mini in orange")],
 "studio-display-27":[("شاشة ستوديو ديسبلاي من الأمام","Studio Display from the front")],"magic-keyboard":[("ماجيك كيبورد من فوق","Magic Keyboard from above")],"mx-master-3s":[("ماوس MX ماستر 3S الأسود","MX Master 3S mouse in black")]}
for x in X: x["age"],x["w"]=AW[x["slug"]]; x["pics"]=PICS[x["slug"]]; x.pop("photo",0)
if __name__=="__main__":
    for x in X:
        for v in x["va"]: assert len(v)==7 and v[6]<v[3], v
    print(len(X), sum(len(x["va"]) for x in X))
