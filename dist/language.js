let current='en'
try{if(localStorage.getItem('paperdeskLanguage')==='hi')current='hi'}catch{}
export const language=()=>current
export const tr=(en,hi)=>current==='hi'?hi:en
export function setLanguage(value){
 current=value==='hi'?'hi':'en'
 try{localStorage.setItem('paperdeskLanguage',current)}catch{}
 document.dispatchEvent(new Event('paperdesk-language'))
}
const labels={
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
const original=new WeakMap()
// Only translate known interface text. Leave files, user inputs and editable content alone.
export function translateUI(){
 const selector='#nav .navitem,#nav .kicker,#local span,#local small,#crumb,#crumb b,.hero h1,.hero p,.heroactions button,.sec h2,.editorlink strong,.editorlink small,.launch strong,.intro h1,.segment button,.empty button,.seeall,.art ~ h1,.art ~ p,.art ~ a,.art ~ form button'
 for(const el of document.querySelectorAll(selector)){
  for(const node of el.childNodes){
   if(node.nodeType!==3)continue
   const source=original.get(node)??node.data
   const key=source.trim()
   const match=key.match(/^View all (\d+) tools$/)
   if(!Object.hasOwn(labels,key)&&!match)continue
   original.set(node,source)
   node.data=tr(source,source.replace(key,match?'सभी '+match[1]+' टूल देखें':labels[key]))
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
