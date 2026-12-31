import {aiProviders} from './ai-config.js'
// One registry for both the static catalog and the lazily loaded browser actions.
export const extras=[]
const handlers=new Map()
const fail=message=>{throw Error(message)}
const check=(ok,msg='Please check your values.')=>ok||fail(msg)
const field=(name,label,value,kind='text')=>Array.isArray(value)?{name,label,value:value[0],kind:'select',options:value}:{name,label,value:String(value),kind}
const input=(value,label='Text')=>field('source',label,value,'area')
const number=(name,label,value,low=0,high=10000)=>({...field(name,label,value,'number'),low,high})
const groupIcons={'Text':'edit','Data':'sheet','Calculators':'grid','Design':'design','Conversions':'swap','Business':'pages','Files':'folder','Social':'globe','Sound':'music',Developer:'code',Images:'image','PDF pages':'pages','PDF editing':'edit',Convert:'swap',Media:'play',Security:'shield','Study & office':'study',AI:'ai'}
let group='Text'
function add(id,title,details,fields,run,out='txt',config={}){
 const tool={group,id,title,details,fields,accept:[],out,action:'Run tool',symbol:groupIcons[group],many:false,samples:[],editor:'',need:'',examples:null,toolbox:true,...config}
 extras.push(tool)
 handlers.set(id,run)
}
export async function runTool(t,files,options={},helpers={}){
 const o={}
 for(const f of t.fields){
  let v=options[f.name]??f.value
  if(f.kind==='number'){
   check(String(v).trim()&&Number.isInteger(+v)&&v>=f.low&&v<=f.high,'Check '+f.label+'.')
   v=+v
  }else if(f.kind==='select')check(f.options.includes(v),'Choose '+f.label+'.')
  else if(f.kind==='color')check(/^#[0-9a-f]{6}$/i.test(v),'Choose a color.')
  o[f.name]=v
 }
 if(t.accept.length)check(files.length,'Choose a file.')
 const data=await handlers.get(t.id)(o,files,helpers,options)
 if(data instanceof File)return data
 const type=({json:'application/json',csv:'text/csv',png:'image/png',zip:'application/zip',html:'text/html',pdf:'application/pdf',wav:'audio/wav',svg:'image/svg+xml',css:'text/css',tsv:'text/tab-separated-values'})[t.out]||'text/plain'
 if(data===''||data==null)fail('The result is empty. Check your input or adjust the settings.')
 if(typeof data==='number')check(Number.isFinite(data),'This result is outside the supported range.')
 return new File([data],t.id+'.'+t.out,{type})
}
const lines=s=>s.replace(/\r\n?/g,'\n').split('\n')
const points=s=>Array.from(s)
const tokens=s=>s.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu)||[]
const json=(x,replacer=null)=>JSON.stringify(x,replacer,2)
const example='First draft\n\nA new idea for the first draft.\nA new idea.'
function textTool(id,name,description,fn,sample=example,fields=[],ext='txt'){
 add(id,name,description,[input(sample),...fields],o=>{
  check(o.source.length,'Enter text to start.')
  return fn(o.source,o)
 },ext,{action:'Get result'})
}
const random=n=>{
 const r=new Uint32Array(1),limit=Math.floor(4294967296/n)*n
 do{crypto.getRandomValues(r)}while(r[0]>=limit)
 return r[0]%n
}
function shuffle(a){
 for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const list=(values,empty='No matches found.')=>values.length?values.join('\n'):empty
for(const [id,title,desc,fn] of [
 ['reverse-lines','Reverse lines','Put the last line first without changing any words.',s=>lines(s).reverse().join('\n')],
 ['remove-empty-lines','Remove empty lines','Drop blank and whitespace-only lines from a list.',s=>lines(s).filter(v=>v.trim()).join('\n')],
 ['shuffle-lines','Shuffle lines','Randomize the order of a list while keeping repeated entries.',s=>shuffle(lines(s)).join('\n')],
 ['trim-whitespace','Trim whitespace','Remove spaces from both ends of each line.',s=>lines(s).map(x=>x.trim()).join('\n')],
 ['remove-extra-spaces','Remove extra spaces','Collapse repeated spaces and tabs while preserving line breaks.',s=>s.replace(/[^\S\r\n]+/g,' ')],
 ['whitespace-visualizer','Whitespace visualizer','Reveal spaces, tabs and line breaks with visible markers.',s=>s.replace(/ /g,'·').replace(/\t/g,'→').replace(/\r?\n/g,'↵\n')],
 ['smart-quotes','Smart quotes','Replace straight English quotes and apostrophes with typographic marks.',s=>s.replace(/(^|[\s(])"/g,'$1“').replace(/"/g,'”').replace(/(^|[\s(])'/g,'$1‘').replace(/'/g,'’')],
 ['character-counter','Character counter','Count Unicode code points, visible graphemes, spaces and UTF-8 bytes.',s=>['Code points   '+points(s).length,typeof Intl.Segmenter==='function'?'Graphemes   '+Array.from(new Intl.Segmenter().segment(s)).length:'','Spaces   '+(s.match(/ /g)||[]).length,'UTF-8 bytes   '+new TextEncoder().encode(s).length].filter(Boolean).join('\n')],
 ['line-counter','Line counter','Count total, empty and nonempty lines.',s=>'Total   '+lines(s).length+'\nNonempty   '+lines(s).filter(x=>x.trim()).length+'\nBlank   '+lines(s).filter(x=>!x.trim()).length],
 ['paragraph-counter','Paragraph counter','Count paragraphs separated by one or more blank lines.',s=>s.trim()?s.trim().split(/\r?\n\s*\n/).length:0],
 ['sentence-counter','Sentence counter','Count sentences using browser language segmentation where available.',s=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(s)).filter(x=>x.segment.trim()).length:s.split(/[.!?।]+/).filter(x=>x.trim()).length],
 ['fancy-to-plain-text','Fancy to plain text','Normalize styled Unicode letters, ligatures and full-width characters.',s=>s.normalize('NFKC').replace(/\u0336/g,'')],
 ['strikethrough-text','Strikethrough text','Mark each character using a combining stroke for plain-text posts.',s=>s.replace(/\S/gu,'$&\u0336')],
 ['prompt-cleaner','Prompt cleaner','Strip invisible separators, trailing spaces and excessive blank lines.',s=>s.trim().replace(/[\u200b\ufeff]/g,'').replace(/[ \t]+$/gm,'').replace(/\n{3,}/g,'\n\n')],
 ['regex-escape','Escape regex text','Escape literal characters for use in a regular expression.',s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')]
])textTool(id,title,desc,fn)
textTool('line-numbers','Add line numbers','Number lines from a starting value of your choice.',(s,o)=>lines(s).map((x,i)=>o.start+i+'. '+x).join('\n'),example,[number('start','Start at',1)])
textTool('find-replace','Find and replace','Replace every exact match in your text, including punctuation.',(s,o)=>{check(o.find,'Enter text to find.');return s.split(o.find).join(o.to)},example,[field('find','Find','idea'),field('to','Replace with','plan')])
for(const [id,re] of Object.entries({urls:/https?:\/\/[^\s<>"']+/gi,emails:/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi,hashtags:/#[\p{L}\p{M}\p{N}_]+/gu,mentions:/(?<![\w.])@[\w.]+/g,numbers:/[-+]?\d+(?:\.\d+)?/g,'phone-numbers':/\+?\d[\d ().-]{5,}\d/g})){
 const what=id==='urls'?'URLs':id.replace('-',' ')
 textTool('extract-'+id,'Extract '+what,'List possible '+what+' from pasted text in the order they appear.',s=>list((s.match(re)||[]).map(v=>id==='urls'?v.replace(/[.,!?;]+$/,''):v)),'See https://example.org/guide and email team@example.org\n@team #new 42.5\n+1 (202) 555-0147')
}
for(const [id,n] of [['duplicate-word-finder',1],['repeated-phrase-finder',2]]){
 textTool(id,n===1?'Duplicate word finder':'Repeated phrase finder','Count repeated '+(n===1?'words':'word sequences')+' without distinguishing letter case.',(s,o)=>{
  const a=tokens(s.toLowerCase()),m=new Map(),k=o.size||1
  for(let i=0;i+k<=a.length;i++){const phrase=a.slice(i,i+k).join(' ');m.set(phrase,(m.get(phrase)||0)+1)}
  return list([...m].filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).map(([w,c])=>c+' × '+w))
 },example,n===1?[]:[number('size','Words per phrase',2,2,12)])
}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
for(const [style,sep] of Object.entries({constant:'_',dot:'.',path:'/'})){
 textTool(style+'-case',cap(style)+' case','Convert spaced or mixed-case words to '+style+' case for names and paths.',s=>{
  const words=tokens(s.replace(/([a-z\d])([A-Z])/g,'$1 $2').replace(/([A-Z])([A-Z][a-z])/g,'$1 $2').toLowerCase())
  return words.map((w,i)=>style==='constant'?w.toUpperCase():w).join(sep)
 },'My firstFile Name')
}
for(const [style,upper,lower] of [['Bold',0x1d400,0x1d41a],['Italic',0x1d434,0x1d44e],['Cursive',0x1d4d0,0x1d4ea],['Bubble',0x24b6,0x24d0]]){
 textTool(style.toLowerCase()+'-text',style+' text','Turn English letters into '+style.toLowerCase()+' Unicode for messages and captions.',s=>s.replace(/[a-z]/gi,c=>style==='Italic'&&c==='h'?'ℎ':String.fromCodePoint(c<'a'?upper+c.charCodeAt(0)-65:lower+c.charCodeAt(0)-97)),'Hello friends')
}
textTool('small-caps-text','Small caps text','Convert Latin text to approximate Unicode small capitals.',s=>s.replace(/[a-z]/gi,c=>'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'[c.toLowerCase().charCodeAt(0)-97]))
textTool('upside-down-text','Upside down text','Reverse each line and flip English letters using Unicode lookalikes.',s=>lines(s).map(x=>points(x).reverse().map(c=>'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz'['abcdefghijklmnopqrstuvwxyz'.indexOf(c.toLowerCase())]||c).join('')).join('\n'))
textTool('text-redactor','Text redactor','Replace selected words or phrases in plain text with solid blocks.',(s,o)=>{const a=lines(o.phrases).filter(Boolean);check(a.length,'Add a phrase.');return a.sort((x,y)=>y.length-x.length).reduce((x,y)=>x.split(y).join('█'.repeat(points(y).length)),s)},example,[field('phrases','Exact phrases, one per line','idea\ndraft','area')])
group='Social'
textTool('thread-splitter','Thread splitter','Divide a post at word boundaries with a custom character limit.',(s,o)=>{
 const out=[];let a=points(s),start=0
 while(start<a.length){let end=Math.min(start+o.size,a.length);if(end<a.length){let i=end;while(i>start&&!/\s/.test(a[i]))i--;if(i>start)end=i}
 out.push(a.slice(start,end).join('').trim());start=end;while(start<a.length&&/\s/.test(a[start]))start++}
 return out.join('\n\n')
},example,[number('size','Characters per post',280,2,10000)])
textTool('hashtag-formatter','Hashtag formatter','Turn comma-separated keywords into unique, space-free hashtags.',s=>[...new Set(s.split(/[,\n]/).map(x=>x.replace(/[^\p{L}\p{M}\p{N}_]/gu,'')).filter(Boolean))].map(x=>'#'+x).join(' '),'Travel, New York, Photography')
textTool('social-character-counter','Social character counter','Check how many Unicode characters fit your chosen caption limit.',(s,o)=>points(s).length+' used\n'+Math.abs(o.size-points(s).length)+(o.size>=points(s).length?' left':' over the limit'),example,[number('size','Caption limit',2200,1,100000)])
textTool('line-break-formatter','Caption line breaks','Insert invisible separators on blank lines to preserve paragraph spacing.',s=>lines(s).map(v=>v.trim()||'\u200b').join('\n'))
textTool('caption-formatter','Caption formatter','Separate hashtags from the main caption and remove duplicate tags.',s=>{const tags=new Set();return s.replace(/#[\p{L}\p{M}\p{N}_]+/gu,v=>{tags.add(v);return ''}).trim()+'\n\n'+[...tags].join(' ')},'A new day #art #art #photo')

group='Conversions'
const numeric=(v,label='value')=>{
 check(String(v).trim()&&Number.isFinite(Number(v)),'Enter a valid number for '+label+'.')
 return Number(v)
}
const fmt=n=>Number.isFinite(n)?String(+n.toPrecision(12)):fail('The result is outside the supported range.')
for(const [id,units] of Object.entries({
 length:{m:1,cm:.01,mm:.001,km:1000,ft:.3048,in:.0254,yd:.9144,mi:1609.344,'nautical miles':1852},
 weight:{kg:1,lb:.45359237,g:.001,mg:.000001,oz:.028349523125,tonnes:1000,stone:6.35029318},
 temperature:{'°C':1,'°F':1,K:1},
 speed:{'km/h':1,mph:1.609344,'m/s':3.6,knots:1.852,'ft/s':1.09728},
 area:{'m²':1,'ft²':.09290304,'km²':1e6,acres:4046.8564224,hectares:1e4,'in²':.00064516,'cm²':.0001,'yd²':.83612736},
 volume:{litres:1,mL:.001,'m³':1000,'US gallons':3.785411784,'UK gallons':4.54609,'US fluid ounces':.0295735295625,'US cups':.2365882365,'ft³':28.316846592},
 bytes:{MB:1e6,KB:1000,bytes:1,bits:.125,GB:1e9,TB:1e12,KiB:1024,MiB:1048576,GiB:1073741824,TiB:1099511627776},
 duration:{hours:3600,minutes:60,seconds:1,days:86400,weeks:604800,milliseconds:.001}
})){
 const keys=Object.keys(units)
 add(id+'-converter',cap(id)+' converter','Convert '+id+' between '+keys.slice(0,5).join(', ')+' and see the full list.',[field('amount','Amount',1),field('from','From',keys),field('to','To',[...keys.slice(1),keys[0]])],o=>{
  const x=numeric(o.amount),temp=id==='temperature',c=o.from==='K'?x-273.15:o.from==='°F'?(x-32)*5/9:x
  if(temp)check(c>=-273.15,'Temperature is below absolute zero.')
  const value=u=>temp?u==='K'?c+273.15:u==='°F'?c*9/5+32:c:x*units[o.from]/units[u]
  return [o.to,...keys.filter(k=>k!==o.to)].map(k=>fmt(value(k))+' '+k).join('\n')
 },'txt',{action:'Convert'})
}
const roman=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]
function toRoman(n){
 check(Number.isInteger(n)&&n>0&&n<4000,'Use an integer from 1 to 3999 or a Roman numeral.')
 let out=''
 for(const [v,s] of roman)while(n>=v){out+=s;n-=v}
 return out
}
textTool('roman-numerals','Roman numerals','Convert numbers from 1 to 3999 to Roman numerals and back.',s=>{
 let a=s.trim().toUpperCase(),n=0
 if(/^\d+$/.test(a))return toRoman(+a)
 for(const [v,c] of roman)while(a.startsWith(c)){n+=v;a=a.slice(c.length)}
 check(!a&&toRoman(n)===s.trim().toUpperCase(),'Invalid Roman numeral.')
 return n
},'2026')
function spell(n){
 if(n<0)return 'minus '+spell(-n)
 if(n<20)return 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')[n]
 if(n<100)return 'ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')[Math.floor(n/10)-1]+(n%10?'-'+spell(n%10):'')
 for(const [size,unit] of [[1e12,'trillion'],[1e9,'billion'],[1e6,'million'],[1e3,'thousand'],[100,'hundred']])if(n>=size)return spell(Math.floor(n/size))+' '+unit+(n%size?' '+spell(n%size):'')
}
textTool('number-to-words','Number to words','Spell out a whole number in English, up to fifteen digits.',s=>{check(/^-?\d{1,15}$/.test(s.trim()),'Use a whole number of up to 15 digits.');return spell(+s)},'123456')
textTool('amount-in-words','Amount in words','Write a rupee amount in English using lakh, crore and paise.',s=>{
 check(/^\d{1,9}(\.\d{1,2})?$/.test(s.trim()),'Use up to nine digits and two decimal places.')
 const n=Math.round(+s*100),r=Math.floor(n/100)
 return cap((r>=1e7?spell(Math.floor(r/1e7))+' crore ':'')+(r%1e7>=1e5?spell(Math.floor(r%1e7/1e5))+' lakh ':'')+(r%1e5||!r?spell(r%1e5)+' ':'')+(r===1?'rupee':'rupees')+(n%100?' and '+spell(n%100)+(n%100===1?' paisa':' paise'):'')+' only')
},'124051.50')

group='Calculators'
const gcd=(a,b)=>{while(b)[a,b]=[b,a%b];return Math.abs(a)}
const pos=(...a)=>check(a.every(v=>v>0),'Use positive values.')
const ints=(...a)=>check(a.every(Number.isSafeInteger),'Use whole numbers within the safe integer range.')
const amounts=s=>s.trim().split(/[,\s]+/).map(v=>numeric(v))
const values='10, 15, 21, 28, 31'
function calc(id,name,desc,labels,defaults,fn){
 add(id,name,desc,labels.split('|').map((l,i)=>field('v'+i,l,defaults[i])),o=>{
  const r=fn(...Object.values(o).map(x=>numeric(x)))
  return typeof r==='object'?Object.entries(r).map(([k,v])=>k+'   '+(typeof v==='number'?fmt(v):v)).join('\n'):typeof r==='number'?fmt(r):r
 },'txt',{action:'Calculate'})
}
calc('percentage-calculator','Percentage calculator','Find a percentage of a value and the total after adding it.','Value|Percent',[1200,15],(n,p)=>({Portion:n*p/100,'With increase':n*(1+p/100)}))
calc('percentage-change','Percentage change','Measure the absolute and percentage change from an original amount.','Original|New value',[80,96],(a,b)=>({Change:b-a,'Change (%)':100*(b-a)/Math.abs(a)}))
calc('ratio-calculator','Ratio calculator','Simplify a ratio of two whole numbers.','First term|Second term',[1920,1080],(a,b)=>{ints(a,b);pos(a,b);const d=gcd(a,b);return a/d+' ∶ '+b/d})
calc('proportion-calculator','Proportion calculator','Find x when A divided by B equals C divided by x.','A|B|C',[2,3,8],(a,b,c)=>{check(a*b*c!==0,'Use nonzero values.');return c*b/a})
calc('gcd-lcm','GCD and LCM','Find the greatest common divisor and least common multiple.','First integer|Second integer',[18,24],(a,b)=>{ints(a,b);pos(a,b);const d=gcd(a,b);return 'GCD   '+d+'\nLCM   '+BigInt(a/d)*BigInt(b)})
calc('prime-checker','Prime number checker','Test an integer up to one trillion and show the first divisor if composite.','Integer',[127],n=>{ints(n);check(n>=2&&n<=1e12,'Use 2 to 1 trillion.');for(let i=2;i*i<=n;i++)if(n%i===0)return 'Composite   '+i+' × '+n/i;return 'Prime'})
calc('factorial-calculator','Factorial calculator','Calculate the exact product of whole numbers from 1 to n.','Integer from 0 to 5000',[10],n=>{ints(n);check(n>=0&&n<=5000);let r=1n;for(let i=2;i<=n;i++)r*=BigInt(i);return String(r)})
calc('exponent-calculator','Exponent calculator','Raise a number to a power and get a real-valued result.','Base|Power',[2,8],(a,b)=>a**b)
calc('logarithm-calculator','Logarithm calculator','Calculate a logarithm in any positive base other than one.','Value|Base',[1000,10],(a,b)=>{pos(a,b);check(b!==1);return Math.log(a)/Math.log(b)})
calc('modulo-calculator','Modulo calculator','Calculate the nonnegative remainder for division by a positive integer.','Dividend|Divisor',[26,7],(a,b)=>{ints(a,b);pos(b);return (a%b+b)%b})
calc('quadratic-solver','Quadratic equation solver','Find both real or complex roots of ax² + bx + c = 0.','a|b|c',[1,-5,6],(a,b,c)=>{check(a!==0,'The coefficient a must be nonzero.');const d=b*b-4*a*c,x=-b/(2*a),y=Math.sqrt(Math.abs(d))/(2*Math.abs(a));return d<0?fmt(x)+' ± '+fmt(y)+'i':{Root1:x+y,Root2:x-y}})
add('fraction-calculator','Fraction calculator','Add, subtract, multiply or divide two fractions and simplify the result.',[field('a','First fraction','1/2'),field('op','Operation',['+','−','×','÷']),field('b','Second fraction','3/4')],o=>{
 const pair=x=>{check(/^-?\d{1,7}\/[1-9]\d{0,6}$/.test(x.trim()),'Use fractions such as 3/4 with up to seven digits.');return x.split('/').map(Number)}
 const [a,b]=pair(o.a),[c,d]=pair(o.b),[n,m]={'+':[a*d+b*c,b*d],'−':[a*d-b*c,b*d],'×':[a*c,b*d],'÷':[a*d,b*c]}[o.op]
 check(m!==0,'Cannot divide by zero.');const g=gcd(n,m)*Math.sign(m);return n/g+'/'+m/g+' = '+fmt(n/m)
})
for(const [id,title,desc,fn,fields] of [
 ['statistics-calculator','Statistics calculator','Measure count, sum, mean, median, range and mode.',(a,m,sum)=>{const map=new Map();let top=0;for(const v of a){map.set(v,(map.get(v)||0)+1);top=Math.max(top,map.get(v))}return 'Count   '+a.length+'\nSum   '+fmt(sum)+'\nMean   '+fmt(m)+'\nMedian   '+fmt((a[Math.floor(a.length/2)]+a[Math.ceil(a.length/2)-1])/2)+'\nRange   '+fmt(a[a.length-1]-a[0])+'\nMode   '+(top>1?[...map].filter(x=>x[1]===top).map(x=>x[0]).join(', '):'None')}],
 ['standard-deviation','Standard deviation','Compare sample and population variance and standard deviation.',(a,m)=>{const sq=a.reduce((s,x)=>s+(x-m)**2,0);return [a.length,a.length-1].filter(Boolean).map(n=>(n===a.length?'Population':'Sample')+' standard deviation   '+fmt(Math.sqrt(sq/n))+'\nVariance   '+fmt(sq/n)).join('\n')}],
 ['percentile-calculator','Percentile calculator','Find a percentile with inclusive linear interpolation.',(a,m,s,o)=>{const i=(a.length-1)*o.p/100,j=Math.floor(i);return fmt(a[j]+(i-j)*(a[Math.ceil(i)]-a[j]))},[number('p','Percentile',75,0,100)]],
 ['weighted-average','Weighted average','Combine values using a corresponding list of nonnegative weights.',(a,m,s,o)=>{const w=amounts(o.weights),v=amounts(o.source);check(w.length===v.length&&w.every(x=>x>=0),'Enter one nonnegative weight for each value.');return fmt(v.reduce((sum,x,i)=>sum+x*w[i],0)/w.reduce((s,x)=>s+x,0))},[field('weights','Weights','1, 2, 3, 4, 5')]]
])textTool(id,title,desc,(s,o)=>{const a=amounts(s).sort((a,b)=>a-b),sum=a.reduce((x,y)=>x+y,0);return fn(a,sum/a.length,sum,o)},values,fields)
calc('dpi-calculator','DPI calculator','Calculate pixel density from image width and printed width in inches.','Width in pixels|Print width in inches',[1800,6],(a,b)=>{pos(a,b);return {DPI:a/b}})
calc('resolution-calculator','Screen resolution','Find pixel count and pixel density from a display diagonal.','Width (px)|Height (px)|Diagonal (inches)',[1920,1080,24],(w,h,d)=>{pos(w,h,d);return {Megapixels:w*h/1e6,PPI:Math.hypot(w,h)/d}})
calc('golden-ratio','Golden ratio','Find the longer and shorter parts of a length using the golden ratio.','Total length',[100],x=>{pos(x);const v=x*2/(1+Math.sqrt(5));return {Long:v,Short:x-v}})
calc('pace-calculator','Pace calculator','Convert a distance and elapsed minutes to pace and speed.','Distance (km)|Time (minutes)',[5,30],(a,b)=>{pos(a,b);return {'Minutes per km':b/a,'Kilometres per hour':60*a/b}})
calc('fuel-cost-calculator','Fuel cost','Estimate a trip’s fuel use and cost from distance and mileage.','Distance (km)|Mileage (km/L)|Price per litre',[180,15,95],(a,b,c)=>{pos(a,b);return {Litres:a/b,Cost:a*c/b}})
calc('electricity-cost-calculator','Electricity cost','Estimate energy use and variable charges at a flat rate.','Watts|Hours per day|Days|Cost per kWh',[100,8,30,7],(w,h,d,r)=>{check(h<=24&&Math.min(w,h,d,r)>=0);return {kWh:w*h*d/1000,Cost:w*h*d*r/1000}})
calc('split-bill','Split a bill','Divide a total evenly with an optional percentage tip.','Bill|People|Tip (%)',[950,4,10],(a,b,c)=>{ints(b);pos(b);return {Tip:a*c/100,Total:a*(1+c/100),'Per person':a*(1+c/100)/b}})
calc('tip-calculator','Tip calculator','Calculate a service tip and total cost.','Bill|Tip (%)',[500,10],(a,b)=>({Tip:a*b/100,Total:a*(1+b/100)}))
calc('unit-price','Unit price comparison','Compare two prices for different amounts in the same unit.','Price A|Quantity A|Price B|Quantity B',[150,5,220,8],(a,b,c,d)=>{pos(b,d);return {'A per unit':a/b,'B per unit':c/d,'Lower price':a/b===c/d?'Equal':a/b<c/d?'A':'B'}})
group='Business'
calc('discount-calculator','Discount calculator','Find the amount saved and the final price after a percentage discount.','Price|Discount (%)',[1200,20],(a,b)=>{check(b>=0&&b<=100);return {Savings:a*b/100,Price:a*(1-b/100)}})
calc('profit-margin','Profit margin','Compare profit per sale with the selling price.','Cost|Selling price',[60,100],(a,b)=>{pos(b);return {Profit:b-a,'Margin (%)':100*(b-a)/b}})
calc('markup-calculator','Markup calculator','Calculate a selling price using a percentage markup on cost.','Cost|Markup (%)',[600,25],(a,b)=>({Markup:a*b/100,'Selling price':a*(1+b/100)}))
calc('break-even-calculator','Break-even calculator','Estimate whole units needed to cover fixed and variable costs.','Fixed cost|Price per unit|Cost per unit',[12000,125,80],(a,b,c)=>{check(b>c&&a>=0,'Price must exceed variable cost.');return {Units:Math.ceil(a/(b-c))}})
calc('revenue-calculator','Revenue calculator','Calculate sales revenue after returns.','Unit price|Units sold|Units returned',[450,75,5],(a,b,c)=>{check(c>=0&&c<=b);return {Gross:a*b,Returns:a*c,Net:a*(b-c)}})
calc('commission-calculator','Commission calculator','Add percentage commission to base pay.','Sales|Rate (%)|Base pay',[10000,4,500],(a,b,c)=>({Commission:a*b/100,Total:a*b/100+c}))
calc('salary-calculator','Salary converter','Compare gross hourly, weekly and monthly pay using your work schedule.','Annual pay|Weeks per year|Hours per week',[480000,52,40],(a,b,c)=>{pos(b,c);return {Monthly:a/12,Weekly:a/b,Hourly:a/b/c}})
calc('invoice-hours','Invoice hours','Price hours and minutes at an hourly rate.','Hours|Extra minutes|Hourly rate',[8,30,450],(a,b,c)=>{check(b>=0&&b<60);return {'Billable hours':a+b/60,Total:(a+b/60)*c}})
calc('freelance-rate-calculator','Freelance rate','Estimate the hourly rate needed to cover a monthly target and expenses.','Monthly target|Expenses|Billable hours',[40000,6000,80],(a,b,c)=>{pos(c);return {'Hourly rate':(a+b)/c}})
for(const [id,title,labels,k,unit] of [
 ['roas-calculator','Return on ad spend','Revenue from ads|Ad spend',1,'Revenue per unit spent'],
 ['conversion-rate','Conversion rate','Conversions|Visitors',100,'Conversion rate (%)'],
 ['ctr-calculator','Click-through rate','Clicks|Impressions',100,'CTR (%)'],
 ['cpm-calculator','Cost per thousand views','Cost|Impressions',1000,'CPM'],
 ['cpc-calculator','Cost per click','Cost|Clicks',1,'CPC']
])calc(id,title,'Calculate '+title.toLowerCase()+' using '+labels.toLowerCase().replace('|',' and ')+'.',labels,[120,1500],(a,b)=>{pos(b);return {[unit]:k*a/b}})
calc('vat-calculator','VAT calculator','Add or remove a percentage tax using a rate you enter.','Amount|Rate (%)',[120,20],(a,b)=>{check(b>=0);return {'If net, total':a*(1+b/100),'If gross, net':a/(1+b/100)}})
calc('image-savings-calculator','Image savings calculator','Estimate data saved across many image views.','Original KB|Compressed KB|Views',[800,200,1000],(a,b,c)=>{pos(a);return {'Reduction (%)':100*(a-b)/a,'Saved MB':(a-b)*c/1000}})

group='Images'
const images=['png','jpg','jpeg','webp','bmp','gif','avif']
const sourceImage={accept:images,samples:['sample.png'],action:'Create image'}
const tint=(label,value,name='color')=>field(name,label,value,'color')
function photo(id,name,details,fields,draw,out='png',many=false){
 add(id,name,details,fields,async(o,files,h)=>{
  const im=await h.picture(files[0])
  try{
   const result=await draw(im,o,h,files)
   return result?.getContext?h.encode(result):result
  }finally{im.close()}
 },out,{...sourceImage,many,samples:many?['sample.png','qr.png']:['sample.png'],action:out==='png'?'Create image':'Create '+out.toUpperCase()})
}
function surface(im,{canvas}){
 const c=canvas(im.width,im.height),g=c.getContext('2d',{willReadFrequently:true})
 g.drawImage(im,0,0)
 return [c,g]
}
function fitImage(im,w,h,mode,canvas){
 const c=canvas(w,h),g=c.getContext('2d')
 g.fillStyle='#ffffff';g.fillRect(0,0,w,h)
 const k=(mode==='Fit'?Math.min:Math.max)(w/im.width,h/im.height)
 g.imageSmoothingQuality='high'
 g.drawImage(im,(w-im.width*k)/2,(h-im.height*k)/2,im.width*k,im.height*k)
 return c
}
const lum=(r,g,b)=>r*.2126+g*.7152+b*.0722
const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16))
const hex=values=>'#'+values.map(v=>Math.round(Math.min(255,Math.max(0,v))).toString(16).padStart(2,'0')).join('')
const tolerance=number('limit','Tolerance',30,0,255)
const adjust=[
 ['grayscale-image','Grayscale image','Turn color photos into grayscale using perceived brightness.',[],(r,g,b,y)=>[y,y,y]],
 ['sepia-filter','Sepia filter','Add a warm brown photographic tone to a picture.',[],(r,g,b)=>[.393*r+.769*g+.189*b,.349*r+.686*g+.168*b,.272*r+.534*g+.131*b]],
 ['invert-image','Invert colors','Create a photographic negative while keeping transparent areas.',[],(r,g,b)=>[255-r,255-g,255-b]],
 ['threshold-image','Black and white threshold','Convert pixels to black or white at a brightness cutoff.',[number('limit','Threshold',128,0,255)],(r,g,b,y,o)=>y<o.limit?[0,0,0]:[255,255,255]],
 ['posterize-image','Posterize image','Limit the number of brightness levels in each color channel.',[number('levels','Levels per channel',4,2,64)],(r,g,b,y,o)=>[r,g,b].map(v=>Math.round(v*(o.levels-1)/255)*255/(o.levels-1))],
 ['solarize-image','Solarize image','Invert only pixels brighter than your chosen threshold.',[number('limit','Brightness',140,0,255)],(r,g,b,y,o)=>y>o.limit?[255-r,255-g,255-b]:[r,g,b]],
 ['gamma-correction','Gamma correction','Adjust midtones using a custom gamma percentage.',[number('amount','Gamma × 100',140,10,500)],(r,g,b,y,o)=>[r,g,b].map(v=>255*(v/255)**(100/o.amount))],
 ['film-grain','Film grain','Add random monochrome grain with adjustable intensity.',[number('amount','Grain strength',24,1,100)],(r,g,b,y,o)=>{const a=(Math.random()-.5)*2*o.amount;return [r+a,g+a,b+a]}],
 ['duotone-generator','Duotone photo','Map shadows and highlights to two colors of your choice.',[tint('Shadows','#221552'),tint('Highlights','#ffae94','light')],(r,g,b,y,o)=>o.low.map((v,i)=>v+(o.high[i]-v)*y/255)],
 ['colorize-image','Colorize photo','Tint the grayscale intensity of an image using a chosen hue.',[tint('Tint','#b46ee8')],(r,g,b,y,o)=>o.low.map(v=>v*y/255)],
 ['remove-white-background','Remove white background','Make white and near-white pixels transparent in a PNG copy.',[tolerance],(r,g,b,y,o)=>[r,g,b,Math.min(r,g,b)>=255-o.limit?0:undefined]],
 ['green-screen-remover','Green screen remover','Key out green pixels that exceed red and blue by the chosen tolerance.',[tolerance],(r,g,b,y,o)=>[r,g,b,g-Math.max(r,b)>o.limit?0:undefined]],
 ['remove-background','Remove a solid background','Make pixels near a chosen background color transparent.',[tint('Background','#ffffff'),tolerance],(r,g,b,y,o)=>[r,g,b,Math.max(Math.abs(r-o.low[0]),Math.abs(g-o.low[1]),Math.abs(b-o.low[2]))<=o.limit?0:undefined]]
]
for(const [id,title,desc,fields,fn] of adjust)photo(id,title,desc,fields,(im,o,h)=>{
 const [c,g]=surface(im,h),frame=g.getImageData(0,0,c.width,c.height),a=frame.data
 if(o.color)o.low=rgb(o.color)
 if(o.light)o.high=rgb(o.light)
 for(let i=0;i<a.length;i+=4){
  const r=a[i],b=a[i+2],green=a[i+1],v=fn(r,green,b,lum(r,green,b),o)
  a[i]=v[0];a[i+1]=v[1];a[i+2]=v[2];if(v[3]===0)a[i+3]=0
 }
 g.putImageData(frame,0,0);return c
})
for(const [id,title,kernel,base] of [['edge-detection','Edge detection',[-1,-1,-1,-1,8,-1,-1,-1,-1],0],['emboss-image','Emboss image',[-2,-1,0,-1,1,1,0,1,2],128],['photo-to-sketch','Photo to sketch',[-1,-1,-1,-1,8,-1,-1,-1,-1],255]]){
 photo(id,title,'Create a PNG with a '+title.toLowerCase()+' effect using neighboring pixel brightness.',[],(im,o,h)=>{
  const [c,g]=surface(im,h),w=c.width,frame=g.getImageData(0,0,w,c.height),a=frame.data,gray=new Uint8Array(w*c.height)
  for(let i=0;i<gray.length;i++)gray[i]=lum(a[i*4],a[i*4+1],a[i*4+2])
  for(let y=0;y<c.height;y++)for(let x=0;x<w;x++){
   let v=0
   for(let j=0;j<9;j++)v+=kernel[j]*gray[Math.min(c.height-1,Math.max(0,y+Math.floor(j/3)-1))*w+Math.min(w-1,Math.max(0,x+j%3-1))]
   const i=4*(y*w+x);a[i]=a[i+1]=a[i+2]=base===128?base+v:base===255?255-Math.abs(v):Math.abs(v)
  }
  g.putImageData(frame,0,0);return c
 })
}
for(const [id,title,style] of [['blur-image','Blur image','blur'],['hue-shift','Hue shift','hue-rotate']]){
 photo(id,title,'Adjust the '+title.toLowerCase()+' effect and export a PNG.',[number('amount',style==='blur'?'Radius (px)':'Degrees',style==='blur'?4:90,1,style==='blur'?80:360)],(im,o,h)=>{
  const c=h.canvas(im.width,im.height),g=c.getContext('2d')
  check('filter' in g,'Canvas filters are unavailable in this browser.')
  g.filter=style+'('+o.amount+(style==='blur'?'px':'deg')+')';g.drawImage(im,0,0);return c
 })
}
photo('vignette-effect','Vignette effect','Darken the outer edges of a photo with a radial fade.',[number('amount','Strength (%)',65,1,100)],(im,o,h)=>{
 const [c,g]=surface(im,h),w=c.width/2,b=c.height/2
 const grad=g.createRadialGradient(w,b,Math.min(w,b)*.35,w,b,Math.hypot(w,b))
 grad.addColorStop(0,'transparent');grad.addColorStop(1,'rgba(0,0,0,'+o.amount/100+')')
 g.globalCompositeOperation='source-atop';g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);return c
})
const region=['Left','Top','Width','Height'].map((s,i)=>number(s.toLowerCase(),s+' (%)',[20,25,60,20][i],i<2?0:1,i<2?99:100))
for(const fill of [true,false])photo(fill?'image-redact':'image-pixelate',fill?'Redact image area':'Pixelate image area',fill?'Replace a selected rectangle with solid color in a flattened PNG.':'Make a block pattern in a rectangle. Use solid redaction for sensitive details.',[...region,fill?tint('Fill','#000000'):number('block','Block size (px)',16,2,512)],(im,o,h)=>{
 check(o.left+o.width<=100&&o.top+o.height<=100,'Keep the selection inside the image.')
 const [c,g]=surface(im,h),x=Math.floor(c.width*o.left/100),y=Math.floor(c.height*o.top/100),w=Math.ceil(c.width*o.width/100),b=Math.ceil(c.height*o.height/100)
 if(fill){g.fillStyle=o.color;g.fillRect(x,y,w,b)}
 else{const tmp=h.canvas(Math.max(1,w/o.block),Math.max(1,b/o.block));tmp.getContext('2d').drawImage(im,x,y,w,b,0,0,tmp.width,tmp.height);g.imageSmoothingEnabled=false;g.drawImage(tmp,x,y,w,b)}
 return c
})
for(const circle of [true,false])photo(circle?'circle-crop':'rounded-corners',circle?'Circle crop':'Rounded corners',circle?'Crop a centered circle with a transparent background.':'Round photo corners and export a transparent PNG.',circle?[]:[number('radius','Radius (px)',32)],(im,o,h)=>{
 const size=Math.min(im.width,im.height),w=circle?size:im.width,b=circle?size:im.height,c=h.canvas(w,b),g=c.getContext('2d'),r=Math.min(o.radius||0,size/2)
 g.beginPath()
 if(circle)g.arc(w/2,b/2,size/2,0,Math.PI*2)
 else{g.moveTo(r,0);g.arcTo(w,0,w,b,r);g.arcTo(w,b,0,b,r);g.arcTo(0,b,0,0,r);g.arcTo(0,0,w,0,r)}
 g.clip();g.drawImage(im,(w-im.width)/2,(b-im.height)/2);return c
})
for(const [id,title] of [['image-watermark','Watermark image'],['meme-generator','Meme generator'],['add-caption','Add photo caption'],['add-text-to-image','Add text to image']]){
 const meme=id==='meme-generator',wm=id==='image-watermark',caption=id==='add-caption'
 photo(id,title,'Add '+(meme?'outlined top and bottom text':wm?'a translucent diagonal text watermark':caption?'a caption in a new strip below the picture':'a label at a custom position')+' and export a PNG.',[field('label',meme?'Top line':'Text',meme?'Before coffee':'PDFWITHLOVE'),tint('Text color','#ffffff'),number('size','Text size (% of width)',6,1,30),...(meme?[field('bottom','Bottom line','After coffee')]:wm?[number('opacity','Opacity (%)',40,1,100)]:caption?[tint('Strip color','#272635','strip')]:[number('x','Center X (%)',50,1,99),number('y','Center Y (%)',50,1,99)])],(im,o,h)=>{
  const w=im.width,b=im.height,size=w*o.size/100,c=h.canvas(w,b+(caption?size*2:0)),g=c.getContext('2d')
  g.drawImage(im,0,0);if(caption){g.fillStyle=o.strip;g.fillRect(0,b,w,size*2)}
  g.font='bold '+size+'px sans-serif';g.textBaseline='middle';g.textAlign='center';g.fillStyle=o.color
  if(wm){g.globalAlpha=o.opacity/100;g.translate(w/2,b/2);g.rotate(-Math.atan2(b,w))}
  function label(text,x,y){if(meme){g.lineWidth=size*.09;g.strokeText(text,x,y,w*.94)}g.fillText(text,x,y,w*.94)}
  label(o.label,wm?0:w*(o.x||50)/100,wm?0:caption?b+size:meme?size:b*o.y/100)
  if(meme)label(o.bottom,w/2,b-size)
  return c
 })
}
photo('image-to-ascii','Image to ASCII','Map a photo to a grid of characters ordered by brightness.',[number('width','Characters per row',70,8,280)],(im,o,h)=>{
 const c=h.canvas(o.width,Math.max(1,im.height*o.width/im.width/2),'white'),g=c.getContext('2d')
 g.drawImage(im,0,0,c.width,c.height);const a=g.getImageData(0,0,c.width,c.height).data
 let s=''
 for(let i=0;i<a.length;i+=4)s+='@%#*+=-:. '[Math.round(lum(a[i],a[i+1],a[i+2])*9/255)]+((i/4+1)%c.width===0?'\n':'')
 return s
},'txt')
photo('image-palette','Extract image palette','Sample a photo to find its most frequent groups of colors as HEX values.',[number('size','Color count',6,1,24)],(im,o,h)=>{
 const c=h.canvas(128,128),g=c.getContext('2d');g.drawImage(im,0,0,128,128)
 const a=g.getImageData(0,0,128,128).data,m=new Map()
 for(let i=0;i<a.length;i+=4)if(a[i+3]>100){
  const k=(a[i]>>5)*64+(a[i+1]>>5)*8+(a[i+2]>>5),v=m.get(k)||[0,0,0,0]
  v[3]++;for(let j=0;j<3;j++)v[j]+=a[i+j];m.set(k,v)
 }
 return list([...m.values()].sort((a,b)=>b[3]-a[3]).slice(0,o.size).map(v=>hex(v.slice(0,3).map(x=>x/v[3]))),'No opaque colors.')
},'txt')
const packImages=async (rows,h)=>{
 const zip=new JSZip()
 for(const [name,draw] of rows){const c=draw();zip.file(name+'.png',await (await h.encode(c)).arrayBuffer());c.width=0}
 return h.pack(zip)
}
photo('image-split','Split image into tiles','Cut a picture into an ordered grid and download all tiles together.',[number('rows','Rows',2,1,12),number('cols','Columns',2,1,12)],(im,o,h)=>{
 check(im.width>=o.cols&&im.height>=o.rows,'Choose fewer tiles.')
 return packImages(Array.from({length:o.rows*o.cols},(_,i)=>['tile-'+String(i+1).padStart(3,'0'),()=>{
  const col=i%o.cols,row=Math.floor(i/o.cols),x=Math.floor(col*im.width/o.cols),y=Math.floor(row*im.height/o.rows)
  const c=h.canvas(Math.floor((col+1)*im.width/o.cols)-Math.floor(col*im.width/o.cols),Math.floor((row+1)*im.height/o.rows)-Math.floor(row*im.height/o.rows))
  c.getContext('2d').drawImage(im,-x,-y);return c
 }]),h)
},'zip')
for(const [id,title,sizes] of [['favicon-generator','PNG favicon set',[16,32,48,96]],['app-icon-generator','App icon generator',[48,72,96,128,144,152,180,192,256,384,512,1024]],['discord-emote-sticker-maker','Discord emote and sticker',[128,320]]]){
 photo(id,title,'Export square PNGs at '+sizes.join(', ')+' pixels as one ZIP.',[],(im,o,h)=>packImages(sizes.map(n=>['icon-'+n,()=>fitImage(im,n,n,'Fill',h.canvas)]),h),'zip')
}
for(const vertical of [true,false])photo('screenshot-stitch-'+(vertical?'vertical':'horizontal'),vertical?'Stitch images vertically':'Stitch images horizontally','Combine pictures '+(vertical?'top to bottom':'side by side')+' in file order at original resolution.',[],async(im,o,h,files)=>{
 const a=[im]
 try{
  for(const f of files.slice(1))a.push(await h.picture(f))
  const dim=(key,sum)=>a.reduce((n,v)=>sum?n+v[key]:Math.max(n,v[key]),0)
  const c=h.canvas(dim('width',!vertical),dim('height',vertical)),g=c.getContext('2d');let offset=0
  for(const v of a){g.drawImage(v,vertical?0:offset,vertical?offset:0);offset+=vertical?v.height:v.width}
  return c
 }finally{for(const v of a.slice(1))v.close()}
},'png',true)
photo('passport-photo-grid-maker','Passport photo grid','Arrange photos on a 6 × 4 inch print sheet at 300 pixels per inch. Print at actual size.',[number('width','Photo width (mm)',35,5,100),number('height','Photo height (mm)',45,5,100)],(im,o,h)=>{
 const w=Math.round(o.width*300/25.4),b=Math.round(o.height*300/25.4),tile=fitImage(im,w,b,'Fill',h.canvas),c=h.canvas(1800,1200,'white'),g=c.getContext('2d')
 for(let x=6;x+w<=1800;x+=w+12)for(let y=6;y+b<=1200;y+=b+12){g.drawImage(tile,x,y);g.strokeStyle='#aaa';g.strokeRect(x-.5,y-.5,w+1,b+1)}
 return c
})
group='Social'
for(const [id,title,w,b] of [
 ['instagram-post-image','Instagram square post',1080,1080],['instagram-story-image','Instagram story',1080,1920],['x-post-image','X post image',1600,900],['x-header-image','X header image',1500,500],['linkedin-post-image','LinkedIn post image',1200,627],['linkedin-banner-image','LinkedIn profile banner',1584,396],['youtube-thumbnail-image','YouTube thumbnail',1280,720],['youtube-banner-image','YouTube banner',2560,1440],['og-image-maker','Open Graph image',1200,630],['profile-picture-maker','Profile picture',800,800]
])photo(id,title,'Prepare a '+w+' × '+b+' PNG using a centered crop or white padding.',[field('mode','Placement',['Fill','Fit'])],(im,o,h)=>fitImage(im,w,b,o.mode,h.canvas))

group='PDF pages'
const pdfConfig={accept:['pdf'],samples:['sample.pdf']}
function report(id,name,description,fn,fields=[],out='txt'){
 add(id,name,description,fields,(o,[f],h)=>h.readPDF(f,d=>fn(d,f,o,h)),out,{...pdfConfig,action:out==='png'?'Capture page':'Inspect PDF'})
}
report('pdf-page-counter','PDF page counter','Count the pages in a PDF without printing the document.',d=>d.numPages+' pages')
report('pdf-version','PDF version','Read the PDF format version reported by the document parser.',async d=>'PDF '+((await d.getMetadata()).info.PDFFormatVersion||'version unknown'))
report('pdf-page-dimensions','PDF page dimensions','Measure each visible page in points, millimetres and inches.',async d=>{
 const rows=[]
 for(let i=1;i<=d.numPages;i++){
  const p=await d.getPage(i),{width:w,height:h}=p.getViewport({scale:1})
  rows.push('Page '+i+'   '+[1,25.4/72,1/72].map((k,j)=>(w*k).toFixed(2)+' × '+(h*k).toFixed(2)+[' pt',' mm',' in'][j]).join('   '))
 }
 return rows.join('\n')
})
report('pdf-word-counter','PDF word counter','Count selectable words by page. Run OCR first for scanned pages.',async d=>{
 let n=0;const rows=[]
 for(let i=1;i<=d.numPages;i++){
  const page=await d.getPage(i),s=(await page.getTextContent()).items.map(x=>x.str||'').join(' '),count=tokens(s).length
  rows.push('Page '+i+'   '+count);n+=count;page.cleanup()
 }
 return 'Total selectable words   '+n+'\n'+rows.join('\n')
})
report('pdf-structure','PDF structure','Inspect the chapter outline, page labels and PDF document properties.',async d=>json({pages:d.numPages,labels:await d.getPageLabels(),info:(await d.getMetadata()).info,outline:await d.getOutline()}),[],'json')
report('pdf-attachments','PDF attachment list','List the names and byte sizes of embedded documents without opening them.',async d=>list(Object.values(await d.getAttachments()||{}).map(v=>v.filename+'   '+v.content.length+' bytes'),'No document attachments found.'))
report('pdf-size-analyzer','PDF size analyzer','Measure file size, page count and average bytes per page.',(d,f)=>'File size   '+f.size+' bytes\nPages   '+d.numPages+'\nAverage   '+Math.round(f.size/d.numPages)+' bytes per page')
const pageNum=number('page','Page number',1,1,100)
report('pdf-screenshot','PDF page screenshot','Export a single page as a PNG at a resolution you select.',async(d,f,o,h)=>{
 check(o.page<=d.numPages,'Page not found.')
 return h.encode(await h.render(d,o.page,o.dpi))
},[pageNum,number('dpi','Resolution (DPI)',144,40,360)],'png')
const editPDF=(id,name,details,fields,transform)=>add(id,name,details,fields,async(o,[file])=>{
 const doc=await PDFLib.PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false})
 check(doc.getPageCount()<=100,'Choose a PDF with up to 100 pages.')
 const result=await transform(doc,o)
 return (result||doc).save()
},'pdf',{...pdfConfig,action:'Create PDF'})
editPDF('pdf-duplicate','Duplicate PDF page','Insert copies immediately after the selected page.',[pageNum,number('count','Extra copies',1,1,99)],async(d,o)=>{
 check(o.page<=d.getPageCount()&&d.getPageCount()+o.count<=100,'Check the page number and keep the output under 101 pages.')
 for(let i=0;i<o.count;i++){const [copy]=await d.copyPages(d,[o.page-1]);d.insertPage(o.page+i,copy)}
})
editPDF('pdf-margins','Add PDF margins','Expand the visible and printed page area around the original content.',['Left','Right','Top','Bottom'].map(k=>number(k.toLowerCase(),k+' (points)',24,0,720)),dMargins)
function dMargins(d,o){
 for(const p of d.getPages()){
  const {x,y,width,height}=p.getCropBox()
  const box=[x-o.left,y-o.bottom,width+o.left+o.right,height+o.top+o.bottom]
  p.setMediaBox(...box);p.setCropBox(...box)
 }
}
editPDF('pdf-booklet','PDF booklet','Arrange pages two per side in reading order for folded, short-edge duplex printing.',[],async d=>{
 const out=await PDFLib.PDFDocument.create(),n=d.getPageCount(),total=Math.ceil(n/4)*4
 const {width:w,height:b}=d.getPage(0).getSize()
 const sheets=await out.embedPages(d.getPages().filter(p=>p.node.Contents()))
 let i=0
 const pages=d.getPages().map(p=>p.node.Contents()?sheets[i++]:null)
 for(let j=0;j<total/2;j++){
  const p=out.addPage([w*2,b])
  const ids=j%2?[j,total-j-1]:[total-j-1,j]
  ids.forEach((k,col)=>{const page=pages[k];if(!page)return;const scale=Math.min(w/page.width,b/page.height);p.drawPage(page,{x:w*col+(w-page.width*scale)/2,y:(b-page.height*scale)/2,xScale:scale,yScale:scale})})
 }
 return out
})
group='PDF editing'
for(const date of [true,false])editPDF(date?'pdf-add-date':'pdf-bates',date?'Add a date to PDF':'Bates numbering',date?'Place a chosen date at the bottom of each page.':'Add a prefix and fixed-width serial number to every page.',[...(date?[field('date','Date','2026-01-01','date')]:[field('prefix','Prefix','DOC-'),number('first','First number',1,0,9999999),number('width','Minimum digits',6,1,12)]),number('size','Type size (pt)',12,6,72),tint('Text color','#1d2440')],async(d,o)=>{
 const font=await d.embedFont(PDFLib.StandardFonts.Helvetica)
 d.getPages().forEach((p,i)=>{
  const text=date?o.date:o.prefix+String(o.first+i).padStart(o.width,'0'),box=p.getCropBox(),x=box.width-font.widthOfTextAtSize(text,o.size)-18
  check(text&&x>=0,'Enter a shorter label or reduce its size.')
  p.drawText(text,{font,x:box.x+x,y:box.y+16,size:o.size,color:PDFLib.rgb(...rgb(o.color).map(x=>x/255))})
 })
})
group='Convert'
const markdown='# Workshop notes\n\nA **short** introduction.\n\n## Tasks\n- Write the draft\n- Review the [guide](https://example.org/)'
function mdBlocks(s){
 return lines(s).map(line=>{
  const match=line.match(/^(#{1,6})\s+(.+)/)
  return {heading:!!match,size:match?24-match[1].length*2:12,text:(match?match[2]:line).replace(/^[-*] /,'• ').replace(/\*\*(.+?)\*\*/g,'$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1 ($2)')}
 })
}
add('markdown-to-pdf','Markdown to PDF','Turn Markdown headings, lists, text and link addresses into a printable PDF.',[input(markdown,'Markdown')],(o,f,h)=>h.print(mdBlocks(o.source)),'pdf',{action:'Create PDF'})
add('epub-to-pdf','EPUB to PDF','Print the text of unprotected EPUB chapters in reading order. Illustrations are omitted.',[],async(o,[file],h)=>{
 const zip=await JSZip.loadAsync(file)
 const get=async path=>{
  const f=zip.file(path);check(f,'Missing EPUB entry '+path)
  const text=await f.async('string')
  const xml=new DOMParser().parseFromString(text,'application/xml')
  check(!xml.querySelector('parsererror'),'Invalid EPUB metadata.')
  return xml
 }
 const path=(await get('META-INF/container.xml')).querySelector('rootfile')?.getAttribute('full-path')
 check(path,'Missing EPUB book index.')
 const meta=await get(path),items=new Map([...meta.querySelectorAll('manifest item')].map(x=>[x.id,x.getAttribute('href')]))
 const blocks=[]
 for(const ref of meta.querySelectorAll('spine itemref')){
  const href=items.get(ref.getAttribute('idref'))
  if(!href)continue
  const entry=zip.file(decodeURIComponent(new URL(href,'https://book.invalid/'+path).pathname.slice(1)))
  if(!entry)continue
  const template=document.createElement('template')
  template.innerHTML=await entry.async('string')
  template.content.querySelectorAll('style,title,script,nav,svg,iframe,noscript').forEach(x=>x.remove())
  const nodes=[...template.content.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,pre,blockquote,div,td')].filter(x=>!x.querySelector('p,li,div,h1,h2,h3,h4,h5,h6,pre,blockquote,td'))
  for(const x of nodes.length?nodes:[template.content])if(x.textContent.trim())blocks.push({text:x.textContent.trim(),heading:/^H\d$/.test(x.tagName)})
 }
 return h.print(blocks)
},'pdf',{accept:['epub'],action:'Create PDF'})
group='Files'
const anyFile={accept:['*'],samples:['sample.txt'],action:'Inspect file'}
const filesConfig={...anyFile,many:true,samples:['sample.txt','sample.png']}
add('file-inspector','File inspector','Check a file name, reported type, byte count, modification time and header bytes.',[],async(o,[f])=>json({name:f.name,bytes:f.size,type:f.type||'unknown',modified:new Date(f.lastModified).toISOString(),header:hexBytes(new Uint8Array(await f.slice(0,16).arrayBuffer()))}),'json',anyFile)
const hexBytes=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join(' ')
add('hex-viewer','Hex viewer','Inspect an exact byte range in hexadecimal and readable ASCII.',[number('start','Start offset',0,0,2147483647),number('bytes','Bytes to read',512,1,65536)],async(o,[f])=>{
 check(o.start<f.size,'Offset exceeds file size.')
 const a=new Uint8Array(await f.slice(o.start,o.start+o.bytes).arrayBuffer()),out=[]
 for(let i=0;i<a.length;i+=16){const row=a.slice(i,i+16);out.push((o.start+i).toString(16).padStart(8,'0')+'  '+hexBytes(row).padEnd(48)+'  '+Array.from(row,x=>x>31&&x<127?String.fromCharCode(x):'.').join(''))}
 return out.join('\n')
},'txt',anyFile)
add('file-type-detector','File type detector','Identify common document, image, archive and audio signatures from file bytes.',[],async(o,[f])=>{
 const a=new Uint8Array(await f.slice(0,24).arrayBuffer()),s=hexBytes(a).replaceAll(' ','')
 const types={'25504446':'PDF','89504e47':'PNG','ffd8ff':'JPEG','47494638':'GIF','504b0304':'ZIP or ZIP-based document','1f8b':'Gzip','424d':'BMP','377abcaf':'7-Zip','52617221':'RAR','494433':'MP3','4f676753':'Ogg','d0cf11e0':'Microsoft compound document','664c6143':'FLAC','1a45dfa3':'WebM or Matroska'}
 const detected=Object.entries(types).find(([k])=>s.startsWith(k))?.[1]||(s.startsWith('52494646')?String.fromCharCode(...a.slice(8,12)):s.slice(8,16)==='66747970'?'ISO media container':'Unknown signature')
 return detected+'\nHeader   '+hexBytes(a)
},'txt',{...anyFile,samples:['sample.png']})
add('file-size-analyzer','File size analyzer','Compare files by byte count, largest first, with a combined total.',[],(o,files)=>'Total   '+files.reduce((s,f)=>s+f.size,0)+' bytes\n'+[...files].sort((a,b)=>b.size-a.size).map(f=>f.name+'   '+f.size+' bytes').join('\n'),'txt',filesConfig)
add('file-compare','Compare files','Check two files byte by byte and find the first different offset.',[],async(o,files)=>{
 check(files.length===2,'Select two files.')
 const [a,b]=files,n=Math.min(a.size,b.size)
 for(let i=0;i<n;i+=65536){
  const [x,y]=await Promise.all(files.map(async f=>new Uint8Array(await f.slice(i,i+65536).arrayBuffer())))
  const at=x.findIndex((v,j)=>v!==y[j])
  if(at>=0)return 'First difference at byte offset '+(i+at)
 }
 return a.size===b.size?'Byte-for-byte identical.':'One file ends at byte offset '+n
},'txt',filesConfig)
add('duplicate-files','Find duplicate files','Group identical files by size and a local SHA-256 checksum.',[],async(o,files)=>{
 const m=new Map()
 for(const f of files){const key=f.size+'-'+hexBytes(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())));if(!m.has(key))m.set(key,[]);m.get(key).push(f.name)}
 return list([...m.values()].filter(a=>a.length>1).map(a=>a.join(' = ')),'No duplicates found.')
},'txt',filesConfig)
for(const rename of [true,false])add(rename?'batch-rename':'zip-create',rename?'Batch rename files':'Create ZIP archive',rename?'Give files a numbered prefix and keep their extensions in a new ZIP.':'Package files together in a compressed ZIP archive.',rename?[field('prefix','Prefix','Project'),number('first','First number',1)]:[],async(o,files,h)=>{
 const zip=new JSZip(),seen=new Set()
 if(rename)check(/^[\p{L}\p{N}_ -]+$/u.test(o.prefix),'Use a simple file prefix.')
 for(const [i,file] of files.entries()){
  let name=(rename?o.prefix+'-'+String(i+o.first).padStart(3,'0')+(file.name.match(/\.[^.]+$/)?.[0]||''):file.name).replace(/[\\/]/g,'_')
  while(seen.has(name.toLowerCase()))name='copy-'+name
  seen.add(name.toLowerCase());zip.file(name,await file.arrayBuffer())
 }
 return h.pack(zip)
},'zip',{...filesConfig,action:'Create archive'})
add('zip-browser','ZIP browser','List file paths in a ZIP archive without running or opening its contents.',[],async(o,[file])=>list(Object.keys((await JSZip.loadAsync(file)).files),'Empty archive.'),'txt',{accept:['zip','docx','xlsx','pptx','epub'],samples:['sample.docx'],action:'List files'})

group='Data'
const sampleCSV='Name,City,Score\nAsha Roy,Guwahati,85\nRavi Das,Delhi,90\nAsha Roy,Guwahati,85\nMira Sen,,80'
const delimiterChoices=['Comma','Semicolon','Tab','Pipe']
const delimiter=s=>({Comma:',',Semicolon:';',Tab:'\t',Pipe:'|'}[s])
const sqlQuote=x=>x===null?'NULL':typeof x==='number'?fmt(x):"'"+String(x).replaceAll("'","''")+"'"
function insertSQL(rows,name){
 check(/^[A-Za-z_]\w*$/.test(name),'Choose a table name using letters, numbers and underscores.')
 const [head,...values]=rows
 check(values.length&&head.every(x=>x.trim())&&new Set(head).size===head.length,'Use unique named columns and at least one row.')
 return 'INSERT INTO "'+name+'" ('+head.map(s=>'"'+s.replaceAll('"','""')+'"').join(', ')+') VALUES\n'+values.map(row=>'('+row.map(sqlQuote).join(', ')+')').join(',\n')+';'
}
const table=field('table','Table name','results')
function csvTool(id,title,desc,fields,fn,out='csv'){
 add(id,title,desc,[input(id==='tsv-to-csv'?sampleCSV.replaceAll(',','\t'):sampleCSV,id==='tsv-to-csv'?'TSV':'CSV'),...fields],async o=>{
  const {default:csv}=await import('./assets/papaparse.js?v=b23df50ee868')
  const {data,errors}=csv.parse(o.source,{delimiter:id==='tsv-to-csv'?'\t':delimiter(o.from)||',',skipEmptyLines:true})
  check(!errors.length,errors[0]?.message)
  check(data.length&&data.every(row=>row.length===data[0].length),'Check the column count in each row.')
  const result=fn(data,o)
  return typeof result==='string'?result:csv.unparse(result,{delimiter:id==='csv-to-tsv'?'\t':delimiter(o.to)||',',escapeFormulae:true,quotes:id==='csv-formatter'})
 },out,{action:'Process table'})
}
csvTool('csv-analyzer','CSV analyzer','Count rows, columns, unique values and missing cells for every column.',[],([head,...a])=>a.length+' data rows · '+head.length+' columns\n'+head.map((h,i)=>{const v=a.map(r=>r[i]).filter(x=>x.trim());return h+'   '+new Set(v).size+' distinct, '+(a.length-v.length)+' empty'}).join('\n'),'txt')
csvTool('csv-validator','CSV validator','Check row widths, quoting and header names in comma-separated text.',[],rows=>{const head=rows[0];check(new Set(head).size===head.length&&head.every(x=>x.trim()),'Use unique, nonempty headers.');return 'Valid table · '+head.length+' columns · '+(rows.length-1)+' data rows'},'txt')
csvTool('csv-cleaner','CSV cleaner','Trim cell spaces, discard fully blank rows and export clean CSV.',[],a=>a.map(row=>row.map(x=>x.trim())).filter(row=>row.some(Boolean)))
csvTool('csv-duplicates','Find duplicate CSV rows','Export any rows that repeat along with their occurrence counts.',[],([head,...a])=>{
 const m=new Map()
 for(const r of a)m.set(json(r),(m.get(json(r))||0)+1)
 return [[...head,'Occurrences'],...[...m].filter(x=>x[1]>1).map(([s,n])=>[...JSON.parse(s),n])]
})
csvTool('csv-missing','CSV missing values','Show which fields are blank in each data row.',[],([head,...a])=>list(a.flatMap((row,j)=>row.flatMap((x,i)=>x.trim()?[]:['Row '+(j+2)+'   '+head[i]])),'No missing values.'),'txt')
csvTool('csv-split-column','Split a CSV column','Divide a column into multiple fields at a literal separator.',[number('col','Column number',1,1),field('sep','Split at',' ')],([head,...a],o)=>{
 const i=o.col-1;check(i<head.length&&o.sep,'Check the column and separator.')
 const parts=a.map(r=>r[i].split(o.sep)),n=parts.reduce((k,r)=>Math.max(k,r.length),1)
 return [head,...a].map((row,j)=>[...row.slice(0,i),...Array.from({length:n},(_,k)=>j?parts[j-1][k]||'':head[i]+' '+(k+1)),...row.slice(i+1)])
})
csvTool('csv-merge-columns','Merge CSV columns','Combine two columns with a chosen separator and keep other fields.',[number('a','First column',1,1),number('b','Second column',2,1),field('sep','Separator',' / ')],(rows,o)=>{
 check(o.a!==o.b&&Math.max(o.a,o.b)<=rows[0].length,'Choose two different columns.')
 return rows.map(row=>row.flatMap((x,i)=>i===o.a-1?[x+o.sep+row[o.b-1]]:i===o.b-1?[]:[x]))
})
csvTool('csv-formatter','CSV formatter','Quote every CSV field and standardize line endings.',[],x=>x)
csvTool('csv-to-tsv','CSV to TSV','Convert comma-separated values to a tab-separated table.',[],x=>x,'tsv')
csvTool('tsv-to-csv','TSV to CSV','Convert tab-separated data into comma-separated rows.',[],x=>x)
csvTool('csv-delimiter-converter','CSV delimiter converter','Change between comma, tab, semicolon and pipe delimiters.',[field('from','Input separator',delimiterChoices),field('to','Output separator',['Semicolon','Tab','Pipe','Comma'])],x=>x)
csvTool('csv-to-sql','CSV to SQL','Build a SQL INSERT statement from a table with a header row.',[table],(a,o)=>insertSQL(a,o.table),'sql')
csvTool('markdown-table-generator','Markdown table generator','Format a CSV table for a Markdown document, escaping pipe characters.',[],([head,...a])=>[head,head.map(()=>'---'),...a].map(row=>'| '+row.map(x=>x.replaceAll('|','\\|').replace(/\r?\n/g,'<br>')).join(' | ')+' |').join('\n'),'md')
const sampleJSON='{"name":"Asha","scores":[70,82],"address":{"city":"Guwahati","code":123}}'
const object=x=>x!==null&&typeof x==='object'
function ordered(x){
 if(Array.isArray(x))return x.map(ordered)
 return object(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])):x
}
function flatten(x,path='',result=Object.create(null)){
 if(!object(x)||!Object.keys(x).length)result[path]=x
 else for(const [k,v] of Object.entries(x))flatten(v,path+'/'+k.replaceAll('~','~0').replaceAll('/','~1'),result)
 return result
}
textTool('json-sort-keys','Sort JSON keys','Sort nested object keys alphabetically while maintaining array order.',s=>json(ordered(JSON.parse(s))),sampleJSON,[],'json')
textTool('json-flatten','Flatten JSON','Convert nested data into a map of JSON Pointer paths and values.',s=>json(flatten(JSON.parse(s))),sampleJSON,[],'json')
textTool('json-unflatten','Unflatten JSON','Rebuild JSON Pointer paths. Consecutive numeric keys become arrays.',s=>{
 const paths=JSON.parse(s),root=Object.create(null)
 check(object(paths)&&!Array.isArray(paths),'Use a JSON object.')
 if(Object.hasOwn(paths,'')){check(Object.keys(paths).length===1);return json(paths[''])}
 for(const [key,v] of Object.entries(paths)){
  check(key.startsWith('/'),'Each path must start with a slash.')
  const a=key.slice(1).split('/').map(x=>x.replaceAll('~1','/').replaceAll('~0','~'))
  let node=root
  a.forEach((k,i)=>{
   if(i===a.length-1){check(!Object.hasOwn(node,k),'Conflicting paths.');node[k]=v}
   else{if(!Object.hasOwn(node,k))node[k]=Object.create(null);check(node[k]&&Object.getPrototypeOf(node[k])===null,'Conflicting paths.');node=node[k]}
  })
 }
 return json(root,(k,v)=>v&&Object.getPrototypeOf(v)===null&&Object.keys(v).length&&Object.keys(v).every((key,i)=>String(i)===key)?Object.values(v):v)
},json(flatten(JSON.parse(sampleJSON))),[],'json')
textTool('json-path','JSON path lookup','Read a nested value using dot notation and numeric array indices.',(s,o)=>{
 let v=JSON.parse(s)
 const path=o.path.replace(/^\$\.?/,'').replace(/\[(\d+)\]/g,'.$1').replace(/^\./,'')
 for(const k of path?path.split('.'):[]){check(object(v)&&Object.hasOwn(v,k),'Path not found.');v=v[k]}
 return json(v)
},sampleJSON,[field('path','Path','$.scores[1]')],'json')
textTool('json-diff','JSON difference','Compare nested structures by JSON Pointer path, ignoring object key order.',(s,o)=>{
 const a=flatten(JSON.parse(s)),b=flatten(JSON.parse(o.b))
 return list([...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>json(a[k])!==json(b[k])).map(k=>(k||'Root')+'   '+(json(a[k])??'missing')+' → '+(json(b[k])??'missing')),'Identical JSON values.')
},sampleJSON,[field('b','Second JSON',sampleJSON.replace('82','95'),'area')])
function schema(x){
 if(Array.isArray(x))return x.length?{type:'array',items:{anyOf:[...new Set(x.map(v=>json(schema(v))))].map(s=>JSON.parse(s))}}:{type:'array'}
 return object(x)?{type:'object',properties:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,schema(v)])),required:Object.keys(x)}:{type:x===null?'null':typeof x}
}
textTool('json-schema','JSON Schema generator','Infer object properties, required keys and array item types from a JSON sample.',s=>json(schema(JSON.parse(s))),sampleJSON,[],'json')
function ts(x){
 if(Array.isArray(x))return 'Array<'+([...new Set(x.map(ts))].join(' | ')||'unknown')+'>'
 return object(x)?'{ '+Object.entries(x).map(([k,v])=>JSON.stringify(k)+': '+ts(v)).join('; ')+' }':x===null?'null':typeof x
}
textTool('json-to-typescript','JSON to TypeScript','Infer a TypeScript type with nested arrays and object properties.',s=>'export type RecordData = '+ts(JSON.parse(s))+';',sampleJSON,[],'ts')
textTool('json-to-sql','JSON to SQL','Convert an array of flat JSON objects to a SQL INSERT statement.',(s,o)=>{
 const a=JSON.parse(s);check(Array.isArray(a)&&a.length&&a.every(x=>object(x)&&!Array.isArray(x)&&Object.values(x).every(y=>!object(y))),'Use a list of flat records.')
 const keys=[...new Set(a.flatMap(x=>Object.keys(x)))]
 return insertSQL([keys,...a.map(x=>keys.map(k=>Object.hasOwn(x,k)?x[k]:null))],o.table)
},'[{"id":1,"name":"Asha"},{"id":2,"name":"Mira"}]',[table],'sql')
textTool('sql-in-clause','SQL IN clause','Turn one literal per line into a quoted SQL list.',s=>'IN ('+lines(s).map(sqlQuote).join(', ')+')','Asha\nMira\nO’Brien',[],'sql')

