let current='en'
try{const l=localStorage.getItem('paperdeskLanguage');if(['as','hi'].includes(l))current=l}catch{}
export const language=()=>current
export const tr=(en,hi)=>current==='hi'?hi:current==='as'?assamese[en]||en:en
export function setLanguage(value){
 current=['hi','as'].includes(value)?value:'en'
 try{localStorage.setItem('paperdeskLanguage',current)}catch{}
 document.dispatchEvent(new Event('paperdesk-language'))
}
const labels={
 'Text boxes':'टेक्स्ट बॉक्स','On-device · Free · No sign-up or login':'आपके डिवाइस पर · मुफ़्त · लॉगिन नहीं',
 'Free online PDF tools':'मुफ़्त ऑनलाइन PDF टूल','Edit, sign, merge and compress PDFs. Convert Word, Excel and PowerPoint files right in your browser.':'PDF एडिट करें, साइन करें, जोड़ें और कंप्रेस करें। ब्राउज़र में Word, Excel और PowerPoint फ़ाइलें बदलें।',
 'Contact us':'संपर्क करें','Contact us →':'संपर्क करें →','Report a bug':'समस्या बताएँ','Next step →':'अगला चरण →',
 'HTML to PDF':'HTML से PDF','PDF to HTML':'PDF से HTML','Direct video downloader':'सीधा वीडियो डाउनलोड',
 'Home':'होम','All tools':'सभी टूल','Favorites':'पसंदीदा','History':'इतिहास','PDF pages':'PDF पन्ने','PDF editing':'PDF संपादन',
 'Convert':'रूपांतरण','Optimize':'अनुकूलन','Security':'सुरक्षा','Spreadsheets':'स्प्रेडशीट','Images':'चित्र','Study & office':'पढ़ाई और ऑफ़िस',
 'Categories':'श्रेणियाँ','Document workshop':'दस्तावेज़ वर्कशॉप','Edit, convert and organize your files in one place.':'एक जगह फ़ाइलें संपादित करें, बदलें और व्यवस्थित करें।',
 'Open file':'फ़ाइल खोलें','Try a sample':'नमूना आज़माएँ','Editors':'एडिटर','Popular tools':'लोकप्रिय टूल','Tool library':'टूल संग्रह',
 'Tools':'टूल','Workspace':'कार्यक्षेत्र','Search':'खोज','Search results':'खोज परिणाम','Popular':'लोकप्रिय','Local processing':'स्थानीय प्रोसेसिंग','Files stay on your device':'फ़ाइलें आपके डिवाइस पर रहती हैं',
 'Edit and annotate':'संपादन और टिप्पणी','Write and format':'लिखें और सजाएँ','Design slides':'स्लाइड बनाएँ','Edit cells':'सेल बदलें',
 'PDF editor':'PDF एडिटर','Word editor':'Word एडिटर','PowerPoint editor':'PowerPoint एडिटर','Excel editor':'Excel एडिटर','Excel cell editor':'Excel सेल एडिटर',
 'Merge PDF':'PDF जोड़ें','Compress PDF':'PDF का आकार घटाएँ','Split PDF':'PDF बाँटें','Word to PDF':'Word से PDF','PDF to Word':'PDF से Word','Images to PDF':'चित्र से PDF','PDF to PowerPoint':'PDF से PowerPoint','PowerPoint to PDF':'PowerPoint से PDF',
 'Protect PDF':'PDF सुरक्षित करें','Rotate pages':'पन्ने घुमाएँ','Scan to text':'स्कैन से टेक्स्ट','PDF tables to Excel':'PDF तालिकाओं से Excel','PDF to Excel':'PDF से Excel','Show all tools':'सभी टूल दिखाएँ',
 'Page not found':'पेज नहीं मिला','This link may be incorrect or out of date. Search for a tool to get back to work.':'लिंक गलत या पुराना हो सकता है। नीचे अपना टूल खोजें।','Back home':'होम पर जाएँ','Browse all tools':'सभी टूल देखें'
}
Object.assign(labels,{'Compress':'आकार घटाएँ','Editor':'एडिटर','Convert tools':'रूपांतरण','How it works':'कैसे इस्तेमाल करें','Related tools':'संबंधित टूल','FAQ':'अक्सर पूछे जाने वाले सवाल'})
const assamese={
 'For business':'ব্যৱসায়ৰ বাবে','For non-profits':'অলাভজনক সংস্থাৰ বাবে','For government':'চৰকাৰৰ বাবে',
 'Security':'সুৰক্ষা','Privacy policy':'গোপনীয়তা নীতি','Terms & conditions':'চৰ্তাৱলী','Storage policy':'সংৰক্ষণ নীতি',
 'Back to top':'ওপৰলৈ যাওক','Text boxes':'লিখনীৰ বাকচ','On-device · Free · No sign-up or login':'নিজৰ ডিভাইচত · বিনামূলীয়া · লগইন নালাগে',
 'Free online PDF tools':'বিনামূলীয়া অনলাইন PDF সঁজুলি','Edit, sign, merge and compress PDFs. Convert Word, Excel and PowerPoint files right in your browser.':'PDF সম্পাদনা কৰক, স্বাক্ষৰ কৰক, একত্ৰিত কৰক আৰু আকাৰ কমাওক। ব্ৰাউজাৰতে Word, Excel আৰু PowerPoint ফাইল ৰূপান্তৰ কৰক।',
 'Contact us':'যোগাযোগ কৰক','Contact us →':'যোগাযোগ কৰক →','Report a bug':'সমস্যা জনাওক','Next step →':'পৰৱৰ্তী ধাপ →',
'Home':'মুখ্য পৃষ্ঠা','All tools':'সকলো সঁজুলি','Favorites':'প্ৰিয়','History':'ইতিহাস','PDF pages':'PDF পৃষ্ঠা','PDF editing':'PDF সম্পাদনা','Convert':'ৰূপান্তৰ','Optimize':'অনুকূলন','Security':'সুৰক্ষা','Spreadsheets':'স্প্ৰেডশ্বীট','Images':'ছবি','Study & office':'অধ্যয়ন আৰু কাৰ্যালয়','Categories':'শ্ৰেণী','Document workshop':'নথিপত্ৰৰ কৰ্মশালা','Edit, convert and organize your files in one place.':'একেখন ঠাইতে আপোনাৰ ফাইল সম্পাদনা, ৰূপান্তৰ আৰু সংগঠিত কৰক।','Open file':'ফাইল খোলক','Try a sample':'নমুনা চাওক','Editors':'সম্পাদকসমূহ','Popular tools':'জনপ্ৰিয় সঁজুলি','Tool library':'সঁজুলিৰ সংগ্ৰহ','Tools':'সঁজুলি','Search tools or formats':'সঁজুলি বা ফৰ্মেট বিচাৰক','Search results':'অনুসন্ধানৰ ফলাফল','Popular':'জনপ্ৰিয়','Compress':'আকাৰ কমাওক','Editor':'সম্পাদক','Convert tools':'ৰূপান্তৰ','How it works':'ব্যৱহাৰৰ পদ্ধতি','Related tools':'সম্পৰ্কিত সঁজুলি','FAQ':'সঘনাই সোধা প্ৰশ্ন','Language':'ভাষা','Company':'কোম্পানী','Solutions':'সমাধান','Legal':'আইনী তথ্য','About us':'আমাৰ বিষয়ে','PDF editor':'PDF সম্পাদক','Word editor':'Word সম্পাদক','Excel editor':'Excel সম্পাদক','Excel cell editor':'Excel কোষ সম্পাদক','PowerPoint editor':'PowerPoint সম্পাদক','Merge PDF':'PDF একত্ৰিত কৰক','Compress PDF':'PDF আকাৰ কমাওক','Split PDF':'PDF বিভাজন কৰক','HTML to PDF':'HTML ৰ পৰা PDF','PDF to HTML':'PDF ৰ পৰা HTML','Word to PDF':'Word ৰ পৰা PDF','PDF to Word':'PDF ৰ পৰা Word','Choose a file':'ফাইল বাছক','Choose files':'ফাইল বাছক','Source file':'মূল ফাইল','Settings':'ছেটিংছ','Output':'ফলাফল','Back':'উভতি যাওক','Download':'ডাউনলোড','Open':'খোলক','Draw':'আঁকক','Image':'ছবি','Date':'তাৰিখ','Erase':'মচক','Edit text':'লিখনি সম্পাদনা','Add text':'লিখনি যোগ কৰক','Sign ▾':'স্বাক্ষৰ ▾','Local processing':'স্থানীয় প্ৰক্ৰিয়াকৰণ','Files stay on your device':'ফাইল আপোনাৰ ডিভাইচতে থাকে'
}
const original=new WeakMap()
// Only translate known interface text. Leave files, user inputs and editable content alone.
export function translateUI(){
 document.documentElement.lang=current
 const selector='#boxes,.benefits,.openpanel small,#contactHeading,.askLine a,.bugShortcut,.contactActions .primary,.wide button,.wide button>span,.wide h3,.wide summary,.learn h2,.learn h2 span,.startdesk h1,.startdesk button,.worktitle h1,.panel h2,.panel button,.drop strong,.modes button,.bar button span,#nav .navitem,#nav .kicker,#local span,#local small,#crumb,#crumb b,.hero h1,.hero p,.heroactions button,.sec h2,.editorlink strong,.editorlink small,.launch strong,.intro h1,.segment button,.empty button,.seeall,.art ~ h1,.art ~ p,.art ~ a,.art ~ form button'
 for(const el of document.querySelectorAll(selector)){
  for(const node of el.childNodes){
   if(node.nodeType!==3)continue
   const source=original.get(node)??node.data
   const key=source.trim()
   const match=key.match(/^View all (\d+) tools$/)
   if(!Object.hasOwn(labels,key)&&!Object.hasOwn(assamese,key)&&!match)continue
   original.set(node,source)
   node.data=source.replace(key,match?(current==='as'?'সকলো '+match[1]+'টা সঁজুলি চাওক':current==='hi'?'सभी '+match[1]+' टूल देखें':key):tr(key,labels[key]||key))
   el.lang=current
  }
 }
 const search=document.querySelector('#search')
 if(search)search.placeholder=tr('Search tools or formats','टूल या फ़ॉर्मैट खोजें')
 const lost=document.querySelector('.art ~ form input')
 if(lost)lost.placeholder=tr('Try “Merge PDF”','“Merge PDF” खोजें')
}
document.addEventListener('paperdesk-language',translateUI)
translateUI()
