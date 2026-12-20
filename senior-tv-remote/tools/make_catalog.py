#!/usr/bin/env python3
"""Generates app/src/main/assets/catalog.json.

Channel NAMES are real Tata Play-carried channels (to the best of our knowledge) but NO channel
NUMBERS are shipped: numbers differ by region/pack and must be entered by the administrator from the
user's own Tata Play channel list. Every entry is verified=false until the admin sets a number.
"""
import json, pathlib

GENRES = [
 ("news_hi","National Hindi News","राष्ट्रीय हिन्दी समाचार","news"),
 ("news_en","National English News","राष्ट्रीय अंग्रेज़ी समाचार","news"),
 ("news_regional","Regional News","क्षेत्रीय समाचार","news"),
 ("sports","Sports","खेल","sports"),
 ("ent_hi","Hindi Entertainment","हिन्दी मनोरंजन","tv"),
 ("movies_hi","Hindi Movies","हिन्दी फ़िल्में","movie"),
 ("ent_en","English Entertainment","अंग्रेज़ी मनोरंजन","tv"),
 ("movies_en","English Movies","अंग्रेज़ी फ़िल्में","movie"),
 ("public_dd","Doordarshan & Public Broadcasting","दूरदर्शन और सार्वजनिक प्रसारण","public"),
 ("sansad","Sansad TV","संसद टीवी","public"),
 ("music","Music","संगीत","music"),
 ("kids","Kids & Family","बच्चे और परिवार","kids"),
 ("knowledge","Knowledge & Documentary","ज्ञान और डॉक्यूमेंट्री","knowledge"),
 ("devotional","Devotional & Spiritual","भक्ति और आध्यात्मिक","devotional"),
 ("business","Business & Finance","व्यापार और वित्त","business"),
 ("lifestyle","Lifestyle & General Entertainment","जीवनशैली और सामान्य मनोरंजन","lifestyle"),
]