group='Developer'
const web='https://example.org/post?topic=music&utm_source=news&fbclid=demo'
for(const utm of [true,false])textTool(utm?'utm-cleaner':'url-cleaner',utm?'UTM cleaner':'Clean tracking links',utm?'Remove UTM campaign parameters while keeping other filters.':'Remove known ad click IDs and campaign parameters from URLs.',s=>{
 const u=new URL(s)
 for(const k of [...u.searchParams.keys()])if(/^utm_/i.test(k)||!utm&&/^(fbclid|gclid|msclkid|mc_cid|mc_eid|dclid|igshid)$/i.test(k))u.searchParams.delete(k)
 return u.href
},web)
textTool('query-string-parser','Query string parser','Read URL query parameters including duplicate keys as a list of pairs.',s=>json([...(s.includes('?')?new URLSearchParams(s.split('?')[1].split('#')[0]):new URLSearchParams(s))]),web,[],'json')
textTool('query-string-builder','Query string builder','Encode a JSON object as a URL query. Lists become repeated parameters.',s=>{
 const x=JSON.parse(s),p=new URLSearchParams()
 check(object(x)&&!Array.isArray(x),'Use a JSON object.')
 for(const [k,v] of Object.entries(x))for(const item of Array.isArray(v)?v:[v]){check(!object(item),'Use flat values.');p.append(k,item)}
 return '?'+p
},'{"search":"paper sizes","page":1}')
textTool('utm-builder','Build a UTM link','Set campaign, medium and source labels in a link without opening it.',(s,o)=>{
 const u=new URL(s)
 for(const k of ['source','medium','campaign'])u.searchParams.set('utm_'+k,o['u'+k])
 return u.href
},'https://example.org/',[field('usource','Source','newsletter'),field('umedium','Medium','email'),field('ucampaign','Campaign','winter')])
textTool('github-url-parser','GitHub URL parser','Identify a repository, owner and remaining path from a GitHub web URL.',s=>{
 const u=new URL(s),[owner,repo,...path]=u.pathname.split('/').filter(Boolean)
 check(u.hostname==='github.com'&&owner&&repo,'Enter a GitHub repository URL.')
 return json({owner,repository:repo.replace(/\.git$/,''),path:path.join('/')})
},'https://github.com/example/project/tree/main',[],'json')
textTool('git-branch-name','Git branch name','Create a lowercase branch name from a task title and category.',(s,o)=>{
 const name=s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')
 check(name,'Include a letter or number.');return o.kind+'/'+name
},'Improve image previews',[field('kind','Category',['feature','fix','release','docs'])])
textTool('conventional-commit','Commit message builder','Format a short Git commit message with an optional scope.',(s,o)=>o.kind+(o.scope?'('+o.scope+')':'')+': '+s.trim(),'add preview',[field('kind','Type',['feat','fix','docs','test','chore','refactor','style','perf']),field('scope','Scope','images')])
for(const parse of [true,false])textTool(parse?'semver-parser':'semver-calculator',parse?'Semantic version parser':'Semantic version calculator',parse?'Separate major, minor, patch, pre-release and build fields.':'Calculate the next major, minor and patch release versions.',s=>{
 const m=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([\w-]+(?:\.[\w-]+)*))?(?:\+([\w-]+(?:\.[\w-]+)*))?$/.exec(s.trim())
 check(m&&!s.includes('_')&&!(m[4]||'').split('.').some(x=>/^0\d+$/.test(x)),'Enter a valid semantic version.')
 const [,a,b,c,pre='',build='']=m
 return parse?json({major:a,minor:b,patch:c,prerelease:pre,build}):'Major   '+(BigInt(a)+1n)+'.0.0\nMinor   '+a+'.'+(BigInt(b)+1n)+'.0\nPatch   '+a+'.'+b+'.'+(BigInt(c)+1n)
},'1.4.3',[],parse?'json':'txt')
const direction=field('mode','Direction',['Encode','Decode'])
for(const [id,name,base,width] of [['binary-converter','Binary',2,8],['octal-converter','Octal',8,3],['ascii-converter','Decimal byte',10,1]]){
 textTool(id,name+' text converter','Convert Unicode text to '+name.toLowerCase()+' UTF-8 bytes and back.',(s,o)=>{
  if(o.mode==='Encode')return Array.from(new TextEncoder().encode(s),v=>v.toString(base).padStart(width,'0')).join(' ')
  return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s.trim().split(/\s+/),x=>{const v=parseInt(x,base);check(/^\d+$/.test(x)&&[...x].every(n=>+n<base)&&v<=255,'Check byte values.');return v}))
 },'Hello!', [direction])
}
textTool('rot13','ROT13 text','Shift Latin letters by thirteen positions. Apply twice to restore the text.',s=>s.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(/[a-m]/i.test(c)?13:-13))),'Hello world')
const morse=Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('').map((c,i)=>[c,'.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(' ')[i]]))
textTool('morse-code','Morse code','Convert Latin letters and digits with a slash separating words.',(s,o)=>o.mode==='Encode'?s.trim().toUpperCase().split(/\s+/).map(w=>[...w].map(c=>morse[c]||fail('Use A to Z and digits.')).join(' ')).join(' / '):s.trim().split(/\s*\/\s*/).map(w=>w.split(/\s+/).map(x=>Object.keys(morse).find(k=>morse[k]===x)||fail('Invalid Morse sequence.')).join('')).join(' '),'Hello 123',[direction])
textTool('unicode-inspector','Unicode inspector','Show each code point with decimal, U+ notation and its UTF-8 bytes.',s=>points(s).map(c=>JSON.stringify(c)+'   '+c.codePointAt(0)+'   U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')+'   '+hexBytes(new TextEncoder().encode(c))).join('\n'),'Assam অসম')
textTool('env-validator','Environment file checker','Check simple KEY=value lines for syntax errors and duplicate keys. Use dummy data.',s=>{
 const seen=new Set(),issues=[]
 lines(s).forEach((v,i)=>{
  if(!v.trim()||v.trim().startsWith('#'))return
  const match=/^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=/.exec(v)
  if(!match||seen.has(match[1]))issues.push('Line '+(i+1)+(match?'   Repeated key':'   Invalid assignment'))
  if(match)seen.add(match[1])
 })
 return list(issues,'Checked '+seen.size+' unique assignments.')
},'APP_NAME=demo\nPORT=8080')
textTool('mcp-config-validator','MCP configuration checker','Check server entries, command arguments and URL fields without calling any servers.',s=>{
 const a=JSON.parse(s).mcpServers
 check(object(a)&&!Array.isArray(a)&&Object.keys(a).length,'Provide an mcpServers object.')
 return Object.entries(a).map(([k,v])=>k+'   '+(v&&(typeof v.command==='string'&&v.command.trim()&&(v.args===undefined||Array.isArray(v.args)&&v.args.every(x=>typeof x==='string'))||typeof v.url==='string'&&/^https?:\/\//.test(v.url))?'Recognized':'Check command or URL')).join('\n')
},'{"mcpServers":{"docs":{"url":"https://example.org/mcp"}}}')

group='Design'
calc('aspect-ratio','Aspect ratio resizer','Scale a design to a new width while preserving its original ratio.','Width|Height|Target width',[1920,1080,800],(w,h,n)=>{pos(w,h,n);return {'New width':n,'New height':n*h/w}})
calc('px-to-rem','Pixels to REM','Convert pixel sizes into CSS rem and relative percentages.','Pixels|Root font size',[24,16],(px,root)=>{pos(root);return {rem:px/root,percent:px/root*100}})
calc('viewport-calculator','Viewport units','Convert a pixel length into viewport width and height units.','Pixels|Viewport width|Viewport height',[64,1280,800],(x,w,h)=>{pos(w,h);return {vw:100*x/w,vh:100*x/h,vmin:100*x/Math.min(w,h),vmax:100*x/Math.max(w,h)}})
calc('grid-calculator','Grid column width','Find usable column width after margins and gutters.','Container (px)|Columns|Gap (px)|Outer margin per side',[1200,12,16,32],(w,n,g,m)=>{ints(n);pos(n);const k=(w-2*m-g*(n-1))/n;pos(k);return {'Column width (px)':k}})
calc('spacing-calculator','Spacing scale','Generate eight multiples of a base spacing unit.','Base size (px)',[8],n=>{pos(n);return Array.from({length:8},(_,i)=>(i+1)+'   '+fmt(n*(i+1))+'px').join('\n')})
calc('type-scale','Type scale','Generate heading and body sizes using a modular scale.','Base size (px)|Ratio',[16,1.25],(size,r)=>{pos(size,r);return ['Small','Body','H6','H5','H4','H3','H2','H1'].map((s,i)=>s+'   '+(size*r**(i-1)).toFixed(2)+'px').join('\n')})
const color=tint('Base color','#6453db'),colorPair=[tint('First color','#5742cc'),tint('Second color','#ffd782','end')]
function contrast(a,b){
 const l=s=>lum(...rgb(s).map(x=>x/255<=.04045?x/255/12.92:((x/255+.055)/1.055)**2.4))+.05
 return Math.max(l(a),l(b))/Math.min(l(a),l(b))
}
add('contrast-checker','Color contrast checker','Compare two colors against WCAG AA and AAA text contrast levels.',colorPair,o=>{
 const k=contrast(o.color,o.end)
 return k.toFixed(3)+' to 1\n'+[['AA large',3],['AA normal',4.5],['AAA large',4.5],['AAA normal',7]].map(([label,n])=>label+'   '+(k>=n?'Pass':'Fail')).join('\n')
})
textTool('wcag-contrast-matrix','Color contrast matrix','Compare all pairs of six-digit HEX colors for text readability.',s=>{
 const a=s.trim().split(/[,\s]+/);check(a.length>1&&a.length<=40&&a.every(v=>/^#[0-9a-f]{6}$/i.test(v)),'Enter 2 to 40 six-digit HEX colors.')
 return ['Color,'+a.join(','),...a.map(x=>x+','+a.map(y=>contrast(x,y).toFixed(3)).join(','))].join('\n')
},'#111111\n#ffffff\n#624ac3',[],'csv')
const px=(key,title,v)=>number(key,title+' (px)',v,0,2000)
function css(id,title,desc,fields,fn){
 add(id,title,desc,fields,o=>'.preview {\n  '+fn(o).join(';\n  ')+';\n}\n','css',{action:'Generate CSS'})
}
const degrees=number('angle','Angle (°)',135,0,360)
css('gradient-generator','Gradient generator','Build a linear CSS gradient with two colors and a custom angle.',[...colorPair,degrees],o=>['background: linear-gradient('+o.angle+'deg, '+o.color+', '+o.end+')'])
css('border-radius','CSS border radius','Round the four corners of a box independently.',[px('a','Top left',32),px('b','Top right',8),px('c','Bottom right',32),px('d','Bottom left',8)],o=>['border-radius: '+Object.values(o).map(n=>n+'px').join(' ')])
for(const text of [false,true])css(text?'text-shadow-generator':'css-shadow',text?'Text shadow':'Box shadow','Set a CSS '+(text?'text':'box')+' shadow with custom offset, blur and opacity.',[number('x','X offset (px)',2,-500,500),number('y','Y offset (px)',6,-500,500),px('blur','Blur',14),tint('Shadow','#101625'),number('alpha','Opacity (%)',25,0,100)],o=>[(text?'text':'box')+'-shadow: '+o.x+'px '+o.y+'px '+o.blur+'px rgba('+rgb(o.color).join(', ')+', '+o.alpha/100+')'])
css('glassmorphism-generator','Glass panel CSS','Generate a translucent panel with adjustable blur and rounded edges.',[color,px('blur','Blur',16),px('r','Corners',16),number('a','Opacity (%)',20,0,100)],o=>['background: rgba('+rgb(o.color).join(', ')+','+o.a/100+')','backdrop-filter: blur('+o.blur+'px)','border: 1px solid #ffffff55','border-radius: '+o.r+'px'])
css('css-button-generator','Button CSS','Generate a colored button with text, padding and corner controls.',[...colorPair,px('x','Horizontal padding',22),px('y','Vertical padding',12),px('r','Radius',14)],o=>['background: '+o.color,'color: '+o.end,'padding: '+o.y+'px '+o.x+'px','border: 0','border-radius: '+o.r+'px','cursor: pointer'])
css('neo-brutalism-generator','Bold outline CSS','Create a solid outline and offset shadow with two colors.',[...colorPair,px('w','Border',3),px('s','Offset',6)],o=>['background: '+o.end,'border: '+o.w+'px solid '+o.color,'box-shadow: '+o.s+'px '+o.s+'px '+o.color])
css('neumorphism-generator','Soft relief CSS','Make a raised panel with opposing light and dark shadows.',[tint('Panel','#e4e9f6'),px('s','Offset',8),px('b','Blur',16)],o=>['background: '+o.color,'box-shadow: '+o.s+'px '+o.s+'px '+o.b+'px #0002, -'+o.s+'px -'+o.s+'px '+o.b+'px #fff9','border-radius: 20px'])
css('css-blob-generator','Organic shape CSS','Shape a rounded asymmetric element with adjustable curves.',[color,...['a','b','c','d'].map((k,i)=>number(k,'Curve '+(i+1)+' (%)',[40,62,35,71][i],1,99))],o=>['background: '+o.color,'aspect-ratio: 1','border-radius: '+[o.a,100-o.a,o.b,100-o.b].join('% ')+'% / '+[o.c,o.d,100-o.d,100-o.c].join('% ')+'%'])
css('css-pattern-generator','Repeating stripe CSS','Create a repeating two-tone striped background.',[...colorPair,degrees,number('s','Stripe width (px)',12,1,500)],o=>['background: repeating-linear-gradient('+o.angle+'deg, '+o.color+' 0 '+o.s+'px, '+o.end+' '+o.s+'px '+o.s*2+'px)'])
css('css-grid-builder','CSS grid builder','Choose columns, rows and gaps for a responsive CSS grid.',[number('n','Columns',3,1,100),number('m','Rows',2,1,100),px('g','Gap',16)],o=>['display: grid','grid-template-columns: repeat('+o.n+', minmax(0, 1fr))','grid-template-rows: repeat('+o.m+', auto)','gap: '+o.g+'px'])
css('clamp-generator','Fluid font clamp','Scale font size between two viewport widths using a CSS clamp rule.',[px('min','Minimum text',16),px('max','Maximum text',42),px('a','Small viewport',360),px('b','Large viewport',1440)],o=>{
 check(o.b>o.a&&o.max>=o.min,'Increase the maximums.');const k=(o.max-o.min)/(o.b-o.a)
 return ['font-size: clamp('+o.min+'px, '+fmt(o.min-o.a*k)+'px + '+fmt(k*100)+'vw, '+o.max+'px)']
})
const blend=(a,b,p)=>hex(a.map((v,i)=>v+(b[i]-v)*p))
add('tailwind-color-shades','Tailwind color shades','Create eleven custom CSS color variables from light 50 to dark 950.',[color],o=>':root {\n'+[50,100,200,300,400,500,600,700,800,900,950].map(v=>'  --color-custom-'+v+': '+blend(rgb(o.color),[0,0,0].map(()=>v<500?255:0),Math.abs(500-v)/500)+';').join('\n')+'\n}','css')
add('palette-generator','Color palette','Interpolate a series of HEX colors between two chosen endpoints.',[...colorPair,number('n','Steps',5,2,100)],o=>Array.from({length:o.n},(_,i)=>blend(rgb(o.color),rgb(o.end),i/(o.n-1))).join('\n'))
const dims=[number('w','Width (px)',1200,1,4000),number('h','Height (px)',630,1,4000)]
function draw(id,name,desc,fields,fn){
 add(id,name,desc,fields,async(o,files,h)=>{const c=h.canvas(o.w||512,o.h||512),g=c.getContext('2d');fn(g,c.width,c.height,o);return h.encode(c)},'png',{action:'Generate PNG'})
}
draw('placeholder-image','Placeholder image','Make a labeled image of a specific size for a layout.',[...dims,...colorPair,field('label','Label (blank for size)','')],(g,w,h,o)=>{
 g.fillStyle=o.color;g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.fillStyle=o.end;g.font='bold '+Math.min(h*.4,w*.09)+'px sans-serif';g.fillText(o.label||w+' × '+h,w/2,h/2,w*.9)
})
draw('text-favicon','Text favicon','Draw one or two letters in a square PNG for a site icon.',[...colorPair,field('label','Initials','PW'),number('size','Side (px)',64,16,512)],(g,w,h,o)=>{
 const n=o.size;g.canvas.width=g.canvas.height=n;g.fillStyle=o.color;g.fillRect(0,0,n,n);g.fillStyle=o.end;g.textAlign='center';g.textBaseline='middle';g.font='bold '+n*.65+'px sans-serif';g.fillText(points(o.label).slice(0,2).join(''),n/2,n*.54,n*.9)
})
draw('background-generator','Gradient background','Create a downloadable PNG with a two-color gradient.',[...dims,...colorPair,degrees],(g,w,h,o)=>{
 const a=o.angle*Math.PI/180,k=Math.abs(w*Math.sin(a))+Math.abs(h*Math.cos(a)),x=Math.sin(a)*k/2,y=-Math.cos(a)*k/2
 const fill=g.createLinearGradient(w/2-x,h/2-y,w/2+x,h/2+y);fill.addColorStop(0,o.color);fill.addColorStop(1,o.end);g.fillStyle=fill;g.fillRect(0,0,w,h)
})
draw('mesh-gradient-generator','Mesh gradient background','Blend three adjustable colors into a soft PNG background.',[...dims,...colorPair,tint('Third color','#16c5be','third')],(g,w,h,o)=>{
 g.fillStyle=o.color;g.fillRect(0,0,w,h)
 for(const [x,y,v] of [[w,0,o.end],[w*.3,h,o.third]]){const gradient=g.createRadialGradient(x,y,0,x,y,Math.max(w,h)*.86);gradient.addColorStop(0,v);gradient.addColorStop(1,v+'00');g.fillStyle=gradient;g.fillRect(0,0,w,h)}
})
draw('pattern-generator','Dot pattern generator','Create a dotted PNG in two custom colors with adjustable spacing.',[...dims,...colorPair,number('space','Spacing (px)',36,8,600)],(g,w,h,o)=>{
 g.fillStyle=o.color;g.fillRect(0,0,w,h);g.fillStyle=o.end
 for(let x=o.space/2;x<w;x+=o.space)for(let y=o.space/2;y<h;y+=o.space){g.beginPath();g.arc(x,y,o.space*.14,0,Math.PI*2);g.fill()}
})
draw('noise-texture-generator','Noise texture','Generate random grayscale texture at a custom size and opacity.',[...dims,number('a','Opacity (%)',35,1,100)],(g,w,h,o)=>{
 const frame=g.createImageData(w,h),a=frame.data
 for(let i=0;i<a.length;i+=4){a[i]=a[i+1]=a[i+2]=Math.random()*255;a[i+3]=o.a*2.55}
 g.putImageData(frame,0,0)
})
group='Calculators'
const day=86400000
function date(v){
 const d=new Date(v+'T00:00:00Z')
 check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'Choose a valid date.')
 return d
}
const iso=d=>d.toISOString().slice(0,10)
const start=field('a','Start date','2026-01-01','date'),end=field('b','End date','2026-02-01','date')
add('date-difference','Date difference','Compare calendar dates in days, weeks and hours.',[start,end],o=>{const n=(date(o.b)-date(o.a))/day;return n+' days\n'+fmt(n/7)+' weeks\n'+n*24+' hours'})
add('add-days','Add or subtract days','Move a calendar date forward or backward by a signed number of days.',[start,number('n','Days',30,-1000000,1000000)],o=>iso(new Date(+date(o.a)+day*o.n)))
add('working-days','Working days','Count Monday through Friday between two dates, including both. Holidays are included.',[start,end],o=>{
 const a=date(o.a),n=(date(o.b)-a)/day+1;pos(n);let count=Math.floor(n/7)*5
 for(let i=0;i<n%7;i++)if((a.getUTCDay()+6+i)%7<5)count++
 return count+' weekdays'
})
add('week-number','ISO week number','Find the ISO week year and week number of a calendar date.',[start],o=>{
 const d=date(o.a);d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const y=d.getUTCFullYear()
 return y+'-W'+String(Math.ceil(((d-Date.UTC(y,0,1))/day+1)/7)).padStart(2,'0')
})
add('age-calculator','Age calculator','Find completed years, months and days between two dates.',[field('a','Date of birth','2000-01-01','date'),end],o=>{
 const a=date(o.a),b=date(o.b)
 check(b>=a,'The end must be on or after the start.')
 const anniversary=n=>new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+n,Math.min(a.getUTCDate(),new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+n+1,0)).getUTCDate())))
 let months=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth()
 if(anniversary(months)>b)months--
 return Math.floor(months/12)+' years, '+months%12+' months, '+(b-anniversary(months))/day+' days'
})
const zones=['Asia/Kolkata','UTC','Europe/London','Asia/Tokyo','America/New_York','Australia/Sydney','Asia/Dubai','Europe/Paris']
const inZone=(d,z)=>d.toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'long',timeZone:z})
add('world-clock','World clock','Get the current time in eight cities and time zones.',[],()=>{const now=new Date();return zones.map(z=>z+'   '+inZone(now,z)).join('\n')},'txt',{action:'Check time'})
const stamp=field('time','Time with UTC offset','2026-07-01T10:30:00+05:30')
add('timezone-converter','Time zone converter','Convert an ISO timestamp into a named IANA zone, including daylight changes.',[stamp,field('zone','Time zone','Europe/London')],o=>inZone(new Date(checkedTime(o.time)),o.zone))
function checkedTime(s){
 const t=Date.parse(s)
 check(Number.isFinite(t)&&/(Z|[+-]\d\d:\d\d)$/i.test(s),'Include a UTC offset such as +05:30 or Z.')
 return t
}
add('iso-8601-formatter','ISO 8601 formatter','Normalize a timestamp with an explicit time zone to UTC and Unix time.',[stamp],o=>{const n=checkedTime(o.time);return new Date(n).toISOString()+'\nUnix seconds   '+n/1000})
add('relative-time','Relative time','Describe a timestamp relative to the current time using a suitable unit.',[stamp],o=>{
 const diff=(checkedTime(o.time)-Date.now())/1000
 for(const [n,k] of [[86400,'day'],[3600,'hour'],[60,'minute'],[1,'second']])if(Math.abs(diff)>=n||n===1)return new Intl.RelativeTimeFormat('en').format(Math.round(diff/n),k)
})
add('random-number','Random numbers','Pick uniformly distributed integers within inclusive limits.',[number('a','Minimum',1,-1e8,1e8),number('b','Maximum',100,-1e8,1e8),number('n','How many',5,1,5000)],o=>{check(o.a<=o.b);return Array.from({length:o.n},()=>o.a+random(o.b-o.a+1)).join('\n')})
add('random-color','Random colors','Generate random HEX colors for a design project.',[number('n','How many',6,1,1000)],o=>Array.from({length:o.n},()=>hex([random(256),random(256),random(256)])).join('\n'))
textTool('random-picker','Random picker','Select entries from a list without picking the same row twice.',(s,o)=>{const a=lines(s).filter(x=>x.trim());check(a.length>=o.n,'Choose fewer entries.');return shuffle(a).slice(0,o.n).join('\n')},'Red\nGreen\nBlue',[number('n','Items to select',1,1)])

