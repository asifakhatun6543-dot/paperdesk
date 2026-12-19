const fs=require('node:fs'),path=require('node:path')
let map={},mods=[],licenses=new Set()
function add(fn){
 if(fn in map)return map[fn]
 const id=mods.length;map[fn]=id;mods.push('')
 let code=fs.readFileSync(fn,'utf8');
 if(fn.endsWith('.json'))code='module.exports='+code
 else code=code.replace(/\brequire\(['"]([^'"\n]+)['"]\)/g,(raw,dep)=>{
 if(['package.json','fs','zlib','crypto','stream','lie','node:fs','node-expat'].includes(dep))return 'undefined'
 if(dep==='readable-stream')dep=require.resolve('jszip').replace('index.js','readable-stream-browser.js')
 const res=require.resolve(dep,{paths:[path.dirname(fn)]})
 if(!res.startsWith('/'))throw Error(res+' from '+fn)
 return 'getModule('+add(res)+')'
 }).replace(/^\/\/# sourceMappingURL=.*$/gm,'')
 let root=path.dirname(fn)
 while(root!=='/'&&!fs.existsSync(root+'/package.json'))root=path.dirname(root)
 if(root!=='/')licenses.add(root)
 mods[id]='function(module,exports,getModule){\n'+code+'\n}'
 return id
}
let pdf=add(require.resolve('pdf-lib')),zip=add(require.resolve('jszip')),xml=add(require.resolve('xml-js'))
fs.writeFileSync('dist/assets/documents.js','(()=>{const all=['+mods.join(',\n')+'],cache=[];function get(i){if(!cache[i]){const m=cache[i]={exports:{}};all[i].call(m.exports,m,m.exports,get)}return cache[i].exports}window.PDFLib=get('+pdf+');window.JSZip=get('+zip+');window.OXML=get('+xml+')})();')
for(const p of ['docx','pptxgenjs','pdfjs-dist','tesseract.js','tesseract.js-core'])licenses.add(process.env.NODE_PATH+'/'+p)
let txt=''
for(let dir of licenses){
 const config=JSON.parse(fs.readFileSync(dir+'/package.json','utf8'))
 const f=fs.readdirSync(dir).find(s=>s.toLowerCase().startsWith('license'))
 txt+=config.name+' '+config.version+'\n'+(f?fs.readFileSync(dir+'/'+f,'utf-8'):config.license)+'\n\n'
}
fs.writeFileSync('dist/assets/NOTICES.txt',txt)