# (english, hindi-or-None, [genres], language)
C = [
 ("Aaj Tak","आज तक",["news_hi"],"Hindi"),("ABP News","एबीपी न्यूज़",["news_hi"],"Hindi"),
 ("India TV","इंडिया टीवी",["news_hi"],"Hindi"),("Zee News","ज़ी न्यूज़",["news_hi"],"Hindi"),
 ("News18 India","न्यूज़18 इंडिया",["news_hi"],"Hindi"),("NDTV India","एनडीटीवी इंडिया",["news_hi"],"Hindi"),
 ("Republic Bharat","रिपब्लिक भारत",["news_hi"],"Hindi"),("TV9 Bharatvarsh","टीवी9 भारतवर्ष",["news_hi"],"Hindi"),
 ("DD News","डीडी न्यूज़",["news_hi","news_en","public_dd"],"Hindi/English"),
 ("NDTV 24x7",None,["news_en"],"English"),("India Today",None,["news_en"],"English"),
 ("Times Now",None,["news_en"],"English"),("CNN-News18",None,["news_en"],"English"),
 ("WION",None,["news_en"],"English"),("Republic TV",None,["news_en"],"English"),
 ("ABP Majha",None,["news_regional"],"Marathi"),("ABP Ananda",None,["news_regional"],"Bengali"),
 ("News18 Lokmat",None,["news_regional"],"Marathi"),("TV9 Gujarati",None,["news_regional"],"Gujarati"),
 ("News18 Rajasthan",None,["news_regional"],"Hindi"),("News18 MP Chhattisgarh",None,["news_regional"],"Hindi"),
 ("News18 UP Uttarakhand",None,["news_regional"],"Hindi"),("Zee Bihar Jharkhand",None,["news_regional"],"Hindi"),
 ("Star Sports 1 Hindi","स्टार स्पोर्ट्स 1 हिन्दी",["sports"],"Hindi"),("Star Sports 1",None,["sports"],"English"),
 ("Star Sports 2",None,["sports"],"English"),("Sony Sports Ten 1",None,["sports"],"English"),
 ("Sony Sports Ten 2",None,["sports"],"English"),("Sports18 1",None,["sports"],"English"),
 ("DD Sports","डीडी स्पोर्ट्स",["sports","public_dd"],"Hindi/English"),
 ("Star Plus","स्टार प्लस",["ent_hi"],"Hindi"),("Zee TV","ज़ी टीवी",["ent_hi"],"Hindi"),
 ("Sony Entertainment Television","सोनी",["ent_hi"],"Hindi"),("Colors","कलर्स",["ent_hi"],"Hindi"),
 ("Sony SAB","सोनी सब",["ent_hi"],"Hindi"),("&TV","एंड टीवी",["ent_hi"],"Hindi"),
 ("Star Bharat","स्टार भारत",["ent_hi"],"Hindi"),("Dangal","दंगल",["ent_hi"],"Hindi"),
 ("Zee Anmol","ज़ी अनमोल",["ent_hi"],"Hindi"),("Sony PAL","सोनी पल",["ent_hi"],"Hindi"),
 ("Star Gold","स्टार गोल्ड",["movies_hi"],"Hindi"),("Zee Cinema","ज़ी सिनेमा",["movies_hi"],"Hindi"),
 ("Sony MAX","सोनी मैक्स",["movies_hi"],"Hindi"),("&pictures","एंड पिक्चर्स",["movies_hi"],"Hindi"),
 ("Colors Cineplex","कलर्स सिनेप्लेक्स",["movies_hi"],"Hindi"),("Star Utsav Movies",None,["movies_hi"],"Hindi"),
 ("Zee Bollywood",None,["movies_hi"],"Hindi"),("B4U Movies",None,["movies_hi"],"Hindi"),
 ("Sony Wah",None,["movies_hi"],"Hindi"),("Zee Anmol Cinema",None,["movies_hi"],"Hindi"),
 ("Star World",None,["ent_en"],"English"),("Zee Cafe",None,["ent_en"],"English"),
 ("Comedy Central",None,["ent_en"],"English"),("AXN",None,["ent_en"],"English"),
 ("Star Movies",None,["movies_en"],"English"),("&flix",None,["movies_en"],"English"),
 ("Sony PIX",None,["movies_en"],"English"),("HBO",None,["movies_en"],"English"),
 ("Movies Now",None,["movies_en"],"English"),("MN+",None,["movies_en"],"English"),
 ("Romedy Now",None,["movies_en"],"English"),("Zee Studio",None,["movies_en"],"English"),
 ("DD National","डीडी नेशनल",["public_dd"],"Hindi"),("DD India","डीडी इंडिया",["public_dd"],"Hindi"),
 ("DD Bharati","डीडी भारती",["public_dd"],"Hindi"),("DD Kisan","डीडी किसान",["public_dd"],"Hindi"),
 ("Sansad TV","संसद टीवी",["sansad","public_dd"],"Hindi/English"),
 ("9XM",None,["music"],"Hindi"),("MTV",None,["music"],"Hindi"),("MTV Beats",None,["music"],"Hindi"),
 ("B4U Music",None,["music"],"Hindi"),("Zing",None,["music"],"Hindi"),("Mastiii",None,["music"],"Hindi"),
 ("Sony Mix",None,["music"],"Hindi"),
 ("Pogo",None,["kids"],"Hindi"),("Cartoon Network",None,["kids"],"Hindi"),("Nick",None,["kids"],"Hindi"),
 ("Sonic",None,["kids"],"Hindi"),("Disney Channel",None,["kids"],"Hindi"),("Hungama",None,["kids"],"Hindi"),
 ("Discovery Kids",None,["kids"],"Hindi"),("Sony YAY!",None,["kids"],"Hindi"),
 ("Discovery Channel",None,["knowledge"],"Hindi/English"),("National Geographic",None,["knowledge"],"Hindi/English"),
 ("Animal Planet",None,["knowledge"],"Hindi/English"),("History TV18",None,["knowledge"],"Hindi/English"),
 ("Sony BBC Earth",None,["knowledge"],"English"),("Discovery Science",None,["knowledge"],"Hindi/English"),
 ("Nat Geo Wild",None,["knowledge"],"Hindi/English"),
 ("Aastha","आस्था",["devotional"],"Hindi"),("Sanskar","संस्कार",["devotional"],"Hindi"),
 ("Sadhna","साधना",["devotional"],"Hindi"),("Ishwar TV","ईश्वर टीवी",["devotional"],"Hindi"),
 ("Aastha Bhajan","आस्था भजन",["devotional"],"Hindi"),
 ("CNBC Awaaz","सीएनबीसी आवाज़",["business"],"Hindi"),("CNBC-TV18",None,["business"],"English"),
 ("ET Now",None,["business"],"English"),("Zee Business","ज़ी बिज़नेस",["business"],"Hindi"),
 ("NDTV Profit",None,["business"],"English"),
 ("TLC",None,["lifestyle"],"English"),("Travelxp HD",None,["lifestyle"],"English"),
 ("Fashion TV",None,["lifestyle"],"English"),("Zee Khana Khazana","ज़ी खाना खज़ाना",["lifestyle"],"Hindi"),
 ("Living Foodz",None,["lifestyle"],"English"),("Colors Infinity",None,["lifestyle"],"English"),
]

import re
def cid(n): return re.sub(r"[^a-z0-9]+","_",n.lower().replace("&","and")).strip("_")

out = {
 "catalogVersion": 1,
 "note": "Names only. No channel numbers are shipped - enter them in Admin > Channels. verified=false until a number is set.",
 "genres": [dict(id=i,en=e,hi=h,icon=ic,order=n) for n,(i,e,h,ic) in enumerate(GENRES)],
 "channels": [dict(id=cid(e),en=e,hi=h,genres=g,language=l,number=None,verified=False) for e,h,g,l in C],
}
ids=[c["id"] for c in out["channels"]]; assert len(ids)==len(set(ids)),"dup ids"
p=pathlib.Path(__file__).resolve().parent.parent/"app/src/main/assets/catalog.json"
p.write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding="utf-8"); print(len(ids),"channels")