group='Media'
function shiftSubtitle(s,o){
 const offset=Math.round(numeric(o.offset)*1000)
 function time(v){
  const [ms,sec,min,h=0]=v.split(/[:,.]/).reverse().map(Number)
  check(min<60&&sec<60,'Invalid cue time.')
  const n=ms+1000*(sec+60*(min+60*h))+offset
  check(n>=0,'The shift would place a cue before zero. Choose a smaller negative offset.')
  return [Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+(o.format==='VTT'?'.':',')+String(n%1000).padStart(3,'0')
 }
 let count=0
 const result=s.replace(/^\ufeff?WEBVTT[^\r\n]*\r?\n(?:\r?\n)?/,'').replace(/^((?:\d+:)?\d{2}:\d{2}[.,]\d{3})[ \t]+-->[ \t]+((?:\d+:)?\d{2}:\d{2}[.,]\d{3})/gm,(_,a,b)=>{count++;return time(a)+' --> '+time(b)})
 check(count>0,'Paste SRT or WebVTT subtitles with time ranges.')
 return (o.format==='VTT'?'WEBVTT\n\n':'')+result
}
for(const ext of ['srt','vtt'])add(ext==='srt'?'srt-vtt-subtitle-shifter':'vtt-shifter',ext==='srt'?'SRT subtitle shifter':'WebVTT subtitle shifter','Shift all '+ext.toUpperCase()+' cues by a positive or negative number of seconds. Text and cue order stay intact.',[input(ext==='srt'?'1\n00:00:03,000 --> 00:00:04,200\nHello!':'WEBVTT\n\n00:03.000 --> 00:04.200\nHello!','Subtitles'),field('offset','Shift (seconds)','1.5')],o=>shiftSubtitle(o.source,{...o,format:ext.toUpperCase()}),ext,{action:'Shift subtitles'})
add('video-inspector','Video inspector','Check the native dimensions, duration and file size of a local video.',[],async(o,[file])=>{
 const video=document.createElement('video'),url=URL.createObjectURL(file)
 try{
  await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=()=>reject(Error('Video format unavailable.'));video.preload='metadata';video.src=url})
  return video.videoWidth+' × '+video.videoHeight+' px\nDuration   '+(isFinite(video.duration)?fmt(video.duration)+' seconds':'Unknown')+'\nSize   '+file.size+' bytes'
 }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
},'txt',{accept:['mp4','webm','mov'],samples:['demo.webm'],action:'Inspect video'})
const audioFiles=['wav','mp3','m4a','flac','ogg','aac','webm','mp4']
function audioTool(id,title,details,fields,fn,out='wav',many=false){
 add(id,title,details,fields,async(o,files,h)=>{
  const ctx=new OfflineAudioContext(2,1,44100),tracks=[]
  for(const file of files)tracks.push(await ctx.decodeAudioData(await file.arrayBuffer()))
  const b=tracks[0],a=Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i))
  return fn(a,b.sampleRate,o,tracks,h)
 },out,{accept:audioFiles,samples:many?['demo.webm','demo.webm']:['demo.webm'],action:out==='wav'?'Create WAV':'Inspect audio',many,symbol:'music'})
}
async function audioFile(a,sampleRate=44100){
 const {wav}=await import('./media.js?v=b1b8b0c7fa72')
 const length=a[0].length
 return wav({sampleRate,length,numberOfChannels:a.length,duration:length/sampleRate,getChannelData:k=>a[k]},{},'towav')
}
audioTool('audio-inspector','Audio inspector','Read channel count, duration and peak level after decoding at 44.1 kHz.',[],(a,r)=>{
 let peak=0;for(const channel of a)for(const sample of channel)peak=Math.max(peak,Math.abs(sample))
 return a.length+' channels\nDuration   '+fmt(a[0].length/r)+' seconds\nPeak   '+fmt(peak*100)+'%'
},'txt')
audioTool('audio-waveform','Audio waveform','Draw the first channel as a PNG waveform for a local sound file.',[color],(a,r,o,b,h)=>{
 const c=h.canvas(1200,360,'#ffffff'),g=c.getContext('2d'),v=a[0]
 g.fillStyle=o.color
 for(let i=0;i<c.width;i++){
  let peak=0
  for(let j=Math.floor(i*v.length/c.width);j<(i+1)*v.length/c.width;j++)peak=Math.max(peak,Math.abs(v[j]))
  g.fillRect(i,180-peak*170,1,Math.max(1,peak*340))
 }
 return h.encode(c)
},'png')
audioTool('audio-fade','Audio fade','Gradually fade in the start and fade out the end of your audio.',[field('start','Fade in (seconds)',.3),field('end','Fade out (seconds)',.5)],(a,r,o)=>{
 const x=numeric(o.start)*r,y=numeric(o.end)*r
 check(x>=0&&y>=0,'Fade times must be nonnegative.')
 return audioFile(a.map(v=>v.map((s,i)=>s*Math.min(1,x?i/x:1,y?(v.length-i-1)/y:1))),r)
})
audioTool('normalize-audio','Normalize audio','Scale all channels together to a chosen percentage of peak volume.',[number('peak','Target peak (%)',90,1,100)],(a,r,o)=>{
 let m=0
 for(const v of a)for(const s of v)m=Math.max(m,Math.abs(s))
 check(m>0,'The track is silent.')
 return audioFile(a.map(v=>v.map(x=>x*o.peak/100/m)),r)
})
audioTool('stereo-to-mono','Audio to mono','Average all channels of a sound file into one WAV channel.',[],(a,r)=>{
 const v=new Float32Array(a[0].length)
 for(const track of a)for(let i=0;i<v.length;i++)v[i]+=track[i]/a.length
 return audioFile([v],r)
})
audioTool('audio-speed','Audio speed','Change duration and pitch together by resampling a sound file.',[number('speed','Playback speed (%)',125,25,400)],(a,r,o)=>{
 const k=o.speed/100
 return audioFile(a.map(v=>Float32Array.from({length:Math.floor(v.length/k)},(_,i)=>{
  const p=i*k,j=Math.floor(p);return v[j]+((v[j+1]??v[j])-v[j])*(p-j)
 })),r)
})
audioTool('remove-silence','Trim audio silence','Remove quiet sections at the start and end using a volume threshold.',[number('level','Threshold (% of full scale)',1,0,90)],(a,r,o)=>{
 let first=a[0].length,last=-1
 for(const v of a)for(let i=0;i<v.length;i++)if(Math.abs(v[i])>o.level/100){first=Math.min(i,first);last=Math.max(i,last)}
 check(last>=first,'No sound above this threshold.')
 return audioFile(a.map(v=>v.subarray(first,last+1)),r)
})
audioTool('audio-joiner','Join audio tracks','Combine sound files in the chosen order into one stereo WAV.',[],(a,r,o,tracks)=>{
 const n=tracks.reduce((s,x)=>s+x.length,0),out=[new Float32Array(n),new Float32Array(n)]
 let pos=0
 for(const track of tracks){out.forEach((v,i)=>v.set(track.getChannelData(i%track.numberOfChannels),pos));pos+=track.length}
 return audioFile(out,r)
},'wav',true)
group='Sound'
const hz=number('hz','Frequency (Hz)',440,20,16000)
function synth(id,title,details,fields,sample,channels=1){
 add(id,title,details,[...fields,number('length','Duration (seconds)',3,1,60)],o=>audioFile(Array.from({length:channels},(_,c)=>Float32Array.from({length:44100*o.length},(_,i)=>.1*sample(i/44100,o,c)*Math.min(1,i/220,(44100*o.length-1-i)/220)))),'wav',{action:'Create sound'})
}
const sine=(t,f)=>Math.sin(2*Math.PI*t*f)
synth('tone-generator','Tone generator','Generate a short sine, square or triangle wave at a chosen frequency.',[hz,field('wave','Wave shape',['Sine','Square','Triangle'])],(t,o)=>o.wave==='Square'?Math.sign(sine(t,o.hz)):o.wave==='Triangle'?Math.asin(sine(t,o.hz))*2/Math.PI:sine(t,o.hz))
synth('frequency-sweep','Frequency sweep','Generate a linear sweep between two frequencies.',[hz,number('end','End frequency (Hz)',1200,20,16000)],(t,o)=>sine(t,o.hz+(o.end-o.hz)*t/(2*o.length)))
synth('noise-generator','White noise generator','Create a short mono white noise recording as WAV.',[],()=>Math.random()*2-1)
synth('binaural-beats','Stereo tone pair','Generate a stereo file with a frequency difference between left and right channels.',[hz,number('diff','Difference (Hz)',5,1,100)],(t,o,c)=>sine(t,o.hz+c*o.diff),2)
synth('metronome','Metronome track','Create an evenly spaced click track at a chosen tempo.',[number('bpm','Beats per minute',90,20,400)],(t,o)=>{const phase=t%(60/o.bpm);return sine(phase,880)*Math.exp(-phase*60)})
synth('dtmf-generator','DTMF tone generator','Synthesize the two frequencies of one telephone keypad button.',[field('key','Key',points('123A456B789C*0#D'))],(t,o)=>{const i='123A456B789C*0#D'.indexOf(o.key);return (sine(t,[697,770,852,941][Math.floor(i/4)])+sine(t,[1209,1336,1477,1633][i%4]))/2})

const formats=()=>import('./assets/local-formats.js?v=cdf19f0b0b37')
group='Images'
for(const [id,title,description,fields] of [
 ['batch-convert','Batch convert images','Export a folder of pictures as JPG, PNG or WebP in one ZIP.',[field('format','Output format',['png','jpg','webp'])]],
 ['batch-compress','Batch compress images','Encode images together with one JPEG quality setting and a white background.',[number('quality','JPEG quality (%)',75,1,100)]],
 ['batch-rotate','Batch rotate images','Rotate all selected pictures clockwise and save the PNG copies together.',[field('rotation','Degrees',['90','180','270'])]],
 ['batch-crop','Batch crop images','Crop each image to the same centered aspect ratio without stretching.',[field('ratio','Aspect ratio',['1:1','4:5','16:9','9:16','3:2'])]]
])add(id,title,description,fields,async(o,files,h)=>{
 const zip=new JSZip(),ext=o.format||(o.quality?'jpg':'png')
 for(const [i,f] of files.entries()){
  const im=await h.picture(f)
  try{
   let w=im.width,b=im.height
   if(o.ratio){const [x,y]=o.ratio.split(':').map(Number);w=Math.min(w,b*x/y);b=w*y/x}
   const turn=+o.rotation%180===90
   const c=h.canvas(turn?b:w,turn?w:b,ext==='jpg'?'white':null),g=c.getContext('2d')
   g.translate(c.width/2,c.height/2);if(o.rotation)g.rotate(+o.rotation*Math.PI/180);g.drawImage(im,-im.width/2,-im.height/2)
   const output=await h.encode(c,ext,(o.quality||90)/100)
   zip.file('image-'+String(i+1).padStart(2,'0')+'.'+ext,await output.arrayBuffer());c.width=0
  }finally{im.close()}
 }
 return h.pack(zip)
},'zip',{...sourceImage,samples:['sample.png','qr.png'],many:true,action:'Process images'})
photo('sprite-sheet-generator','Sprite sheet generator','Place images into equal square cells in one PNG sprite sheet.',[number('cols','Columns',2,1,30),number('size','Cell size (px)',128,8,1024)],async(im,o,h,files)=>{
 const c=h.canvas(o.cols*o.size,Math.ceil(files.length/o.cols)*o.size),g=c.getContext('2d')
 for(const [i,file] of files.entries()){
  const v=i===0?im:await h.picture(file),scale=o.size/Math.max(v.width,v.height)
  g.drawImage(v,(i%o.cols)*o.size,Math.floor(i/o.cols)*o.size,v.width*scale,v.height*scale)
  if(i)v.close()
 }
 return c
},'png',true)
photo('pixel-art-maker','Pixel art maker','Resample a photo into large blocks of color with sharp edges.',[number('px','Block size (px)',12,2,500)],(im,o,h)=>{
 const c=h.canvas(im.width,im.height),g=c.getContext('2d'),small=h.canvas(Math.max(1,im.width/o.px),Math.max(1,im.height/o.px))
 small.getContext('2d').drawImage(im,0,0,small.width,small.height);g.imageSmoothingEnabled=false;g.drawImage(small,0,0,c.width,c.height);return c
})
photo('halftone-generator','Halftone image','Draw black dots whose size follows the lightness of the original picture.',[number('step','Dot spacing',8,4,80)],(im,o,h)=>{
 const c=h.canvas(im.width,im.height,'white'),g=c.getContext('2d'),s=h.canvas(Math.ceil(im.width/o.step),Math.ceil(im.height/o.step),'white'),sg=s.getContext('2d')
 sg.drawImage(im,0,0,s.width,s.height);const data=sg.getImageData(0,0,s.width,s.height).data
 g.fillStyle='black'
 for(let i=0;i<data.length;i+=4){g.beginPath();g.arc((i/4%s.width+.5)*o.step,(Math.floor(i/4/s.width)+.5)*o.step,o.step*.6*Math.sqrt(Math.max(0,1-lum(...data.subarray(i,i+3))/255)),0,Math.PI*2);g.fill()}
 return c
})
photo('gif-maker','Animated GIF maker','Turn a sequence of photos into a looping GIF with a shared frame size.',[number('w','Width',320,16,900),number('h','Height',240,16,900),number('delay','Frame duration (ms)',500,20,10000)],async(im,o,h,files)=>{
 const {GIFEncoder,quantize,applyPalette}=await formats(),enc=GIFEncoder()
 for(const [i,f] of files.entries()){
  const v=i===0?im:await h.picture(f),c=fitImage(v,o.w,o.h,'Fit',h.canvas)
  if(i)v.close()
  const rgba=c.getContext('2d').getImageData(0,0,o.w,o.h).data,palette=quantize(rgba,256)
  enc.writeFrame(applyPalette(rgba,palette),o.w,o.h,{palette,delay:o.delay,repeat:0})
 }
 enc.finish();return new Blob([enc.bytes()],{type:'image/gif'})
},'gif',true)
photo('image-to-ico','Image to ICO','Create a square Windows icon with one embedded PNG size.',[field('size','Icon size',['256','128','64','48','32','16'])],async(im,o,h)=>{
 const n=Number(o.size),blob=await h.encode(fitImage(im,n,n,'Fill',h.canvas)),v=new DataView(new ArrayBuffer(22))
 v.setUint16(2,1,true);v.setUint16(4,1,true);v.setUint8(6,n%256);v.setUint8(7,n%256)
 v.setUint16(10,1,true);v.setUint16(12,32,true);v.setUint32(14,blob.size,true);v.setUint32(18,22,true)
 return new Blob([v,blob],{type:'image/x-icon'})
},'ico')
photo('color-extractor','Pick a pixel color','Read the exact RGBA and HEX value at a pixel, starting at the top left.',[number('x','Column (from zero)',0,0,12500),number('y','Row (from zero)',0,0,12500)],(im,o,h)=>{
 check(o.x<im.width&&o.y<im.height,'Choose coordinates inside the image.')
 const [,g]=surface(im,h),a=Array.from(g.getImageData(o.x,o.y,1,1).data)
 return hex(a)+'\nrgba('+a.slice(0,3).join(', ')+', '+fmt(a[3]/255)+')'
},'txt')
photo('photo-editor','Photo editor','Apply brightness, contrast, saturation, grayscale and rotation together.',[number('b','Brightness (%)',105,0,300),number('c','Contrast (%)',105,0,300),number('s','Saturation (%)',110,0,400),number('g','Grayscale (%)',0,0,100),field('r','Rotate clockwise',['0','90','180','270'])],(im,o,h)=>{
 const turn=+o.r%180!==0,c=h.canvas(turn?im.height:im.width,turn?im.width:im.height),g=c.getContext('2d')
 check('filter' in g,'Canvas filters are unavailable in this browser.')
 g.filter='brightness('+o.b+'%) contrast('+o.c+'%) saturate('+o.s+'%) grayscale('+o.g+'%)'
 g.translate(c.width/2,c.height/2);g.rotate(+o.r*Math.PI/180);g.drawImage(im,-im.width/2,-im.height/2)
 return c
})
for(const [id,title] of [['browser-mockup','Browser mockup'],['macos-window-frame','macOS window frame'],['windows-window-frame','Windows frame'],['phone-mockup','Phone mockup'],['laptop-mockup','Laptop mockup']]){
 photo(id,title,'Wrap a screenshot in a '+title.toLowerCase()+' and choose the backdrop color.',[tint('Backdrop','#e9e6ff'),field('label','Caption','Project preview')],(im,o,h)=>{
  const device=id==='phone-mockup'||id==='laptop-mockup',scale=Math.min(1,1600/im.width,1900/im.height),w=Math.max(160,Math.round(im.width*scale)),b=Math.round(im.height*w/im.width),pad=60,bar=device?20:44
  const c=h.canvas(w+pad*2,b+bar+pad*2+24,o.color),g=c.getContext('2d')
  g.fillStyle=device?'#191928':'#f8fafc';g.beginPath();g.roundRect(pad-10,pad-6,w+20,b+bar+16,device?24:10);g.fill()
  g.drawImage(im,pad,pad+bar,w,b)
  g.textAlign='center';g.fillStyle='#30344b';g.font='14px sans-serif'
  if(id==='browser-mockup'||id==='macos-window-frame'){
   ;['#fa6656','#f6be40','#57bc69'].forEach((v,i)=>{g.fillStyle=v;g.beginPath();g.arc(pad+12+i*18,pad+18,6,0,2*Math.PI);g.fill()})
   g.fillStyle='#30344b';g.fillText(o.label,c.width/2+24,pad+23,w-76)
  }else if(!device){g.fillText('—    □    ×',pad+w-40,pad+22);g.fillText(o.label,pad+(w-80)/2,pad+22,w-90)}
  else{
   g.fillStyle='#8a8ca4';g.fillRect(c.width/2-15,pad+6,30,4)
   if(id==='laptop-mockup')g.fillRect(20,pad+bar+b+9,w+80,12)
   g.fillStyle='#202438';g.fillText(o.label,c.width/2,c.height-20,w)
  }
  return c
 })
}
group='Design'
for(const [id,sym,sample] of [['barcode-generator','CODE128','PDF-2026'],['ean-barcode','EAN13','590123412345'],['upc-barcode','UPC','03600029145']]){
 add(id,sym+' barcode','Create a printable '+sym+' barcode from '+(sym==='CODE128'?'letters and numbers.':sym==='EAN13'?'12 or 13 digits.':'11 or 12 digits.'),[field('data','Value',sample),number('height','Bar height',96,20,400),number('width','Bar width',3,1,5)],async(o,f,h)=>{
  const c=h.canvas(1,1)
  check(o.data.length>0&&o.data.length<=100,'Enter up to 100 characters.')
  const {barcode}=await formats()
  try{barcode(c,o.data,{format:sym,width:o.width,height:o.height,margin:40})}catch{fail('Check your barcode value and check digit.')}
  return h.encode(c)
 },'png',{action:'Create barcode'})
}
draw('code-to-image','Code to image','Render a short code sample on a dark canvas. The code is displayed as text.',[input('const message = "Hello!"\nconsole.log(message)','Code'),tint('Background','#141627'),tint('Text','#8cf1e5','fg')],(g,w,h,o)=>{
 const rows=lines(o.source)
 check(rows.length<=80&&rows.every(x=>x.length<=180),'Use up to 80 lines with 180 characters each.')
 w=g.canvas.width=88+Math.max(...rows.map(s=>s.length))*13
 h=g.canvas.height=80+rows.length*30;g.fillStyle=o.color;g.fillRect(0,0,w,h);g.fillStyle=o.fg;g.font='20px monospace'
 rows.forEach((row,i)=>g.fillText(row,44,52+i*30,w-60))
})
group='Text'
textTool('title-case','Title case','Capitalize the first letter of each word.',s=>s.toLowerCase().replace(/(^|[^\p{L}\p{N}’'])(\p{L})/gu,(m,p,c)=>p+c.toUpperCase()))
textTool('sentence-case','Sentence case','Capitalize the start of sentences and lowercase the remaining letters.',s=>s.toLowerCase().replace(/(^|[.!?।]\s+)(\p{L})/gu,(m,p,c)=>p+c.toUpperCase()))
textTool('markdown-link-extractor','Markdown link extractor','List inline Markdown links and their labels.',s=>list([...s.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map(m=>m[1]+'   '+m[2])),markdown)
textTool('markdown-toc','Markdown table of contents','Turn hash headings into a linked outline with indented levels.',async s=>{
 const {marked}=await formats(),seen=new Map()
 return list(marked.lexer(s).filter(x=>x.type==='heading').map(x=>{
  const slug=x.text.toLowerCase().replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').replace(/ /g,'-'),count=seen.get(slug)||0
  seen.set(slug,count+1)
  return '  '.repeat(x.depth-1)+'- ['+x.text+'](#'+slug+(count?'-'+count:'')+')'
 }))
},markdown,[],'md')
const cleanHtml=(clean,s)=>clean.sanitize(s,{ALLOWED_TAGS:'h1 h2 h3 h4 h5 h6 p div span strong em b i pre code ul ol li hr br blockquote table thead tbody tr td th del s a'.split(' '),ALLOWED_ATTR:['href','title'],ALLOW_DATA_ATTR:false,ALLOWED_URI_REGEXP:/^(?:https?:\/\/|#|mailto:)/i})
textTool('markdown-to-html','Markdown to HTML','Preview headings, code blocks, links and tables as a standalone HTML page.',async s=>{
 const {marked,clean}=await formats()
 return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>body{max-width:760px;margin:36px auto;padding:0 20px;font:17px/1.6 system-ui;overflow-wrap:anywhere}pre{white-space:pre-wrap;background:#f3f4fa;padding:1em}td,th{padding:.4em;border:1px solid #ccd}table{border-collapse:collapse}</style>'+cleanHtml(clean,marked.parse(s))
},markdown,[],'html')
for(const format of [true,false])textTool(format?'markdown-formatter':'html-to-markdown',format?'Markdown formatter':'HTML to Markdown',format?'Normalize basic Markdown headings, lists and fenced code blocks.':'Extract Markdown text, headings and links from HTML without scripts or images.',async s=>{
 const {clean,marked,Turndown}=await formats()
 return new Turndown({headingStyle:'atx',bulletListMarker:'-',codeBlockStyle:'fenced'}).turndown(cleanHtml(clean,format?marked.parse(s):s))
},format?markdown:'<h1>Notes</h1><p>A <strong>short</strong> draft.</p>',[],'md')
group='Developer'
for(const [id,name] of [['yaml-formatter','YAML formatter'],['yaml-json','YAML to JSON'],['json-yaml','JSON to YAML']])textTool(id,name,({'yaml-formatter':'Format YAML with consistent indentation and line breaks.','yaml-json':'Read YAML data and export it as an indented JSON document.','json-yaml':'Turn JSON objects and lists into a readable YAML file.'})[id],async s=>{
 const {load,dump,JSON_SCHEMA}=await formats()
 const data=id==='json-yaml'?JSON.parse(s):load(s,{schema:JSON_SCHEMA,maxAliases:30})
 check(data!==undefined,'No input found.')
 return id==='yaml-json'?json(data):dump(data,{schema:JSON_SCHEMA})
},id==='json-yaml'?sampleJSON:'project: Demo\nsteps: [one, two]',[],id==='yaml-json'?'json':'yml')

group='Business'
// Estimates use only the supplied inputs. No live tax, rate or fee data.
calc('simple-interest','Simple interest','Calculate interest at a fixed annual rate with no compounding.','Principal|Annual rate (%)|Years',[1000,5,3],(p,r,n)=>{check(p>=0&&n>=0);const v=p*r*n/100;return {Interest:v,Total:p+v}})
calc('compound-interest','Compound interest','Estimate a fixed-rate balance with periodic compounding and no fees.','Principal|Annual rate (%)|Years|Periods per year',[1000,5,3,12],(p,r,n,m)=>{ints(m);pos(m);check(n>=0&&p>=0&&r> -100);const v=p*(1+r/100/m)**(m*n);return {Interest:v-p,Total:v}})
calc('cagr-calculator','Annual growth rate','Measure the compound annual growth rate between two positive amounts.','Start value|End value|Years',[1000,1250,3],(p,v,n)=>{pos(p,v,n);return {'CAGR (%)':((v/p)**(1/n)-1)*100}})
calc('roi-calculator','Return on investment','Calculate net change and percentage return from two amounts.','Initial amount|Final amount',[100,120],(p,v)=>{pos(p);return {'Net change':v-p,'Return (%)':100*(v-p)/p}})
calc('emi-calculator','Loan EMI calculator','Estimate monthly payments at a fixed rate, excluding fees and taxes.','Principal|Annual rate (%)|Months',[10000,8,12],(p,r,n)=>{
 ints(n);pos(n,p);check(r>=0)
 const m=r/1200,payment=m?p*m/(-Math.expm1(-n*Math.log1p(m))):p/n
 return {'Monthly payment':payment,'Total interest':payment*n-p,Total:payment*n}
})
calc('sip-calculator','Monthly savings calculator','Model recurring end-of-month deposits at a constant annual rate. Fees and taxes are excluded.','Monthly amount|Annual rate (%)|Months',[100,4,60],(p,r,n)=>{
 ints(n);pos(n);check(p>=0&&r> -100);const m=r/1200
 return {Contributions:p*n,'Estimated balance':m?p*Math.expm1(n*Math.log1p(m))/m:p*n}
})
calc('inflation-calculator','Inflation calculator','Compare future cost and purchasing power using a constant rate you provide.','Amount|Annual rate (%)|Years',[1000,4,5],(a,p,n)=>{check(p> -100&&n>=0);const k=(1+p/100)**n;return {'Future cost':a*k,'Purchasing power':a/k}})
calc('savings-goal','Savings goal','Calculate equal monthly amounts needed for a goal, excluding interest.','Target|Already saved|Months',[5000,1200,10],(v,p,n)=>{ints(n);pos(n);return {Remaining:Math.max(0,v-p),Monthly:Math.max(0,v-p)/n}})
calc('rule-of-72','Rule of 72','Compare the rule of 72 doubling estimate with a yearly compound calculation.','Annual growth rate (%)',[6],p=>{pos(p);return {'Approximate years':72/p,'Compound years':Math.LN2/Math.log1p(p/100)}})
for(const [id,title,ref] of [
 ['invoice-generator','Invoice','Due date'],['proforma-invoice','Proforma invoice','Offer valid until'],['receipt-generator','Receipt','Payment method'],['credit-note','Credit note','Original invoice number'],['quote-generator','Quotation','Valid until'],['purchase-order','Purchase order','Delivery instructions'],['packing-slip','Packing slip','Shipping address'],['expense-report','Expense report','Project or department']
]){
 const packing=id==='packing-slip',expense=id==='expense-report'
 add(id,title+' maker','Build a printable '+title.toLowerCase()+' with '+ref.toLowerCase()+' and an itemized table.',[
  field('from',expense?'Employee':'From','Example Studio'),field('to',expense?'Approver':'To','Example Office'),
  field('reference','Document reference','001'),field('date','Issue date','2026-01-01','date'),
  field('note',ref,ref.includes('until')||ref==='Due date'?'2026-01-31':''),
  input(packing?'Notebook,2\nPencil,3':'Notebook,2,75\nPencil,3,10','Items, one per line · description, quantity'+(packing?'':', unit price')),
  ...packing?[]:[field('currency','Currency code','INR'),field('tax','Tax (%)',0)],field('footer','Additional notes','','area')
 ],(o,files,h)=>{
  check(o.date&&o.from.trim()&&o.to.trim()&&o.reference.trim(),'Complete the document details.')
  const rows=h.readCSV(o.source);check(rows.length,'Enter at least one item.')
  let total=0
  const cells=rows.map(row=>{
   check(row.length===(packing?2:3)&&row[0].trim(),'Use a separate row for each item. Check commas.')
   const q=numeric(row[1]);pos(q)
   if(packing)return {cells:[row[0],String(q)]}
   const price=numeric(row[2]),value=Math.round(q*price*100);check(Number.isSafeInteger(value)&&price>=0,'Check item price.')
   total+=value
   return {cells:[row[0],String(q),price.toFixed(2),(value/100).toFixed(2)]}
  })
  const blocks=[{heading:true,text:title+'   #'+o.reference},{text:'Issued   '+o.date},{text:'From   '+o.from},{text:'To   '+o.to},...(o.note?[{text:ref+'   '+o.note}]:[]),{heading:true,cells:packing?['Item','Quantity']:['Item','Quantity','Unit price','Amount']},...cells]
  if(!packing){
   const tax=numeric(o.tax);check(tax>=0&&Number.isSafeInteger(total)&&/^[a-z]{3}$/i.test(o.currency),'Use a three-letter currency and a nonnegative tax rate.')
   const extra=Math.round(total*tax/100);check(Number.isSafeInteger(total+extra))
   for(const [name,n] of [['Subtotal',total],['Tax',extra],[id==='receipt-generator'?'Paid':id==='credit-note'?'Credit':'Total',total+extra]])blocks.push({text:name+'   '+o.currency.toUpperCase()+' '+(n/100).toFixed(2),align:'right',bold:true})
  }
  if(o.footer)blocks.push({text:o.footer})
  return h.print(blocks)
 },'pdf',{action:'Generate PDF'})
}
group='Study & office'
const resume='Created a reporting dashboard that reduced weekly review time by 30%\nWorked with a team\nManaged 12 client projects'
textTool('resume-bullet-scorer','Resume bullet review','Check each bullet for an opening action verb, a measurable result and length.',s=>lines(s).filter(x=>x.trim()).map((v,i)=>{
 const words=tokens(v),tips=[]
 if(!/^(built|led|grew|cut|wrote|created|designed|managed|delivered|launched|improved|developed|reduced|saved|organized|increased|implemented|analyzed|produced|planned)$/i.test(words[0]))tips.push('Check the opening verb')
 if(!/\d/.test(v))tips.push('Consider a measurable outcome')
 if(words.length>30||words.length<5)tips.push('Review the length')
 return (i+1)+'.   '+(3-tips.length)+'/3 checks   '+tips.join(' · ')
}).join('\n'),resume)
textTool('ats-resume-checker','Resume keyword checker','Compare resume text with job keywords. The result shows term matches only.',(s,o)=>{
 const keys=[...new Set(o.keywords.split(/[,\n]+/).map(k=>k.toLowerCase().trim()).filter(Boolean))]
 check(keys.length,'Enter the keywords you want to check.')
 const found=keys.filter(k=>s.toLowerCase().includes(k))
 return found.length+' of '+keys.length+' terms found\n\nFound\n'+list(found,'None')+'\n\nMissing\n'+list(keys.filter(k=>!found.includes(k)),'None')
},resume,[field('keywords','Keywords separated by commas','reporting, dashboard, SQL, projects','area')])
textTool('cover-letter-word-audit','Cover letter word audit','Check word count, paragraph lengths and repeated terms in a cover letter.',(s,o)=>{
 const words=tokens(s),m=new Map()
 for(const w of words.map(x=>x.toLowerCase()))if(w.length>=4)m.set(w,(m.get(w)||0)+1)
 return words.length+' words · '+Math.abs(o.limit-words.length)+(words.length>o.limit?' over limit':' remaining')+'\nParagraph word counts   '+s.split(/\n\s*\n/).map(x=>tokens(x).length).join(', ')+'\nRepeated terms\n'+list([...m].filter(x=>x[1]>1).map(x=>x.join(' × ')),'None')
},'Dear hiring team,\n\nI am applying for the research position. My recent research focused on transport.',[number('limit','Word limit',350,1)])
group='Security'
for(const [id,title,alphabet,size] of [
 ['password-generator','Password generator','abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*-_+=?',24],
 ['pin-generator','Random PIN','0123456789',6],
 ['random-hex','Random hexadecimal','0123456789abcdef',32],
 ['nanoid-generator','Nano ID generator','_-abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',21],
 ['random-string','Random string','ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',16]
]){
 add(id,title,'Generate a '+title.toLowerCase()+' on this device with the browser random number generator.',[number('size','Length',size,id==='pin-generator'?4:1,1024),number('n','Count',1,1,100)],o=>Array.from({length:o.n},()=>Array.from({length:o.size},()=>alphabet[random(alphabet.length)]).join('')).join('\n'),'txt',{action:'Generate'})
}
add('random-base64','Random Base64','Generate a chosen number of random bytes and encode them as Base64.',[number('size','Byte count',32,1,4096)],o=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(o.size)))),'txt',{action:'Generate'})
group='Developer'
textTool('base32-encoder','Base32 converter','Encode and decode UTF-8 text with the standard Base32 alphabet.',(s,o)=>{
 const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',encode=o.mode==='Encode'
 const values=encode?new TextEncoder().encode(s):Array.from(s.toUpperCase().trim().replace(/=+$/,''),x=>alpha.indexOf(x))
 let bits=0,acc=0,str='';const arr=[],n=encode?5:8
 for(const v of values){
  check(v>=0,'Unknown Base32 character.')
  acc=acc<<(encode?8:5)|v;bits+=encode?8:5
  while(bits>=n){bits-=n;const x=(acc>>bits)&((1<<n)-1);if(encode)str+=alpha[x];else arr.push(x)}
 }
 if(!encode){check(bits<5&&(acc&((1<<bits)-1))===0,'Invalid Base32 ending.');return new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(arr))}
 if(bits)str+=alpha[acc<<(5-bits)&31]
 return str.padEnd(Math.ceil(str.length/8)*8,'=')
},'Hello world',[direction])
add('ascii-table','ASCII table','Read ASCII decimal, hex, binary and character values for codes 0 to 127.',[field('range','Range',['All','Printable','Controls'])],o=>{
 const labels='NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US SPACE'.split(' ')
 return 'DEC  HEX  BINARY    CHARACTER\n'+Array.from({length:128},(_,i)=>i).filter(i=>o.range==='All'||(o.range==='Printable')===(i>=32&&i<127)).map(i=>String(i).padStart(3)+'  '+i.toString(16).padStart(2,'0')+'   '+i.toString(2).padStart(8,'0')+'  '+(labels[i]||(i===127?'DEL':String.fromCharCode(i)))).join('\n')
})
add('browser-info','Browser information','View this browser’s language, screen size and supported local features.',[],()=>json({userAgent:navigator.userAgent,language:navigator.language,screen:[screen.width,screen.height],viewport:[innerWidth,innerHeight],online:navigator.onLine,mediaRecorder:typeof MediaRecorder!=='undefined',webAssembly:typeof WebAssembly!=='undefined'}),'json',{action:'Read browser'})
textTool('user-agent','User agent reader','Look for browser and platform markers in a pasted user agent string.',s=>{
 const [name,version]=[/Edg\/([\d.]+)/,/Firefox\/([\d.]+)/,/Chrome\/([\d.]+)/,/Version\/([\d.]+).*Safari/].map((r,i)=>[['Edge','Firefox','Chrome','Safari'][i],s.match(r)?.[1]]).find(x=>x[1])||['Unknown','']
 return name+' '+version+'\n'+(s.match(/\(([^)]*)\)/)?.[1]||'Unknown platform')
},'Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0 Safari/537.36')
textTool('chmod-calculator','Unix permission calculator','Translate three octal digits into owner, group and other read, write and execute flags.',s=>{
 check(/^[0-7]{3}$/.test(s),'Enter three octal digits.')
 return Array.from(s,n=>(n&4?'r':'-')+(n&2?'w':'-')+(n&1?'x':'-')).join('')
},'644')
textTool('gitignore-generator','Gitignore generator','Combine ignore rules for selected development environments with your own patterns.',(s,o)=>{
 const rules={Node:'node_modules/\ndist/\n.npm/',Python:'__pycache__/\n*.pyc\n.venv/',Flutter:'.dart_tool/\nbuild/\n.flutter-plugins',Java:'target/\n*.class\n.gradle/'}
 return rules[o.env]+'\n.env\n.DS_Store\n'+s
},'*.log\n.tmp/',[field('env','Project',['Node','Python','Flutter','Java'])])
textTool('robots-txt-generator','Robots.txt generator','List crawler exclusions and a sitemap for a public site. These rules cannot protect private files.',(s,o)=>{
 const url=new URL(o.sitemap);check(/^https?:$/.test(url.protocol))
 return 'User-agent: *\n'+lines(s).filter(Boolean).map(v=>'Disallow: /'+v.trim().replace(/^\/+/, '')).join('\n')+'\nSitemap: '+url.href
},'/drafts/\n/search/',[field('sitemap','Sitemap URL','https://example.org/sitemap.xml')])
textTool('schema-jsonld-generator','Schema.org JSON-LD','Generate WebSite, Organization or Article data for a public page.',(s,o)=>{
 const u=new URL(o.url);check(['https:','http:'].includes(u.protocol))
 return json({'@context':'https://schema.org','@type':o.kind,[o.kind==='Article'?'headline':'name']:s,url:u.href,description:o.desc}).replaceAll('<','\\u003c')
},'Example library',[field('kind','Type',['WebSite','Organization','Article']),field('url','Page URL','https://example.org'),field('desc','Description','Public reading resources')],'json')
textTool('meta-tag-previewer','Meta tag preview','Read title, description and social metadata from pasted HTML in an inert template.',s=>{
 const t=document.createElement('template');t.innerHTML=s
 return ['Title   '+(t.content.querySelector('title')?.textContent||'Missing'),...[...t.content.querySelectorAll('meta[name],meta[property]')].map(x=>(x.name||x.getAttribute('property'))+'   '+x.content)].join('\n')
},'<title>My website</title>\n<meta name="description" content="A short summary">')
textTool('har-analyzer','HAR summary','Summarize requests, durations, sizes and status codes without displaying cookies or query strings.',s=>{
 const a=JSON.parse(s).log?.entries
 check(Array.isArray(a),'Choose a valid HAR log.')
 return json({count:a.length,entries:a.map(e=>({host:new URL(e.request.url).hostname,status:e.response.status,durationMs:e.time,bytes:e.response.bodySize}))})
},'{"log":{"entries":[{"request":{"url":"https://example.org/"},"response":{"status":200,"bodySize":1024},"time":125}]}}',[],'json')
textTool('agents-md-generator','AGENTS.md generator','Make a repository guide with project context, test commands and coding guidance.',(s,o)=>'# Project\n\n'+s+'\n\n## Testing\n\n'+o.test+'\n\n## Conventions\n\n'+o.rules,'A browser-based document editor.',[field('test','How to run tests','npm test'),field('rules','Conventions','Use existing components and add regression tests.','area')],'md')
textTool('llms-txt-validator','llms.txt outline check','Check for a main heading, overview, sections and Markdown links in an llms.txt file.',s=>[['Main title',/^# .+/],['Overview',/^> .+/m],['Sections',/^## .+/m],['Links',/^[-*] \[.+\]\(https?:\/\/.+\)/m]].map(([k,r])=>k+'   '+(r.test(s)?'Found':'Missing')).join('\n'), '# Demo\n\n> Overview\n\n## Pages\n- [Home](https://example.org/)')
textTool('ai-token-counter','Token estimate','Estimate tokens using a character ratio you choose. Actual tokenizer counts vary by model and language.',(s,o)=>Math.ceil(points(s).length/o.ratio)+' estimated tokens',example,[number('ratio','Approximate characters per token',4,1,20)])
calc('llm-context-budget','Context budget','Calculate space left for input after reserving output and system tokens.','Context size|Reserved output|System tokens|Input tokens',[8192,1024,512,3000],(n,r,s,i)=>{ints(n,r,s,i);check(Math.min(n,r,s,i)>=0);return {'Available input':n-r-s,'Tokens left':n-r-s-i}})
const syntax=()=>import('./assets/syntax.js?v=4121eedc8f7f')
textTool('toml-to-json','TOML to JSON','Convert TOML settings and nested tables to indented JSON.',async s=>json((await syntax()).toml(s)),'[project]\nname = "Demo"\nversion = 3',[],'json')
textTool('graphql-formatter','GraphQL formatter','Parse and format GraphQL operations and fragments without sending a query.',async s=>{const {parse,print}=await syntax();return print(parse(s))},'query Catalog { books { title author } }')
textTool('sql-formatter','SQL formatter','Indent standard SQL and capitalize keywords without running any queries.',async s=>{const {sql,formatDialect}=await syntax();return formatDialect(s,{dialect:sql,keywordCase:'upper'})},'select id, name from books where published = 1 order by name;',[],'sql')
function xmlDoc(text,svg=false){
 check(!/<!DOCTYPE|<!ENTITY/i.test(text),'Remove declarations for external resources.')
 const doc=new DOMParser().parseFromString(text,svg?'image/svg+xml':'application/xml')
 check(!doc.querySelector('parsererror')&&(!svg||doc.documentElement.localName==='svg'),'Check the markup syntax.')
 return doc
}
textTool('xml-formatter','XML formatter','Indent nested XML elements while preserving mixed text and whitespace-sensitive nodes.',s=>{
 const doc=xmlDoc(s)
 function pretty(x,depth){
  check(depth<150,'Markup nesting is too deep.')
  if(!x.children.length||x.getAttribute('xml:space')==='preserve'||[...x.childNodes].some(n=>n.nodeType===4||n.nodeType===3&&n.textContent.trim()))return
  for(const child of [...x.childNodes]){
   if(child.nodeType===3){child.remove();continue}
   if(child.nodeType===1)pretty(child,depth+1)
   x.insertBefore(doc.createTextNode('\n'+'  '.repeat(depth+1)),child)
  }
  x.append(doc.createTextNode('\n'+'  '.repeat(depth)))
 }
 pretty(doc.documentElement,0);return new XMLSerializer().serializeToString(doc)
},'<catalog><book><title>New ideas</title></book></catalog>',[],'xml')
const svgSample='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><circle cx="50" cy="50" r="48" fill="#6453db"/></svg>'
textTool('svg-inspector','SVG inspector','List the SVG view box, dimensions and element counts from source markup.',s=>{
 const x=xmlDoc(s,true).documentElement,m=new Map()
 for(const el of x.querySelectorAll('*'))m.set(el.localName,(m.get(el.localName)||0)+1)
 return json({width:x.getAttribute('width'),height:x.getAttribute('height'),viewBox:x.getAttribute('viewBox'),elements:Object.fromEntries(m)})
},svgSample,[],'json')
textTool('svg-optimizer','SVG cleanup','Remove SVG comments, metadata and formatting spaces. Output is source code for review.',s=>{
 const doc=xmlDoc(s,true),walk=doc.createTreeWalker(doc,NodeFilter.SHOW_COMMENT|NodeFilter.SHOW_TEXT),drop=[]
 while(walk.nextNode()){
  const n=walk.currentNode
  if(n.nodeType===8||!n.textContent.trim()&&!n.parentElement?.closest('text,tspan,style,script,foreignObject'))drop.push(n)
 }
 for(const n of [...drop,...doc.querySelectorAll('metadata')])n.remove()
 return new XMLSerializer().serializeToString(doc)
},svgSample,[],'xml')
add('svg-to-png','SVG to PNG','Rasterize pasted SVG markup in an isolated image at your chosen width.',[input(svgSample,'SVG source'),number('width','Width (px)',512,1,4000)],async(o,files,h)=>{
 const root=xmlDoc(o.source,true).documentElement
 check(!root.querySelector('script,foreignObject,iframe'),'Use a standalone SVG without scripts or embedded pages.')
 const url=URL.createObjectURL(new Blob([o.source],{type:'image/svg+xml'}))
 try{
  const im=new Image();im.src=url;await im.decode()
  const c=h.canvas(o.width,o.width*im.naturalHeight/im.naturalWidth)
  c.getContext('2d').drawImage(im,0,0,c.width,c.height)
  return h.encode(c)
 }finally{URL.revokeObjectURL(url)}
},'png',{action:'Create PNG'})
add('exif-viewer','EXIF viewer','Read available camera details and GPS tags from a local JPEG or HEIC photo.',[],async(o,[f])=>{
 const {exifr}=await syntax()
 const result=await exifr.parse(await f.arrayBuffer())
 return json(result||{message:'No EXIF tags found.'})
},'json',{accept:['jpg','jpeg','heic','png'],samples:['sample.png'],action:'Read metadata'})
for(const csv of [true,false])add(csv?'mock-csv':'mock-json',csv?'Sample CSV generator':'Sample JSON generator','Create numbered example records with fictional names and email addresses in '+(csv?'CSV.':'JSON.'),[number('n','Rows',10,1,5000)],o=>{
 const records=Array.from({length:o.n},(_,i)=>({id:i+1,name:'Example '+(i+1),email:'person'+(i+1)+'@example.invalid'}))
 return csv?'id,name,email\n'+records.map(r=>Object.values(r).join(',')).join('\n'):json(records)
},csv?'csv':'json')
const requests=[['fetch-generator','Fetch'],['axios-generator','Axios'],['curl-generator','cURL'],['httpie-generator','HTTPie']]
for(const [id,kind] of requests)add(id,kind+' request builder','Generate a '+kind+' example for an HTTPS URL without sending a request.',[field('url','HTTPS URL','https://example.org/data'),field('method','Method',['GET','HEAD'])],o=>{
 const u=new URL(o.url)
 check(u.protocol==='https:'&&!u.username&&!u.password,'Use HTTPS without credentials.')
 const quoted=JSON.stringify(u.href),shell="'"+u.href.replaceAll("'","'\\''")+"'"
 if(kind==='Fetch')return 'const result = await fetch('+quoted+', { method: "'+o.method+'" })'
 if(kind==='Axios')return 'const result = await axios.'+o.method.toLowerCase()+'('+quoted+')'
 return kind==='cURL'?'curl '+(o.method==='HEAD'?'--head ':'')+'--url '+shell:'http '+o.method+' '+shell
},'txt',{action:'Build example'})
add('cron-builder','Cron builder','Build a five-field cron schedule for recurring tasks.',[field('mode','Repeat',['Every hour','Every day','Weekdays','Weekly','Monthly']),number('minute','Minute',15,0,59),number('hour','Hour (24-hour)',9,0,23),number('day','Monthly day',1,1,31),field('weekday','Weekday',['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'])],o=>{
 const day=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].indexOf(o.weekday)
 return [o.minute,o.mode==='Every hour'?'*':o.hour,o.mode==='Monthly'?o.day:'*','*',o.mode==='Weekdays'?'1-5':o.mode==='Weekly'?day:'*'].join(' ')
})
const ipSample='192.0.2.15'
function ip(s){const a=s.split('.');check(a.length===4&&a.every(v=>/^\d{1,3}$/.test(v)&&+v<=255),'Enter a valid dotted IPv4 address.');return a.reduce((v,x)=>v*256+Number(x),0)}
const dotted=n=>[24,16,8,0].map(i=>(n>>>i)&255).join('.')
textTool('ip-converter','IPv4 number converter','Convert one IPv4 address to decimal, binary and hexadecimal representations.',s=>{
 const v=ip(s.trim())
 return 'Decimal   '+v+'\nBinary   '+v.toString(2).padStart(32,'0')+'\nHexadecimal   '+v.toString(16).padStart(8,'0')
},ipSample)
textTool('subnet-calculator','IPv4 subnet calculator','Calculate network arithmetic from an IPv4 address and prefix. No network requests are made.',(s,o)=>{
 const size=2**(32-o.prefix),start=Math.floor(ip(s.trim())/size)*size
 return 'Network   '+dotted(start)+'/'+o.prefix+'\nMask   '+dotted(2**32-size)+'\nLast address   '+dotted(start+size-1)+'\nAddresses   '+size
},ipSample,[number('prefix','Prefix length',24,0,32)])
textTool('ip-range-to-cidr','IPv4 range to CIDR','Represent an inclusive numeric IPv4 interval as prefix blocks.',(s,o)=>{
 let first=ip(s.trim());const last=ip(o.last),out=[];check(first<=last)
 while(first<=last){
  let n=1
  while(first%(2*n)===0&&first+2*n-1<=last)n*=2
  out.push(dotted(first)+'/'+(32-Math.log2(n)));first+=n
 }
 return out.join('\n')
},'192.0.2.0',[field('last','Last address','192.0.2.127')])
textTool('cidr-splitter','Split a CIDR range','Divide one IPv4 prefix into equal smaller subnets, up to 4096 entries.',(s,o)=>{
 const [address,prefix]=s.trim().split('/'),p=Number(prefix)
 check(Number.isInteger(p)&&p>=0&&p<o.prefix&&o.prefix-p<=12,'Check the two prefix lengths.')
 const size=2**(32-p),start=Math.floor(ip(address)/size)*size
 return Array.from({length:2**(o.prefix-p)},(_,i)=>dotted(start+2**(32-o.prefix)*i)+'/'+o.prefix).join('\n')
},'192.0.2.0/24',[number('prefix','New prefix length',26,1,32)])
group='Text'
textTool('text-analyzer','Text analyzer','Measure words, unique vocabulary, sentence length and frequent terms.',s=>{
 const words=tokens(s.toLowerCase()),m=new Map()
 words.forEach(x=>m.set(x,(m.get(x)||0)+1))
 return words.length+' words\n'+m.size+' unique words\n'+fmt(words.length/Math.max(1,s.split(/[.!?।]+/u).filter(x=>x.trim()).length))+' words per sentence\n\n'+[...m].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([x,n])=>x+'   '+n).join('\n')
})
add('lorem-ipsum','Lorem ipsum generator','Create placeholder paragraphs for design mockups.',[number('n','Paragraphs',3,1,100)],o=>{
 const pool='Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat'.toLowerCase().split(' ')
 return Array.from({length:o.n},(_,i)=>Array.from({length:4},(_,j)=>cap((i+j?shuffle([...pool]):pool).slice(0,10+random(10)).join(' '))+'.').join(' ')).join('\n\n')
})
group='Data'
add('csv-chart','CSV bar chart','Draw a bar chart from category labels and nonnegative values. Include a header row.',[input('Month,Sales\nMay,80\nJune,120\nJuly,95','CSV'),color,number('col','Value column',2,1,100)],(o,f,h)=>{
 const [heading,...a]=h.readCSV(o.source)
 check(a.length>=1&&a.length<=100&&o.col<=heading.length,'Use up to 100 rows and an available column.')
 const values=a.map(x=>numeric(x[o.col-1]??'')),max=Math.max(...values)
 check(max>0&&Math.min(...values)>=0,'Choose nonnegative values and at least one above zero.')
 const c=h.canvas(1200,100+a.length*56,'white'),g=c.getContext('2d')
 g.font='bold 28px sans-serif';g.fillText(heading[o.col-1],28,45,1150)
 g.font='22px sans-serif'
 values.forEach((v,i)=>{const y=i*56+78;g.fillStyle='#121625';g.fillText(a[i][0],28,y+20,230);g.fillText(String(v),1040,y+20,138);g.fillStyle=o.color;g.fillRect(272,y,740*v/max,28)})
 return h.encode(c)
},'png',{action:'Create chart'})

group='Developer'
for(const [id,name] of [['regex-tester','Regex tester'],['regex-splitter','Regex splitter'],['regex-match-extractor','Regex match extractor']]){
 const split=id==='regex-splitter'
 textTool(id,name,'Use the '+name.toLowerCase()+' on pasted text. Enter a JavaScript pattern without slash delimiters.',(source,o)=>new Promise((resolve,reject)=>{
  check(o.pattern.trim()&&source.length<=250000,'Use a pattern and up to 250000 characters.')
  const worker=new Worker(new URL('./expression-worker.js?v=bd5d15c37327',import.meta.url))
  function done(error,value){clearTimeout(timeout);worker.terminate();if(error)reject(Error(error));else resolve(id==='regex-tester'?json(value):list(value))}
  const timeout=setTimeout(()=>done('This pattern took too long. Try a simpler expression.'),2000)
  worker.onmessage=e=>done(e.data.error,e.data.value)
  worker.onerror=()=>done('Could not load the expression worker.')
  worker.postMessage({id,source,pattern:o.pattern,flags:o.flags})
 }),'Order 123, Order 456',[field('pattern','Pattern',split?',\\s*':'\\d+'),field('flags','Flags',['g','gi','gm','gim','gu','giu','gs'])],id==='regex-tester'?'json':'txt')
}
textTool('sql-minifier','SQL whitespace reducer','Compact spaces outside quoted values and comments in basic SQL statements.',s=>{
 const parts=s.match(/'(?:''|[^'])*'|"(?:""|[^"])*"|`[^`]*`|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/|\s+|./g)||[]
 check(!parts.includes("'")&&!parts.includes('"')&&!s.includes('$$'),'Use complete ANSI SQL quotes.')
 return parts.map(p=>/^\s+$/.test(p)?' ':p).join('').trim()
},"SELECT   id,   'a  b'   AS label\nFROM   notes;",[],'sql')
textTool('css-minifier','CSS whitespace reducer','Reduce whitespace in CSS while keeping quoted strings and comments intact.',s=>(s.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\s+|./g)||[]).map(p=>/^\s+$/.test(p)?' ':p).join('').trim(),'.card {\n   padding: 20px;\n   color: black;\n}',[],'css')
textTool('html-minifier','HTML whitespace reducer','Collapse spaces in HTML text outside preformatted blocks, scripts and styles.',s=>{
 const t=document.createElement('template');t.innerHTML=s
 const w=document.createTreeWalker(t.content,NodeFilter.SHOW_TEXT)
 while(w.nextNode())if(!w.currentNode.parentElement?.closest('pre,code,textarea,script,style'))w.currentNode.nodeValue=w.currentNode.nodeValue.replace(/[ \t\n\r]+/g,' ')
 return t.innerHTML.trim()
},'<p> A   short   paragraph. </p>\n   <div> Welcome </div>')
for(const cssMode of [true,false])add(cssMode?'css-playground':'html-playground',cssMode?'CSS playground':'HTML playground','Preview a '+(cssMode?'custom stylesheet':'basic HTML snippet')+' in an isolated document with scripts and external resources disabled.',[input('<h1>Welcome</h1><p>Try a new color.</p>','HTML'),field('styles','CSS','body { padding: 32px; font: 20px system-ui; } h1 { color: #6046be; }','area')],async o=>{
 const {clean}=await formats()
 const body=clean.sanitize(o.source,{ALLOWED_TAGS:'p h1 h2 h3 h4 article header main section footer div span b strong em i ul ol li hr br button pre code table td tr th blockquote'.split(' '),ALLOWED_ATTR:['class','id'],ALLOW_DATA_ATTR:false})
 check(!o.styles.includes('<'),'Use CSS without markup.')
 return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><style>'+o.styles+'</style>'+body
},'html',{action:'Preview'})
textTool('jwt-decoder','JWT payload viewer','Decode header and payload locally without verifying the signature. Use test values only.',s=>{
 const parts=s.trim().split('.');check(parts.length===3,'Enter three dot-separated parts.')
 const unpack=x=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))))
 return json({header:unpack(parts[0]),payload:unpack(parts[1]),verified:false})
},'eyJhbGciOiJub25lIn0.eyJuYW1lIjoiRGVtbyJ9.',[],'json')
textTool('ipv6-calculator','IPv6 calculator','Expand an IPv6 address and show its network prefix and number of addresses.',(s,o)=>{
 const sides=s.trim().toLowerCase().split('::').map(v=>v?v.split(':'):[]),a=sides.flat()
 check(sides.length<=2&&(sides.length===1?a.length===8:a.length<8)&&a.every(x=>/^[0-9a-f]{1,4}$/.test(x)),'Use hexadecimal IPv6 notation.')
 const words=[...sides[0],...Array(8-a.length).fill('0'),...sides[1]||[]].map(x=>x.padStart(4,'0'))
 const v=BigInt('0x'+words.join('')),n=BigInt(128-o.prefix),net=(v>>n<<n).toString(16).padStart(32,'0').match(/.{4}/g)
 return words.join(':')+'\nNetwork   '+net.join(':')+'/'+o.prefix+'\nAddresses   '+(1n<<n)
},'2001:db8::1',[number('prefix','Prefix length',64,0,128)])
const reference=(id,title,items)=>add(id,title,'Look up '+title.toLowerCase()+' examples by selecting an entry from the built-in reference.',[field('entry','Entry',Object.keys(items))],o=>o.entry+'\n\n'+items[o.entry],'txt',{action:'Show entry'})
reference('regex-library','Regex patterns',{'Unicode words':'[\\p{L}\\p{M}]+   (gu)','Whole numbers':'\\b[0-9]+\\b','Blank lines':'^[ \\t]*$   (gm)','Dates (shape only)':'\\d{4}-\\d{2}-\\d{2}','Hex colors':'#[a-fA-F0-9]{6}\\b','Repeated spaces':'[ \\t]{2,}','Hashtags':'#[\\p{L}\\p{M}\\p{N}_]+   (gu)'})
reference('http-status','HTTP status codes',{100:'Continue',101:'Switching Protocols',200:'OK',201:'Created',202:'Accepted',204:'No Content',206:'Partial Content',301:'Moved Permanently',302:'Found',303:'See Other',304:'Not Modified',307:'Temporary Redirect',308:'Permanent Redirect',400:'Bad Request',401:'Unauthorized',403:'Forbidden',404:'Not Found',405:'Method Not Allowed',408:'Request Timeout',409:'Conflict',410:'Gone',413:'Content Too Large',415:'Unsupported Media Type',422:'Unprocessable Content',429:'Too Many Requests',500:'Internal Server Error',501:'Not Implemented',502:'Bad Gateway',503:'Service Unavailable',504:'Gateway Timeout'})
reference('mime-lookup','Common MIME types',{pdf:'application/pdf',json:'application/json',png:'image/png',jpg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp',avif:'image/avif',bmp:'image/bmp',txt:'text/plain',md:'text/markdown',xml:'application/xml',csv:'text/csv',html:'text/html',css:'text/css',js:'text/javascript',wasm:'application/wasm',zip:'application/zip',epub:'application/epub+zip',mp4:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})
reference('git-commands','Git commands',{'Check working copy':'git status --short','List commits':'git log --oneline -n 10','Show changes':'git diff','Review staged changes':'git diff --cached','Create branch':'git switch -c feature/example','List branches':'git branch --list','Show tracked paths':'git ls-files','Find a commit':'git log --grep="example"','Review a file':'git log --follow -- path/to/file','Display most recent change':'git show HEAD'})
reference('http-headers-reference','HTTP headers',{'Content-Type':'Content-Type: application/json\nDescribes the format of the body.',Accept:'Accept: text/html\nLists expected response formats.','Cache-Control':'Cache-Control: max-age=3600\nSpecifies caching instructions.',ETag:'ETag: "revision-2"\nIdentifies a representation for conditional requests.',Location:'Location: /docs/\nIndicates the destination of a redirect.','Content-Encoding':'Content-Encoding: gzip\nDescribes compression applied to a resource.',Vary:'Vary: Accept-Encoding\nIdentifies request fields that affect a cached response.','Accept-Language':'Accept-Language: as, en;q=0.8\nLists preferred languages.'})
group='Calculators'
calc('duration-calculator','Duration calculator','Break a total number of seconds into days, hours, minutes and seconds.','Seconds',[90127],s=>{ints(s);check(s>=0);return {Days:Math.floor(s/86400),Hours:Math.floor(s/3600)%24,Minutes:Math.floor(s/60)%60,Seconds:s%60}})
add('time-calculator','Time calculator','Find elapsed time between two clock readings, including overnight spans.',[field('from','From','23:00','time'),field('to','To','06:30','time')],o=>{
 const minutes=v=>{const [a,b]=v.split(':').map(Number);ints(a,b);return a*60+b}
 const m=(minutes(o.to)-minutes(o.from)+1440)%1440
 return Math.floor(m/60)+' h '+m%60+' min\n'+m+' minutes'
})
add('scientific-calculator','Scientific calculator','Calculate roots, trigonometric functions, exponentials and logs for one real number.',[field('x','Number',30),field('op','Function',['sin','cos','tan','sqrt','cbrt','abs','exp','log','log10','log2','sinh','cosh','tanh']),field('mode','Angles',['Degrees','Radians'])],o=>{
 const x=numeric(o.x),a=o.mode==='Degrees'&&['sin','cos','tan'].includes(o.op)?x*Math.PI/180:x
 if(o.op==='tan')check(Math.abs(Math.cos(a))>1e-14,'Tangent is undefined here.')
 return fmt(Math[o.op](a))
})
add('random-name','Random name generator','Combine names from your own first and last name lists for mockups.',[input('Asha\nKiran\nMira\nDev','First names'),field('last','Last names','Roy\nPatel\nSen\nDas','area'),number('n','How many',5,1,200)],o=>{
 const a=lines(o.source).filter(Boolean),b=lines(o.last).filter(Boolean);pos(a.length,b.length)
 return Array.from({length:o.n},()=>a[random(a.length)]+' '+b[random(b.length)]).join('\n')
})
group='Design'
calc('responsive-font-calculator','Responsive font size','Calculate an interpolated font size at one screen width between minimum and maximum limits.','Minimum font (px)|Maximum font (px)|Small screen (px)|Large screen (px)|Actual screen (px)',[16,36,360,1440,768],(a,b,x,y,w)=>{check(b>=a&&y>x);return fmt(a+(b-a)*Math.max(0,Math.min(1,(w-x)/(y-x))))+'px'})
const vision=field('vision','Approximate simulation',['Protanopia','Deuteranopia','Tritanopia','Grayscale'])
function simulate([r,g,b],mode){
 const matrix={Protanopia:[[.567,.433,0],[.558,.442,0],[0,.242,.758]],Deuteranopia:[[.625,.375,0],[.7,.3,0],[0,.3,.7]],Tritanopia:[[.95,.05,0],[0,.433,.567],[0,.475,.525]]}[mode]
 return matrix?matrix.map(([x,y,z])=>x*r+y*g+z*b):Array(3).fill(lum(r,g,b))
}
add('color-blindness-simulator','Color vision preview','Estimate how a color may appear using a simplified RGB simulation.',[color,vision],o=>o.color+' → '+hex(simulate(rgb(o.color),o.vision)))
photo('image-color-blindness','Image color vision preview','Apply a simplified color vision simulation to an entire picture.',[vision],(im,o,h)=>{
 const [c,g]=surface(im,h),frame=g.getImageData(0,0,c.width,c.height),a=frame.data
 for(let i=0;i<a.length;i+=4)a.set(simulate([a[i],a[i+1],a[i+2]],o.vision),i)
 g.putImageData(frame,0,0);return c
})
draw('shorts-safe-zone-checker','Shorts layout guide','Draw a 9∶16 framing guide with adjustable margins for overlay controls.',[number('left','Left margin (%)',5,0,40),number('right','Right margin (%)',17,0,40),number('bottom','Bottom margin (%)',22,0,40),number('top','Top margin (%)',8,0,40)],(g,w,h,o)=>{
 g.canvas.width=1080;g.canvas.height=1920
 g.fillStyle='#e8404870';g.fillRect(0,0,1080,1920)
 g.clearRect(o.left*10.8,o.top*19.2,(100-o.left-o.right)*10.8,(100-o.top-o.bottom)*19.2)
})

group='Media'
const videoFile={accept:['mp4','webm','mov','m4v'],samples:['demo.webm'],action:'Create WebM'}
for(const [id,title,details,fields] of [
 ['video-rotate','Rotate video','Turn a video clockwise and record a WebM copy in your browser.',[field('angle','Clockwise rotation',['90','180','270'])]],
 ['video-speed','Video speed','Change playback speed and export a real-time WebM recording.',[number('speed','Speed (%)',125,50,300)]],
 ['video-crop','Crop video','Keep a selected rectangle of the frame and export a WebM copy.',[number('left','Left (%)',10,0,99),number('top','Top (%)',10,0,99),number('width','Width (%)',80,1,100),number('cropHeight','Height (%)',80,1,100)]],
 ['video-compress','Compress video','Set an approximate video bitrate for a WebM export. File size depends on the original encoding.',[number('kbps','Bitrate (kbps)',800,100,20000)]],
 ['video-converter','Video to WebM','Convert a browser-playable video into WebM in real time, with audio when available.',[]]
])add(id,title,details,fields,async(o,[file],h,{signal,progress})=>(await import('./media.js?v=b1b8b0c7fa72')).mediaOutput(id,{...o,signal,progress},file),'webm',videoFile)
add('video-to-gif','Video to GIF','Create a looping GIF from up to five seconds of local video. Audio is omitted.',[number('start','Start (seconds)',0,0,86400),number('seconds','Duration (seconds)',2,1,5),number('width','Width (px)',240,24,640)],async(o,[file],h,{signal})=>{
 const {GIFEncoder,quantize,applyPalette}=await formats(),encoder=GIFEncoder(),v=document.createElement('video'),url=URL.createObjectURL(file)
 const until=event=>new Promise((resolve,reject)=>{
  const finish=ok=>{clearTimeout(timer);v.onerror=null;v['on'+event]=null;ok?resolve():reject(Error('Unable to read this video frame.'))}
  const timer=setTimeout(()=>finish(false),12000)
  v.onerror=()=>finish(false);v['on'+event]=()=>finish(true)
 })
 try{
  const loaded=until('loadeddata');v.muted=true;v.src=url;await loaded
  check(o.start<v.duration,'Choose a start time before the end of the clip.')
  const c=h.canvas(o.width,Math.min(1024,Math.round(o.width*v.videoHeight/v.videoWidth))),g=c.getContext('2d',{willReadFrequently:true})
  for(let time=o.start;time<Math.min(v.duration,o.start+o.seconds);time+=.125){
   signal?.throwIfAborted()
   if(time!==v.currentTime){const ready=until('seeked');v.currentTime=time;await ready}
   g.drawImage(v,0,0,c.width,c.height)
   const rgba=g.getImageData(0,0,c.width,c.height).data,palette=quantize(rgba,128)
   encoder.writeFrame(applyPalette(rgba,palette),c.width,c.height,{palette,delay:125,repeat:0})
  }
  encoder.finish();return new Blob([encoder.bytes()],{type:'image/gif'})
 }finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}
},'gif',{...videoFile,action:'Create GIF'})
group='Images'
photo('signature-extractor','Signature image cleanup','Convert dark handwritten ink on white paper to a transparent PNG. Use your own signature.',[tint('Ink','#1c2457'),number('limit','Paper brightness',215,20,255)],(im,o,h)=>{
 const [c,g]=surface(im,h),frame=g.getImageData(0,0,c.width,c.height),a=frame.data,col=rgb(o.color)
 for(let i=0;i<a.length;i+=4){
  a[i+3]*=Math.max(0,1-lum(a[i],a[i+1],a[i+2])/o.limit)
  a.set(col,i)
 }
 g.putImageData(frame,0,0);return c
})
photo('line-telegram-sticker-pack','Sticker image pack','Prepare transparent 370 × 320 and 512 × 512 PNG canvases in a ZIP archive.',[],(im,o,h)=>packImages([[370,320],[512,512]].map(([w,b])=>['sticker-'+w,()=>{
 const c=h.canvas(w,b),g=c.getContext('2d'),k=Math.min(w/im.width,b/im.height)
 g.drawImage(im,(w-im.width*k)/2,(b-im.height*k)/2,im.width*k,im.height*k);return c
}]),h),'zip')
group='Design'
const families=['Arial','Georgia','Times New Roman','Courier New','Verdana','Trebuchet MS','system-ui','serif','monospace']
draw('font-pairing','Font pairing preview','Compare title and body typefaces in a downloadable specimen. Fonts depend on your device.',[field('title','Heading','An afternoon in Assam'),field('body','Body','A field guide to the Brahmaputra Valley'),field('heading','Heading font',families),field('font','Body font',[...families].reverse()),color],(g,w,h,o)=>{
 g.canvas.width=1200;g.canvas.height=420;g.fillStyle='#fff';g.fillRect(0,0,1200,420)
 g.fillStyle=o.color;g.font='bold 72px '+o.heading;g.fillText(o.title,68,148,1050)
 g.fillStyle='#28263d';g.font='36px '+o.font;g.fillText(o.body,68,245,1050)
 g.font='22px system-ui';g.fillText(o.heading+' + '+o.font,68,356,1050)
})
add('font-inspector','Font metrics inspector','Measure the width, ascent and descent of text in a browser font.',[input('Hello, PDFWITHLOVE'),field('font','Typeface',families),number('size','Font size (px)',36,1,500)],(o,f,h)=>{
 const g=h.canvas(10,10).getContext('2d');g.font=o.size+'px '+o.font
 const m=g.measureText(o.source)
 return json({font:g.font,width:m.width,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent})
},'json')
group='Developer'
textTool('cron-helper','Cron schedule reader','Read simple five-part schedules with numbers, lists, ranges and steps.',s=>{
 const a=s.trim().split(/\s+/)
 check(a.length===5,'Use a five-field cron expression.')
 return ['Minute','Hour','Day of month','Month','Day of week'].map((k,i)=>{
  const lo=[0,0,1,1,0][i],hi=[59,23,31,12,7][i],set=new Set()
  for(const term of a[i].split(',')){
   const m=/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(term)
   check(m,'Check the '+k+' field.')
   const start=m[1]==='*'?lo:+m[1],end=m[2]?+m[2]:m[1]==='*'||m[3]?hi:start,step=Number(m[3]||1)
   check(step>=1&&start>=lo&&end>=start&&end<=hi)
   for(let n=start;n<=end;n+=step)set.add(n)
  }
  return k+'   '+(a[i]==='*'?'Every value':[...set].join(', '))
 }).join('\n')
},'0 9 * * 1-5')
textTool('svg-to-jsx','SVG to JSX','Convert basic SVG attribute names to JSX. Event handlers, styles and scripts are excluded.',s=>{
 const doc=xmlDoc(s,true),root=doc.documentElement
 for(const v of [...doc.querySelectorAll('script,style,foreignObject,iframe,object,embed')])v.remove()
 for(const el of [root,...root.querySelectorAll('*')])for(const a of [...el.attributes]){
  const name=a.name==='class'?'className':a.name.replace(/[-:]([a-z])/g,(_,v)=>v.toUpperCase())
  if(/^(on|style)/i.test(a.name)||/javascript:/i.test(a.value))el.removeAttribute(a.name)
  else if(name!==a.name&&!a.name.startsWith('data-')&&!a.name.startsWith('aria-')){el.removeAttribute(a.name);el.setAttribute(name,a.value)}
 }
 check(!/[{}]/.test(root.textContent),'Use text without JSX expressions.')
 return new XMLSerializer().serializeToString(root)
},svgSample,[],'jsx')

group='Study & office'
// Standalone timers and keyboard test use only fixed markup and validated integer settings.
// An isolated iframe prevents the generated page from accessing files or host preferences.
const localPage=(title,body,script)=>'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+title+'</title><style>body{background:#f4f3ff;color:#201e37;text-align:center;font:16px system-ui;padding:26px 10px}button{margin:4px;border:0;font:600 16px system-ui;cursor:pointer;border-radius:14px;background:#5645ca;color:white;padding:12px 20px}output{display:block;font:bold clamp(26px,9vw,72px) monospace;margin:24px auto;overflow-wrap:anywhere}button:focus-visible{outline:3px solid #14132a;outline-offset:3px}</style></head><body><h2>'+title+'</h2>'+body+'<script>'+script+'</script></body></html>'
for(const [id,name,details,fields] of [
 ['stopwatch','Stopwatch','Start, pause and reset a stopwatch. Save the standalone timer as an HTML file.',[]],
 ['timer','Timer','Set minutes and seconds, then start a timer in this tab or save it for offline use.',[number('min','Minutes',5,0,1440),number('sec','Seconds',0,0,59)]],
 ['pomodoro-timer','Pomodoro timer','Alternate focus sessions with timed breaks. The timer stays in your tab.',[number('min','Focus minutes',25,1,180),number('rest','Break minutes',5,1,60)]],
 ['countdown-timer','Countdown to a date','Count the time left until a date and time in your local time zone.',[field('date','Target date and time','2030-01-01T00:00','datetime-local')]]
])add(id,name,details,fields,o=>{
 const target=id==='countdown-timer'?Date.parse(o.date):0
 const duration=(o.min||0)*60000+(o.sec||0)*1000
 check(Number.isSafeInteger(target)&&(!o.date||target>Date.now())&&(id!=='timer'||duration>0),'Choose a future time or a positive duration.')
 return localPage(name,'<p id="phase"></p><output></output><button id="toggle">Start</button><button id="reset">Reset</button>',`
 const target=${target},initial=${duration},rest=${(o.rest||0)*60000}
 const clock=document.querySelector('output'),phase=document.querySelector('#phase'),toggle=document.querySelector('#toggle'),reset=document.querySelector('#reset')
 let length=initial,began=0,spent=0,breakTime=false
 function tick(){
  const elapsed=spent+(began?Date.now()-began:0)
  let t=target?target-Date.now():length?length-elapsed:elapsed
  if(t<=0&&(length||target)){
   if(rest){breakTime=!breakTime;length=breakTime?rest:initial;spent=0;began=Date.now();t=length}
   else{began=0;spent=0;phase.textContent='Time is up';toggle.textContent='Start';clock.textContent='00:00:00';return}
  }
  if(rest)phase.textContent=breakTime?'Take a break':'Focus'
  const pad=x=>String(x).padStart(2,'0')
  const s=length||target?Math.ceil(t/1000):Math.floor(t/1000)
  clock.textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(':')+(length||target?'':'.'+pad(Math.floor(t%1000/10)))
 }
 toggle.onclick=()=>{phase.textContent='';if(began){spent+=Date.now()-began;began=0;toggle.textContent='Resume'}else{began=Date.now();toggle.textContent='Pause'}tick()}
 reset.onclick=()=>{length=initial;spent=began=0;breakTime=false;toggle.textContent='Start';phase.textContent='';tick()}
 if(target)toggle.hidden=reset.hidden=true
 tick();setInterval(()=>{if(began||target)tick()},initial||target?200:30)
 `)
},'html',{action:'Open timer',interactive:true})
add('keyboard-tester','Keyboard tester','Focus the test pad and press a key to see its name and code. No history is kept.',[],()=>localPage('Keyboard tester','<button>Focus test pad</button><output>Press a key</output><p>Only the latest event is shown. Avoid typing passwords.</p>',`
 const pad=document.querySelector('button')
 for(const event of ['keydown','keyup'])pad.addEventListener(event,e=>{
  document.querySelector('output').textContent=e.code+' · '+e.type
  if(e.code!=='Tab')e.preventDefault()
 })
`),'html',{action:'Open test pad',interactive:true})
group='Design'
draw('social-image-maker','Social post maker','Create a simple share image with a headline, subheading and background colors.',[...dims,...colorPair,field('headline','Headline','Something new'),field('caption','Subheading','A quick look at our latest work'),tint('Text color','#17142d','ink')],(g,w,b,o)=>{
 const bg=g.createLinearGradient(0,0,w,b);bg.addColorStop(0,o.end);bg.addColorStop(1,o.color)
 g.fillStyle=bg;g.fillRect(0,0,w,b);g.fillStyle=o.ink
 g.font='bold '+Math.min(w*.09,b*.13)+'px sans-serif';g.fillText(o.headline,w*.075,b*.5,w*.85)
 g.font=Math.min(w*.04,b*.07)+'px sans-serif';g.fillText(o.caption,w*.075,b*.67,w*.85)
})
group='Files'
add('folder-inspector','Folder inspector','Choose a local folder and list relative file names, sizes and a total. File contents stay on this device.',[],(o,files)=>files.length+' files · '+files.reduce((s,f)=>s+f.size,0)+' bytes\n'+files.map(f=>(f.webkitRelativePath||f.name)+'   '+f.size+' bytes').join('\n'),'txt',{...filesConfig,folder:true,action:'List files'})
group='Calculators'
add('mortgage-calculator','Mortgage payment estimate','Estimate a fixed monthly payment with optional yearly taxes and insurance. Excludes other fees.',[field('price','Home price',100000),field('deposit','Down payment',20000),field('rate','Annual rate (%)',6),number('years','Years',20,1,60),field('tax','Yearly property tax',0),field('insurance','Yearly insurance',0)],o=>{
 const a=numeric(o.price),d=numeric(o.deposit),r=numeric(o.rate)/1200,n=o.years*12,t=numeric(o.tax),i=numeric(o.insurance)
 check(a>d&&Math.min(r,d,t,i)>=0)
 const p=r?(a-d)*r/-Math.expm1(-n*Math.log1p(r)):(a-d)/n
 return 'Principal and interest   '+p.toFixed(2)+'\nEstimated monthly total   '+(p+(t+i)/12).toFixed(2)
})
group='Developer'
textTool('sql-insert-generator','SQL insert generator','Turn one list of column names and values into a quoted SQL INSERT statement.',(s,o)=>{
 const names=lines(o.columns),values=lines(s)
 check(names.length===values.length,'Use one value per column.');return insertSQL([names,values],o.table)
},'Asha\nGuwahati',[table,field('columns','Column names, one per line','name\ncity','area')],'sql')
group='Security'
add('passphrase-generator','Passphrase generator','Pick random words from your supplied word list. Replace the short demo list before use.',[input('maple ocean violet river paper stone tulip wind moon clay hill peach lake rain music trail','Words separated by spaces'),number('n','Words per phrase',6,2,30)],o=>{
 const words=[...new Set(o.source.trim().split(/\s+/).filter(Boolean))]
 check(words.length>1,'Enter a list of distinct words.')
 return Array.from({length:o.n},()=>words[random(words.length)]).join('-')+'\n\n'+words.length+' unique source words · '+(o.n*Math.log2(words.length)).toFixed(1)+' bits of selection entropy.'+(words.length<1000?'\nSmall example list. Do not use this phrase as a password.':'')
},'txt',{action:'Pick words'})

group='PDF pages'
add('pdf-presentation','PDF slideshow','Export a self-contained slide deck from PDF pages. Use the arrow keys to present offline.',[number('dpi','Resolution (DPI)',100,50,160)],(o,[f],h)=>h.readPDF(f,async d=>{
 const images=[]
 for(let i=1;i<=d.numPages;i++){
  const c=await h.render(d,i,o.dpi)
  images.push(c.toDataURL('image/jpeg',.9));c.width=0
 }
 return localPage('PDF slideshow','<style>body{margin:0;background:#171825;color:white;padding:0}h2{display:none}img{display:block;margin:auto;max-width:100%;height:calc(100vh - 70px);object-fit:contain}</style><img alt="Slide"><button id="prev">Previous</button><span></span><button id="next">Next</button>',`
  const pages=${json(images)}
  let page=0
  function show(step){page=(page+step+pages.length)%pages.length;document.querySelector('img').src=pages[page];document.querySelector('span').textContent=(page+1)+' / '+pages.length}
  document.querySelector('#prev').onclick=()=>show(-1)
  document.querySelector('#next').onclick=()=>show(1)
  document.onkeydown=e=>{if(e.key==='ArrowLeft')show(-1);if(e.key==='ArrowRight')show(1)}
  show(0)
 `).replace("default-src 'none';","default-src 'none'; img-src data:;")
}),'html',{...pdfConfig,action:'Make slides',interactive:true})
add('pdf-color-space','PDF color resources','List named color resources and image color spaces on each page. Inline drawing commands are excluded.',[],async(o,[f])=>{
 const doc=await PDFLib.PDFDocument.load(await f.arrayBuffer()),key=PDFLib.PDFName.of
 const name=v=>v instanceof PDFLib.PDFArray?name(doc.context.lookup(v.get(0))):v instanceof PDFLib.PDFName?v.decodeText():'Other'
 return doc.getPages().map((p,i)=>{
  const r=p.node.Resources(),out=new Set()
  for(const [k,v] of r?.lookup(key('ColorSpace'))?.entries?.()||[])out.add(k.decodeText()+'  '+name(doc.context.lookup(v)))
  for(const [,v] of r?.lookup(key('XObject'))?.entries?.()||[]){
   const c=doc.context.lookup(v)?.dict?.lookup(key('ColorSpace'));if(c)out.add(name(c))
  }
  return 'Page '+(i+1)+'   '+([...out].join(', ')||'No named resources')
 }).join('\n')
},'txt',{...pdfConfig,action:'Inspect PDF'})
group='Images'
photo('image-viewer','Image viewer','Inspect a picture and zoom using a percentage scale. Export the displayed PNG copy.',[number('zoom','Zoom (%)',100,5,400)],(im,o,h)=>{
 const c=h.canvas(im.width*o.zoom/100,im.height*o.zoom/100)
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c
})
photo('image-transform','Transform image','Rotate and reflect an image in one pass. The bounding box expands to fit the result.',[number('angle','Degrees',30,-360,360),field('flip','Mirror',['None','Horizontal','Vertical'])],(im,o,h)=>{
 const a=o.angle*Math.PI/180,x=Math.abs(Math.cos(a)),y=Math.abs(Math.sin(a))
 const c=h.canvas(Math.ceil(im.width*x+im.height*y-1e-8),Math.ceil(im.width*y+im.height*x-1e-8)),g=c.getContext('2d')
 g.translate(c.width/2,c.height/2);g.rotate(a);g.scale(o.flip==='Horizontal'?-1:1,o.flip==='Vertical'?-1:1);g.drawImage(im,-im.width/2,-im.height/2)
 return c
})
group='Design'
add('css-noise-generator','CSS noise generator','Generate a repeating noise texture as an embedded PNG in a CSS background.',[number('a','Opacity (%)',25,1,100)],(o,f,h)=>{
 const c=h.canvas(100,100),g=c.getContext('2d'),frame=g.createImageData(100,100)
 for(let i=0;i<frame.data.length;i+=4){const v=random(256);frame.data.set([v,v,v,o.a*2.55],i)}
 g.putImageData(frame,0,0)
 return '.preview { background-image: url("'+c.toDataURL()+'"); }'
},'css',{action:'Create texture'})
group='Media'
add('gif-frames','Extract GIF frames','Decode each animation frame into a PNG file with a browser that supports ImageDecoder.',[],async(o,[f],h)=>{
 check(typeof ImageDecoder!=='undefined'&&await ImageDecoder.isTypeSupported('image/gif'),'Your browser needs ImageDecoder support for GIF files.')
 const dec=new ImageDecoder({data:await f.arrayBuffer(),type:'image/gif'}),zip=new JSZip()
 try{
  await dec.tracks.ready
  const n=dec.tracks.selectedTrack.frameCount
  check(n&&n<=400,'Choose an animation with up to 400 frames.')
  for(let i=0;i<n;i++){
   const {image}=await dec.decode({frameIndex:i})
   try{
    const c=h.canvas(image.displayWidth,image.displayHeight)
    c.getContext('2d').drawImage(image,0,0);zip.file('frame-'+String(i+1).padStart(3,'0')+'.png',await (await h.encode(c)).arrayBuffer());c.width=0
   }finally{image.close()}
  }
  return await h.pack(zip)
 }finally{dec.close()}
},'zip',{accept:['gif'],samples:[],action:'Extract frames'})
audioTool('audio-spectrogram','Audio spectrogram','Visualize frequency and time for the first channel of a sound recording.',[],(a,r,o,tracks,h)=>{
 const v=a[0],w=900,n=512,c=h.canvas(w,n/2),g=c.getContext('2d'),frame=g.createImageData(w,n/2)
 const real=new Float64Array(n),imag=new Float64Array(n)
 for(let x=0;x<w;x++){
  const start=Math.floor(x*Math.max(0,v.length-n)/(w-1))
  for(let i=0;i<n;i++){
   let j=0
   for(let bit=0;bit<9;bit++)j=(j<<1)|((i>>bit)&1)
   real[j]=(v[start+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));imag[j]=0
  }
  for(let step=2;step<=n;step*=2)for(let k=0;k<step/2;k++){
   const angle=-2*Math.PI*k/step,cos=Math.cos(angle),sin=Math.sin(angle)
   for(let i=k;i<n;i+=step){
    const j=i+step/2,xr=real[j]*cos-imag[j]*sin,xi=real[j]*sin+imag[j]*cos
    real[j]=real[i]-xr;imag[j]=imag[i]-xi;real[i]+=xr;imag[i]+=xi
   }
  }
  for(let y=0;y<n/2;y++){
   const power=Math.max(0,Math.min(1,(20*Math.log10(Math.hypot(real[y],imag[y])/n)+95)/90))
   frame.data.set([power*370,power**2*275,60+Math.sin(power*Math.PI)*150,255],4*((n/2-y-1)*w+x))
  }
 }
 g.putImageData(frame,0,0);return h.encode(c)
},'png')
group='Calculators'
add('bmi-calculator','BMI calculator','Calculate body mass index from height and weight, with healthy weight range.',[field('weight','Weight (kg)','70'),field('height','Height (cm)','172')],o=>{
 const w=+o.weight,h=+o.height/100;check(w>0&&w<500&&h>0.3&&h<3,'Enter valid weight (kg) and height (cm).')
 const bmi=w/(h*h),cat=bmi<18.5?'Underweight':bmi<25?'Normal weight':bmi<30?'Overweight':'Obesity'
 const lo=(18.5*h*h).toFixed(1),hi=(24.9*h*h).toFixed(1)
 return `BMI   ${bmi.toFixed(1)}\nCategory   ${cat}\nHealthy range for ${o.height} cm   ${lo} – ${hi} kg`
},'txt',{action:'Calculate BMI'})
add('calorie-calculator','Calorie calculator','Estimate basal metabolic rate and daily maintenance calories using Mifflin-St Jeor.',[number('age','Age',28,10,120),field('sex','Sex',['Male','Female']),field('weight','Weight (kg)','70'),field('height','Height (cm)','172'),field('activity','Activity level',['Moderate (3–5 days/wk)','Sedentary (little/no exercise)','Light (1–3 days/wk)','Active (6–7 days/wk)','Very active (physical job)'])],o=>{
 const w=+o.weight,h=+o.height;check(w>0&&w<500&&h>50&&h<300,'Enter valid weight (kg) and height (cm).')
 const bmr=10*w+6.25*h-5*o.age+(o.sex==='Male'?5:-161)
 const mult={'Sedentary (little/no exercise)':1.2,'Light (1–3 days/wk)':1.375,'Moderate (3–5 days/wk)':1.55,'Active (6–7 days/wk)':1.725,'Very active (physical job)':1.9}[o.activity]||1.55
 const tdee=Math.round(bmr*mult)
 return `BMR   ${Math.round(bmr)} kcal/day\nMaintenance (TDEE)   ${tdee} kcal/day\nMild weight loss (-250)   ${tdee-250} kcal/day\nWeight loss (-500)   ${tdee-500} kcal/day\nMild weight gain (+250)   ${tdee+250} kcal/day`
},'txt',{action:'Calculate calories'})
add('dice-roller','Dice roller','Roll one or more dice using standard notation like 2d6+3 with cryptographic randomness.',[field('notation','Dice notation (e.g. 2d6+3)','2d6'),number('times','Repeat rolls',1,1,100)],o=>{
 const m=o.notation.trim().match(/^(\d{1,3})d(\d{1,4})([+-]\d{1,5})?$/i)
 check(m,'Use dice notation like 1d20, 2d6 or 3d8+2.')
 const count=+m[1],sides=+m[2],mod=+(m[3]||0)
 check(count>=1&&count<=100&&sides>=2&&sides<=10000,'Use 1–100 dice with 2–10000 sides.')
 const out=[]
 for(let r=0;r<o.times;r++){
  const rolls=Array.from({length:count},()=>random(sides)+1)
  const total=rolls.reduce((a,b)=>a+b,0)+mod
  out.push(`Roll ${r+1}   [${rolls.join(', ')}]${mod?(mod>0?' + '+mod:' - '+Math.abs(mod)):''} = ${total}`)
 }
 return out.join('\n')
},'txt',{action:'Roll dice'})
group='Developer'
add('curl-converter','cURL converter','Convert a pasted cURL command into JavaScript fetch and Python requests code.',[input('curl -X POST https://api.example.com/items -H "Content-Type: application/json" -d \'{"name":"paper"}\'','cURL command'),field('target','Output',['JavaScript fetch','Python requests','Parsed JSON'])],o=>{
 const raw=o.source.trim().replace(/\\\r?\n/g,' ');check(raw.toLowerCase().startsWith('curl'),'Start with a curl command.')
 const toks=[];let cur='',q=null,esc=false
 for(const ch of raw){
  if(esc){cur+=ch;esc=false}
  else if(ch==='\\'&&q!=="'"){esc=true}
  else if(q){if(ch===q)q=null;else cur+=ch}
  else if(ch==='"'||ch==="'"){q=ch}
  else if(/\s/.test(ch)){if(cur){toks.push(cur);cur=''}}
  else cur+=ch
 }
 if(cur)toks.push(cur)
 let method='GET',url='',body=null;const headers={}
 for(let i=1;i<toks.length;i++){
  const t=toks[i]
  if(t==='-X'||t==='--request'){method=(toks[++i]||'GET').toUpperCase()}
  else if(t==='-H'||t==='--header'){const h=toks[++i]||'',k=h.indexOf(':');if(k>0)headers[h.slice(0,k).trim()]=h.slice(k+1).trim()}
  else if(['-d','--data','--data-raw','--data-binary'].includes(t)){body=toks[++i]??'';if(method==='GET')method='POST'}
  else if(!t.startsWith('-')&&!url)url=t
 }
 check(url,'Include a URL in the cURL command.')
 if(o.target==='Parsed JSON')return json({method,url,headers,body})
 if(o.target==='Python requests')return `import requests\n\nresponse = requests.request(\n    ${JSON.stringify(method)},\n    ${JSON.stringify(url)},\n    headers=${JSON.stringify(headers,null,4)},\n    data=${JSON.stringify(body)}\n)\nprint(response.text)`
 const opts={method,headers};if(body!==null)opts.body=body
 return `const response = await fetch(${JSON.stringify(url)}, ${JSON.stringify(opts,null,2)});\nconst data = await response.text();`
},'txt',{action:'Convert cURL'})
add('jwt-generator','JWT generator','Create and sign an HS256, HS384 or HS512 JSON Web Token locally using Web Crypto.',[field('alg','Algorithm',['HS256','HS384','HS512']),field('payload','Payload JSON','{"sub":"1234567890","name":"Asha","iat":1700000000}','area'),field('secret','Signing secret','your-256-bit-secret')],async o=>{
 check(o.secret,'Enter a signing secret.')
 let obj;try{obj=JSON.parse(o.payload)}catch{fail('Enter valid JSON for the payload.')}
 const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 const enc=s=>b64u(new TextEncoder().encode(s))
 const head=enc(JSON.stringify({alg:o.alg,typ:'JWT'})),body=enc(JSON.stringify(obj)),msg=head+'.'+body
 const hash={HS256:'SHA-256',HS384:'SHA-384',HS512:'SHA-512'}[o.alg]
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(o.secret),{name:'HMAC',hash},false,['sign'])
 const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(msg))
 return msg+'.'+b64u(sig)
},'txt',{action:'Generate JWT'})
group='Security'
add('totp-generator','TOTP generator','Generate a 6-digit or 8-digit time-based one-time password from a Base32 secret.',[field('secret','Base32 secret','JBSWY3DPEHPK3PXP'),field('digits','Digits',['6','8']),number('period','Period (seconds)',30,10,120)],async o=>{
 const clean=o.secret.toUpperCase().replace(/[^A-Z2-7]/g,''),alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
 check(clean.length>=8,'Enter a valid Base32 secret (at least 8 characters).')
 let bits='';for(const ch of clean)bits+=alpha.indexOf(ch).toString(2).padStart(5,'0')
 const bytes=new Uint8Array(Math.floor(bits.length/8))
 for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(bits.slice(i*8,i*8+8),2)
 const now=Math.floor(Date.now()/1000),counter=Math.floor(now/o.period),rem=o.period-(now%o.period)
 const msg=new Uint8Array(8);let c=counter;for(let i=7;i>=0;i--){msg[i]=c&0xff;c=Math.floor(c/256)}
 const key=await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-1'},false,['sign'])
 const h=new Uint8Array(await crypto.subtle.sign('HMAC',key,msg)),off=h[h.length-1]&0xf
 const bin=((h[off]&0x7f)<<24)|((h[off+1]&0xff)<<16)|((h[off+2]&0xff)<<8)|(h[off+3]&0xff)
 const d=+o.digits,code=String(bin%(10**d)).padStart(d,'0')
 return `TOTP Code   ${code}\nValid for   ${rem}s (period ${o.period}s)\nDigits   ${d}`
},'txt',{action:'Generate TOTP'})
const deriveAes=async(pass,salt,usage)=>{
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,usage)
}
const toB64=u8=>btoa(Array.from(u8,b=>String.fromCharCode(b)).join(''))
const fromB64=s=>Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0))
add('encrypt-text','Encrypt text','Encrypt plain text on your device using AES-256-GCM and a PBKDF2 passphrase.',[input('Confidential note','Plain text'),field('pass','Passphrase','my-secret-passphrase')],async o=>{
 check(o.source&&o.pass,'Enter both text and a passphrase.')
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await deriveAes(o.pass,salt,['encrypt'])
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(o.source)))
 return json({v:1,alg:'AES-256-GCM',kdf:'PBKDF2-SHA256',salt:toB64(salt),iv:toB64(iv),ct:toB64(ct)})
},'json',{action:'Encrypt text'})
add('decrypt-text','Decrypt text','Decrypt an AES-256-GCM JSON payload created by Encrypt text.',[input('{"v":1,"alg":"AES-256-GCM","kdf":"PBKDF2-SHA256","salt":"L+av+2VkYLa99eyuF7TNUg==","iv":"bZJimI4XMmguYDIQ","ct":"BC+9qo89oJaUBcK07O+S7jcNQLQOQR0ifdIJ52I/In/6"}','Encrypted JSON payload'),field('pass','Passphrase','my-secret-passphrase')],async o=>{
 check(o.source.trim()&&o.pass,'Paste the encrypted JSON payload and enter the passphrase.')
 let p;try{p=JSON.parse(o.source)}catch{fail('Paste valid encrypted JSON.')}
 check(p.salt&&p.iv&&p.ct,'Missing salt, iv or ciphertext.')
 try{
  const key=await deriveAes(o.pass,fromB64(p.salt),['decrypt'])
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(p.iv)},key,fromB64(p.ct))
  return new TextDecoder().decode(pt)
 }catch{fail('Decryption failed. Check your passphrase or payload.')}
},'txt',{action:'Decrypt text'})
add('encrypt-file','Encrypt file','Encrypt any local file using AES-256-GCM with a passphrase before sharing or backing up.',[field('pass','Passphrase','my-secret-passphrase')],async(o,[f])=>{
 check(o.pass,'Enter a passphrase.')
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await deriveAes(o.pass,salt,['encrypt'])
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,await f.arrayBuffer()))
 const out=new Uint8Array(4+16+12+ct.length)
 out.set([80,87,76,1],0);out.set(salt,4);out.set(iv,20);out.set(ct,32)
 return out
},'enc',{accept:['*'],samples:[],action:'Encrypt file'})
add('decrypt-file','Decrypt file','Decrypt a .enc file created with Encrypt file using the original passphrase.',[field('pass','Passphrase','my-secret-passphrase')],async(o,[f])=>{
 check(o.pass,'Enter the passphrase.')
 const buf=new Uint8Array(await f.arrayBuffer())
 check(buf.length>32&&buf[0]===80&&buf[1]===87&&buf[2]===76&&buf[3]===1,'Choose a valid encrypted .enc file.')
 try{
  const key=await deriveAes(o.pass,buf.slice(4,20),['decrypt'])
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(20,32)},key,buf.slice(32)))
 }catch{fail('Decryption failed. Check your passphrase.')}
},'bin',{accept:['enc'],samples:[],action:'Decrypt file'})
const toPem=(label,buf)=>{
 const b64=toB64(new Uint8Array(buf)).match(/.{1,64}/g).join('\n')
 return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`
}
add('rsa-key-generator','RSA key generator','Generate a 2048-bit or 4096-bit RSA public and private key pair in PEM format on your device.',[field('bits','Key size',['2048','4096'])],async o=>{
 const kp=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:+o.bits,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt'])
 const pub=await crypto.subtle.exportKey('spki',kp.publicKey),priv=await crypto.subtle.exportKey('pkcs8',kp.privateKey)
 return toPem('PUBLIC KEY',pub)+'\n\n'+toPem('PRIVATE KEY',priv)
},'txt',{action:'Generate RSA keys'})
add('key-pair-generator','Key pair generator','Generate an ECDSA (P-256/P-384) or RSA-2048 public and private key pair in PEM format locally.',[field('alg','Algorithm',['ECDSA P-256','ECDSA P-384','RSA-2048'])],async o=>{
 const params=o.alg==='RSA-2048'?{name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'}:{name:'ECDSA',namedCurve:o.alg==='ECDSA P-384'?'P-384':'P-256'}
 const kp=await crypto.subtle.generateKey(params,true,['sign','verify'])
 const pub=await crypto.subtle.exportKey('spki',kp.publicKey),priv=await crypto.subtle.exportKey('pkcs8',kp.privateKey)
 return toPem('PUBLIC KEY',pub)+'\n\n'+toPem('PRIVATE KEY',priv)
},'txt',{action:'Generate key pair'})

group='AI'
async function extractLocalText(file,helpers){
 const ext=file.name.split('.').pop().toLowerCase()
 if(['txt','md','csv','json','xml','html','log'].includes(ext))return (await file.text()).slice(0,18000)
 if(ext==='pdf'&&helpers?.readPDF){
  const parts=await helpers.readPDF(file,async d=>{
   const pages=[]
   const maxP=Math.min(d.numPages,15)
   for(let p=1;p<=maxP;p++){
    const page=await d.getPage(p),tc=await page.getTextContent()
    let line=tc.items.map(i=>i.str).join(' ').trim()
    if(line.length<30&&helpers.render&&helpers.detectWords&&p<=5){
     const c=await helpers.render(d,p,144)
     try{
      const words=await helpers.detectWords(c,new AbortController().signal,false,c.width)
      const ocrText=words.map(w=>w.text).filter(Boolean).join(' ').trim()
      if(ocrText.length>line.length)line=ocrText
     }catch{}finally{c.width=0}
    }
    if(line)pages.push(`[Page ${p}]\n${line}`)
   }
   return pages.join('\n\n')
  })
  return parts.slice(0,18000)
 }
 if(['docx','pptx','xlsx'].includes(ext)){
  if(!window.JSZip)throw Error('ZIP reader not loaded yet. Reload and try again.')
  const z=await window.JSZip.loadAsync(await file.arrayBuffer())
  const xmlFiles=Object.keys(z.files).filter(n=>/^(word\/document|ppt\/slides\/slide\d+|xl\/sharedStrings|xl\/worksheets\/sheet\d+)\.xml$/i.test(n)).sort()
  const out=[]
  for(const name of xmlFiles.slice(0,40)){
   const raw=await z.file(name).async('string')
   const doc=new DOMParser().parseFromString(raw,'application/xml')
   const text=(doc.documentElement?.textContent||'').replace(/\s+/g,' ').trim()
   if(text)out.push(text)
  }
  return out.join('\n\n').slice(0,18000)
 }
 throw Error('Unsupported file type for text extraction.')
}
async function ocrImageFallback(file,helpers){
 if(!helpers?.picture||!helpers?.detectWords)return ''
 const im=await helpers.picture(file)
 const c=document.createElement('canvas')
 c.width=im.width;c.height=im.height
 c.getContext('2d').drawImage(im,0,0)
 im.close?.()
 try{
  const words=await helpers.detectWords(c,new AbortController().signal,false,c.width)
  return words.map(w=>w.text).filter(Boolean).join(' ').trim()
 }finally{c.width=0}
}
async function imageToDataUrl(file){
 const im=await createImageBitmap(file)
 try{
  const maxDim=1600,scale=Math.min(1,maxDim/Math.max(im.width,im.height))
  const c=document.createElement('canvas')
  c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale))
  c.getContext('2d').drawImage(im,0,0,c.width,c.height)
  return c.toDataURL('image/jpeg',0.88)
 }finally{im.close()}
}
async function callAI(prompt,imageDataUrl=null){
 const configured=aiProviders.filter(p=>p.key&&p.key.trim())
 check(configured.length,'Add your API key(s) in dist/ai-config.js to enable AI tools.')
 const errors=[]
 const tryChat=async(p,model)=>{
  const content=imageDataUrl?[{type:'text',text:prompt},{type:'image_url',image_url:{url:imageDataUrl}}]:prompt
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),25000)
  try{
   const res=await fetch(p.endpoint,{
    method:'POST',signal:ctrl.signal,
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+p.key.trim(),...(p.headers||{})},
    body:JSON.stringify({model,messages:[{role:'user',content}]})
   })
   const data=await res.json().catch(()=>({}))
   return {ok:res.ok,status:res.status,text:data?.choices?.[0]?.message?.content||'',err:data?.error?.message||String(res.status)}
  }finally{clearTimeout(timer)}
 }
 for(const p of configured){
  const key=p.key.trim()
  if(p.endpoint.includes('openrouter.ai')&&!key.startsWith('sk-or-')){
   errors.push(p.name+': Invalid OpenRouter key format (must start with sk-or-)')
   continue
  }
  const model=imageDataUrl?(p.visionModel||p.textModel):p.textModel
  try{
   let r=await tryChat(p,model)
   if(!r.ok&&p.endpoint.includes('groq.com')&&/model|access|not exist/i.test(r.err)){
    const mr=await fetch('https://api.groq.com/openai/v1/models',{headers:{'Authorization':'Bearer '+key}}).then(x=>x.json()).catch(()=>({}))
    const list=(mr?.data||[]).map(m=>m.id).filter(id=>!/allam|playai|whisper|tts|guard|prompt-guard/i.test(id))
    const preferred=['llama-3.3-70b-versatile','llama-3.1-8b-instant','openai/gpt-oss-120b','openai/gpt-oss-20b','qwen/qwen3-32b','meta-llama/llama-4-scout-17b-16e-instruct']
    const ordered=[...preferred.filter(id=>list.includes(id)),...list.filter(id=>!preferred.includes(id))]
    const picks=imageDataUrl?ordered.filter(id=>/vision|llama-4/i.test(id)):ordered.filter(id=>!/vision/i.test(id))
    for(const alt of (picks.length?picks:ordered).slice(0,4)){
     r=await tryChat(p,alt)
     if(r.ok&&r.text)break
    }
   }
   if(r.ok&&r.text)return r.text
   errors.push(p.name+': '+r.err)
  }catch(e){
   errors.push(p.name+': '+e.message)
  }
 }
 throw Error('AI request failed. '+errors.join(' | '))
}

add('ai-summarize','AI Document Summarizer','Summarize PDF, Word, PowerPoint, Excel or text files directly in your browser.',[
 field('style','Summary format',['Executive Summary + Bullet Points','Key Takeaways Only','Detailed Section-by-Section','Action Items & Decisions'])
],async(o,[f],helpers)=>{
 const text=await extractLocalText(f,helpers)
 check(text.trim(),'No readable text found in this file. For scanned images, use AI Image Analyzer.')
 return await callAI(`Create a clear ${o.style} of the following document:\n\n${text}`)
},'md',{accept:['pdf','docx','pptx','xlsx','txt','md','csv'],samples:['sample.pdf'],action:'Summarize with AI'})

add('ai-image-analyze','AI Image Analyzer & OCR','Analyze images, scanned forms, receipts or screenshots and extract text or descriptions with AI.',[
 field('task','Task',['Describe image & extract all visible text','Extract tables & structured key-value pairs','Explain diagram / chart','Custom question']),
 field('question','Custom question (optional)','What are the key details in this image?')
],async(o,[f],helpers)=>{
 const dataUrl=await imageToDataUrl(f)
 const prompt=o.task==='Custom question'?o.question:`${o.task}. Additional context: ${o.question}`
 try{return await callAI(prompt,dataUrl)}
 catch(err){
  const ocrText=await ocrImageFallback(f,helpers).catch(()=>'')
  if(ocrText)return await callAI(`${prompt}\n\nExtracted OCR text from image:\n${ocrText.slice(0,15000)}`)
  throw err
 }
},'md',{accept:['jpg','jpeg','png','webp','bmp','gif'],samples:['sample.png'],action:'Analyze image with AI'})

add('ai-doc-qa','AI Ask Document (Q&A)','Ask any question about a PDF, Word, Excel or PowerPoint file using AI.',[
 field('question','Your question','What are the main dates, numbers, and conclusions in this document?','area')
],async(o,[f],helpers)=>{
 check(o.question.trim(),'Enter a question to ask.')
 const text=await extractLocalText(f,helpers)
 check(text.trim(),'No readable text found in this file.')
 return await callAI(`Answer the user's question based strictly on the document below. Quote key facts where helpful.\n\nQuestion: ${o.question}\n\nDocument:\n${text}`)
},'md',{accept:['pdf','docx','pptx','xlsx','txt','md','csv'],samples:['sample.pdf'],action:'Ask AI'})

const langNote={
 Hindi:'Hindi (Devanagari script — हिन्दी; NEVER use Arabic or Urdu script)',
 Assamese:'Assamese (অসমীয়া script)',
 Bengali:'Bengali (বাংলা script)',
 Arabic:'Arabic (العربية)',
 Japanese:'Japanese (日本語)'
}
function sampleEdgeBg(ctx,x,y,w,h,cw,ch){
 const px=Math.max(0,Math.floor(x)),py=Math.max(0,Math.floor(y))
 const pw=Math.max(1,Math.min(cw-px,Math.ceil(w))),ph=Math.max(1,Math.min(ch-py,Math.ceil(h)))
 const d=ctx.getImageData(px,py,pw,ph).data
 let r=0,g=0,b=0,n=0
 for(let i=0;i<pw;i++){
  for(const row of [0,ph-1]){
   const k=(row*pw+i)*4;r+=d[k];g+=d[k+1];b+=d[k+2];n++
  }
 }
 if(!n)return '#ffffff'
 return `rgb(${Math.round(r/n)},${Math.round(g/n)},${Math.round(b/n)})`
}
async function translateBatch(texts,language){
 const note=langNote[language]||language
 const prompt=`Translate each string in the JSON array below strictly into ${note}.\nKeep numbers, IDs, dates, roll numbers, and codes intact. Return ONLY a valid JSON array of ${texts.length} translated strings in the exact same order (no markdown, no explanation):\n${JSON.stringify(texts)}`
 try{
  const raw=await callAI(prompt)
  const cleaned=raw.trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim()
  const start=cleaned.indexOf('['),end=cleaned.lastIndexOf(']')
  const parsed=JSON.parse(start>=0&&end>start?cleaned.slice(start,end+1):cleaned)
  if(Array.isArray(parsed)&&parsed.length===texts.length)return parsed.map(x=>String(x??''))
 }catch{}
 const numbered=texts.map((t,i)=>`${i+1}. ${t}`).join('\n')
 const fallback=await callAI(`Translate each numbered line below strictly into ${note}. Keep numbers/codes intact and return ONLY ${texts.length} numbered lines in the same format:\n\n${numbered}`)
 const map=new Map()
 for(const line of fallback.split(/\r?\n/)){
  const m=line.match(/^\s*(\d+)[.)]\s*(.+)$/)
  if(m)map.set(Number(m[1])-1,m[2].trim())
 }
 return texts.map((t,i)=>map.get(i)||t)
}

add('ai-translate','AI Document Translator','Translate PDF, Word, PowerPoint or text files while keeping original fonts, colors and layout.',[
 field('language','Target language',['Hindi','English','Assamese','Spanish','French','German','Arabic','Japanese','Bengali'])
],async(o,[f],helpers)=>{
 const ext=f.name.split('.').pop().toLowerCase()
 if(ext==='pdf'&&helpers?.readPDF&&helpers?.render&&helpers?.pageModel){
  const outDoc=await window.PDFLib.PDFDocument.create()
  await helpers.readPDF(f,async d=>{
   const maxP=Math.min(d.numPages,15)
   for(let p=1;p<=maxP;p++){
    const model=await helpers.pageModel(d,p-1)
    const c=await helpers.render(d,p,150)
    try{
     let items=model.items.filter(it=>it.text&&it.text.trim())
     if(!items.length&&helpers.detectWords){
      const words=await helpers.detectWords(c,new AbortController().signal,false,model.w)
      items=words.filter(w=>w.text&&w.text.trim()).map(w=>({
       text:w.text,x:w.box.x*model.w,y:w.box.y*model.h,w:w.box.w*model.w,h:w.box.h*model.h,
       size:Math.max(7,Math.min(48,(w.box.h*model.h)/Math.max(1,w.text.split('\n').length)*0.9)),
       baseline:(w.box.y+w.box.h*0.82)*model.h,font:'Arial',color:w.color||'#111827',bold:false,italic:false
      }))
     }
     if(items.length){
      const chunk=35
      const translated=[]
      for(let i=0;i<items.length;i+=chunk){
       const slice=items.slice(i,i+chunk).map(it=>it.text)
       try{translated.push(...await translateBatch(slice,o.language))}
       catch{translated.push(...slice)}
      }
      const g=c.getContext('2d'),sx=c.width/model.w,sy=c.height/model.h
      for(let i=0;i<items.length;i++){
       const it=items[i],tr=translated[i]
       if(!tr||tr===it.text)continue
       const bx=it.x*sx,by=(it.baseline-it.size*0.95)*sy,bw=Math.max(4,it.w*sx),bh=Math.max(6,it.size*1.22*sy)
       const bg=sampleEdgeBg(g,bx-1,by-1,bw+2,bh+2,c.width,c.height)
       g.fillStyle=bg
       g.fillRect(Math.max(0,bx-1),Math.max(0,by-1),bw+2,bh+2)
       let sz=(it.size||11)*sy
       const family=it.font||'Noto Sans, Nirmala UI, Arial, sans-serif'
       const weight=it.bold?'bold ':''
       const style=it.italic?'italic ':''
       g.font=`${style}${weight}${sz}px ${family}, "Noto Sans Devanagari", "Nirmala UI", sans-serif`
       const tw=g.measureText(tr).width
       if(tw>bw&&tw>0)sz=Math.max(6,sz*(bw/tw)*0.97)
       g.font=`${style}${weight}${sz}px ${family}, "Noto Sans Devanagari", "Nirmala UI", sans-serif`
       g.fillStyle=it.color||'#111827'
       g.fillText(tr,bx,it.baseline*sy)
      }
     }
     const pngBytes=await new Promise(r=>c.toBlob(b=>b.arrayBuffer().then(r),'image/png'))
     const img=await outDoc.embedPng(pngBytes)
     const page=outDoc.addPage([model.w,model.h])
     page.drawImage(img,{x:0,y:0,width:model.w,height:model.h})
    }finally{c.width=0}
   }
  })
  const pdfBytes=await outDoc.save()
  const outName=f.name.replace(/\.pdf$/i,'')+'-'+o.language.toLowerCase()+'.pdf'
  return new File([pdfBytes],outName,{type:'application/pdf'})
 }
 const text=await extractLocalText(f,helpers)
 check(text.trim(),'No readable text found in this file.')
 const note=langNote[o.language]||o.language
 return await callAI(`Translate the following document accurately into ${note}, preserving headings and bullet structure. Output ONLY the translation:\n\n${text}`)
},'md',{accept:['pdf','docx','pptx','txt','md'],samples:['sample.pdf'],action:'Translate with AI'})

add('ai-extract-json','AI Data & Invoice Extractor','Extract structured fields (names, dates, totals, line items) from documents or images into clean JSON.',[
 field('fields','Fields to extract','title, date, total, names, addresses, line_items')
],async(o,[f],helpers)=>{
 const ext=f.name.split('.').pop().toLowerCase()
 const isImg=['jpg','jpeg','png','webp','bmp'].includes(ext)
 let out
 if(isImg){
  try{out=await callAI(`Extract these fields as valid JSON only (no markdown fences): ${o.fields}`,await imageToDataUrl(f))}
  catch(err){
   const ocrText=await ocrImageFallback(f,helpers).catch(()=>'')
   check(ocrText,err.message)
   out=await callAI(`Extract these fields as valid JSON only (no markdown fences): ${o.fields}\n\nDocument:\n${ocrText.slice(0,15000)}`)
  }
 }else{
  const text=await extractLocalText(f,helpers)
  check(text.trim(),'No readable text found in this file.')
  out=await callAI(`Extract these fields as valid JSON only (no markdown fences): ${o.fields}\n\nDocument:\n${text}`)
 }
 const cleaned=out.trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim()
 const jStart=cleaned.search(/[{[]/),jEnd=Math.max(cleaned.lastIndexOf('}'),cleaned.lastIndexOf(']'))
 const slice=jStart>=0&&jEnd>jStart?cleaned.slice(jStart,jEnd+1):cleaned
 try{return JSON.stringify(JSON.parse(slice),null,2)}catch{return JSON.stringify({extracted:cleaned},null,2)}
},'json',{accept:['pdf','docx','xlsx','txt','csv','jpg','jpeg','png','webp'],samples:['sample.pdf'],action:'Extract JSON with AI'})

add('ai-rewrite','AI Rewrite & Proofread','Polish grammar, clarity and tone of a PDF, Word or text document using AI.',[
 field('tone','Writing style',['Clear & Professional','Concise & Direct','Simple & Easy to Read','Formal Business','Fix Grammar Only'])
],async(o,[f],helpers)=>{
 const text=await extractLocalText(f,helpers)
 check(text.trim(),'No readable text found in this file.')
 return await callAI(`Rewrite the following text with the style "${o.tone}". Keep all facts accurate:\n\n${text}`)
},'txt',{accept:['pdf','docx','txt','md'],samples:['sample.txt'],action:'Rewrite with AI'})

group='Convert'
const odEsc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')
async function buildOdArchive(kind,bodyXml){
 const mime=kind==='presentation'?'application/vnd.oasis.opendocument.presentation':'application/vnd.oasis.opendocument.spreadsheet'
 const zip=new JSZip()
 zip.file('mimetype',mime,{compression:'STORE'})
 zip.file('META-INF/manifest.xml',`<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="${mime}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>`)
 const styles=kind==='presentation'
  ?`<?xml version="1.0" encoding="UTF-8"?><office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.3"><office:styles><style:style style:name="dp1" style:family="drawing-page"><style:drawing-page-properties draw:background-size="border" draw:fill="solid" draw:fill-color="#ffffff"/></style:style><style:style style:name="gr1" style:family="graphic"><style:graphic-properties draw:stroke="none" draw:fill="none" fo:padding-top="0.1cm" fo:padding-bottom="0.1cm" fo:padding-left="0.15cm" fo:padding-right="0.15cm"/></style:style><style:style style:name="Title" style:family="paragraph"><style:text-properties fo:font-size="24pt" fo:font-weight="bold" fo:color="#0f172a"/></style:style><style:style style:name="Body" style:family="paragraph"><style:text-properties fo:font-size="14pt" fo:color="#334155"/></style:style></office:styles><office:automatic-styles><style:page-layout style:name="PM1"><style:page-layout-properties fo:page-width="25.4cm" fo:page-height="19.05cm" style:print-orientation="landscape" fo:margin-top="0cm" fo:margin-bottom="0cm" fo:margin-left="0cm" fo:margin-right="0cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Default" style:page-layout-name="PM1" draw:style-name="dp1"><draw:layer-set><draw:layer draw:name="layout"/><draw:layer draw:name="background"/><draw:layer draw:name="backgroundobjects"/><draw:layer draw:name="controls"/><draw:layer draw:name="measurelines"/></draw:layer-set></style:master-page></office:master-styles></office:document-styles>`
  :`<?xml version="1.0" encoding="UTF-8"?><office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.3"><office:styles/></office:document-styles>`
 zip.file('styles.xml',styles)
 const content=`<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:presentation="urn:oasis:names:tc:opendocument:xmlns:presentation:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.3"><office:automatic-styles><style:style style:name="dp1" style:family="drawing-page"><style:drawing-page-properties draw:background-size="border" draw:fill="solid" draw:fill-color="#ffffff"/></style:style><style:style style:name="gr1" style:family="graphic"><style:graphic-properties draw:stroke="none" draw:fill="none" fo:padding-top="0.1cm" fo:padding-bottom="0.1cm" fo:padding-left="0.15cm" fo:padding-right="0.15cm"/></style:style><style:style style:name="Title" style:family="paragraph"><style:text-properties fo:font-size="24pt" fo:font-weight="bold" fo:color="#0f172a"/></style:style><style:style style:name="Body" style:family="paragraph"><style:text-properties fo:font-size="14pt" fo:color="#334155"/></style:style></office:automatic-styles><office:body><office:${kind}>${bodyXml}</office:${kind}></office:body></office:document-content>`
 zip.file('content.xml',content)
 return await zip.generateAsync({type:'blob',mimeType:mime})
}
function slidesToOdpXml(slides){
 return slides.slice(0,24).map((slide,i)=>{
  const title=slide.title||`Slide ${i+1}`
  const body=(slide.lines||[]).filter(Boolean).slice(0,10).map(l=>`<text:p text:style-name="Body">${odEsc(l)}</text:p>`).join('')
  return `<draw:page draw:name="page${i+1}" draw:style-name="dp1" draw:master-page-name="Default"><draw:frame draw:layer="layout" draw:style-name="gr1" presentation:style-name="gr1" svg:x="1.5cm" svg:y="1.2cm" svg:width="22.4cm" svg:height="2.6cm"><draw:text-box><text:p text:style-name="Title">${odEsc(title)}</text:p></draw:text-box></draw:frame><draw:frame draw:layer="layout" draw:style-name="gr1" presentation:style-name="gr1" svg:x="1.5cm" svg:y="4.2cm" svg:width="22.4cm" svg:height="13.2cm"><draw:text-box>${body||'<text:p text:style-name="Body"/>'}</draw:text-box></draw:frame></draw:page>`
 }).join('')
}
async function readOdpSlides(file){
 const zip=await JSZip.loadAsync(file)
 const entry=zip.file('content.xml')
 check(entry,'Missing content.xml in ODP file.')
 const xml=new DOMParser().parseFromString(await entry.async('string'),'application/xml')
 check(!xml.querySelector('parsererror'),'Invalid ODP content.xml.')
 const pages=[...xml.querySelectorAll('page')]
 const list=pages.length?pages:[xml.documentElement]
 return list.map((p,i)=>{
  const texts=[...p.querySelectorAll('h,p')].map(n=>(n.textContent||'').trim()).filter(Boolean)
  return {index:i+1,lines:texts}
 }).filter(s=>s.lines.length)
}
async function readOdsRows(file){
 const zip=await JSZip.loadAsync(file)
 const entry=zip.file('content.xml')
 check(entry,'Missing content.xml in ODS file.')
 const xml=new DOMParser().parseFromString(await entry.async('string'),'application/xml')
 check(!xml.querySelector('parsererror'),'Invalid ODS content.xml.')
 const table=xml.querySelector('table')
 check(table,'No spreadsheet table found in ODS file.')
 const rows=[]
 for(const tr of table.querySelectorAll('table-row')){
  const cells=[]
  for(const tc of tr.querySelectorAll('table-cell')){
   const rep=Math.min(Number(tc.getAttribute('table:number-columns-repeated')||1)||1,128)
   const val=tc.getAttribute('office:value')||[...tc.querySelectorAll('p')].map(p=>p.textContent||'').join('\n').trim()
   for(let k=0;k<rep;k++)cells.push(val)
  }
  while(cells.length&&!cells[cells.length-1])cells.pop()
  if(cells.some(c=>c!==''))rows.push(cells)
 }
 return rows
}
function rowsToOdsXml(rows,name='Sheet1'){
 const body=rows.map(r=>`<table:table-row>${r.map(v=>{
  const s=String(v??'').trim()
  const num=s!==''&&!Number.isNaN(Number(s))&&Number.isFinite(Number(s))
  return num?`<table:table-cell office:value-type="float" office:value="${odEsc(s)}"><text:p>${odEsc(s)}</text:p></table:table-cell>`:`<table:table-cell office:value-type="string"><text:p>${odEsc(s)}</text:p></table:table-cell>`
 }).join('')}</table:table-row>`).join('')
 return `<table:table table:name="${odEsc(name)}">${body}</table:table>`
}

add('docx2odp','Word to ODP','Turn a Word (.docx) document into an OpenDocument (.odp) presentation with editable slides.',[],async(o,[f])=>{
 const zip=await JSZip.loadAsync(f)
 const docEntry=zip.file('word/document.xml')
 check(docEntry,'Missing word/document.xml in DOCX file.')
 const xml=new DOMParser().parseFromString(await docEntry.async('string'),'application/xml')
 const paras=[...xml.querySelectorAll('p')].map(p=>{
  const text=[...p.querySelectorAll('t')].map(t=>t.textContent||'').join('').trim()
  const pStyle=p.querySelector('pStyle')?.getAttribute('w:val')||''
  return {text,heading:/Heading|Title/i.test(pStyle)}
 }).filter(x=>x.text)
 check(paras.length,'No readable paragraphs found in this Word file.')
 const slides=[];let cur=null
 for(const p of paras){
  if(p.heading||!cur||cur.lines.length>=6){
   cur={title:p.heading?p.text:`Slide ${slides.length+1}`,lines:p.heading?[]:[p.text]}
   slides.push(cur)
  }else cur.lines.push(p.text)
 }
 return await buildOdArchive('presentation',slidesToOdpXml(slides))
},'odp',{accept:['docx'],samples:['sample.docx'],action:'Convert to ODP'})

add('odp2docx','ODP to Word','Extract slides and text from an OpenDocument (.odp) presentation into an editable Word (.docx) file.',[],async(o,[f])=>{
 const slides=await readOdpSlides(f)
 check(slides.length,'No readable slide text found in this ODP file.')
 check(window.docx,'Word document builder is not available.')
 const {Document,Packer,Paragraph,HeadingLevel}=window.docx
 const children=[]
 for(const s of slides){
  children.push(new Paragraph({text:s.lines[0]||`Slide ${s.index}`,heading:HeadingLevel.HEADING_2}))
  for(const line of s.lines.slice(1))children.push(new Paragraph({text:line}))
 }
 const doc=new Document({sections:[{children}]})
 return await Packer.toBlob(doc)
},'docx',{accept:['odp'],samples:['sample.odp'],action:'Convert to Word'})

add('odp2txt','ODP to Text','Extract clean plain text slide by slide from an OpenDocument (.odp) presentation.',[],async(o,[f])=>{
 const slides=await readOdpSlides(f)
 check(slides.length,'No readable slide text found in this ODP file.')
 return slides.map(s=>`Slide ${s.index}\n${s.lines.join('\n')}`).join('\n\n')
},'txt',{accept:['odp'],samples:['sample.odp'],action:'Extract text'})

add('txt2odp','Outline to ODP','Build an OpenDocument (.odp) slide deck from a plain-text or Markdown outline.',[],async(o,[f])=>{
 const raw=await f.text()
 const allLines=raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
 check(allLines.length,'No text lines found to build slides.')
 const slides=[];let cur=null
 for(const l of allLines){
  const isH=/^#{1,3}\s+/.test(l)
  const clean=l.replace(/^#{1,3}\s+/,'').replace(/^[-*]\s+/,'• ')
  if(isH||!cur||cur.lines.length>=6){
   cur={title:isH?clean:`Slide ${slides.length+1}`,lines:isH?[]:[clean]}
   slides.push(cur)
  }else cur.lines.push(clean)
 }
 return await buildOdArchive('presentation',slidesToOdpXml(slides))
},'odp',{accept:['txt','md'],samples:['sample.txt'],action:'Create ODP'})

add('ods2csv','ODS to CSV','Export an OpenDocument (.ods) spreadsheet into a clean comma-separated (.csv) file.',[],async(o,[f])=>{
 const rows=await readOdsRows(f)
 check(rows.length,'No rows found in this ODS spreadsheet.')
 const esc=v=>{const s=String(v??'');return /[",\r\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s}
 return rows.map(r=>r.map(esc).join(',')).join('\n')
},'csv',{accept:['ods'],samples:['sample.ods'],action:'Convert to CSV'})

add('csv2ods','CSV to ODS','Convert a CSV spreadsheet into an editable OpenDocument (.ods) workbook.',[],async(o,[f],h)=>{
 const rows=h.readCSV(await f.text())
 check(rows.length,'No rows found in this CSV file.')
 return await buildOdArchive('spreadsheet',rowsToOdsXml(rows,'Sheet1'))
},'ods',{accept:['csv'],samples:['sample.csv'],action:'Convert to ODS'})

add('ods2json','ODS to JSON','Convert an OpenDocument (.ods) spreadsheet into structured JSON rows keyed by header.',[],async(o,[f])=>{
 const rows=await readOdsRows(f)
 check(rows.length,'No rows found in this ODS spreadsheet.')
 const headers=rows[0].map((h,i)=>h||`col_${i+1}`)
 const out=rows.slice(1).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])))
 return json(out)
},'json',{accept:['ods'],samples:['sample.ods'],action:'Convert to JSON'})

add('json2ods','JSON to ODS','Convert a JSON array of objects into an OpenDocument (.ods) spreadsheet.',[],async(o,[f])=>{
 const parsed=JSON.parse(await f.text())
 const arr=Array.isArray(parsed)?parsed:[parsed]
 check(arr.length&&typeof arr[0]==='object','Expected a JSON array of objects.')
 const headers=[...new Set(arr.flatMap(item=>item&&typeof item==='object'?Object.keys(item):[]))]
 check(headers.length,'No columns found in JSON data.')
 const rows=[headers,...arr.map(item=>headers.map(k=>item?.[k]??''))]
 return await buildOdArchive('spreadsheet',rowsToOdsXml(rows,'Data'))
},'ods',{accept:['json'],samples:['sample.json'],action:'Convert to ODS'})
