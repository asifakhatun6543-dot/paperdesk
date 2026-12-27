// Shared by the interactive footer and the generated HTML fallback.
export const comparisons=[
 ['ilovepdf-alternative','iLovePDF alternative','iLovePDF का विकल्प'],
 ['smallpdf-alternative','Smallpdf alternative','Smallpdf का विकल्प'],
 ['local-vs-cloud-tool-matrix','Local vs cloud tool matrix','लोकल और क्लाउड टूल तालिका'],
 ['pdfwithlove-vs-cloud-tools','PDFWITHLOVE vs cloud tools','PDFWITHLOVE और क्लाउड टूल']
]
export const resources=[
 ['/guides/','How-to guides','उपयोग गाइड'],
 ...comparisons.map(([slug,...labels])=>['/'+slug+'/',...labels]),
 ['/llms.txt','llms.txt'],['/llms-full.txt','llms-full.txt'],
 ['https://www.google.com/preferences/favorites?q=pdfwithlove.in','Add to Google Favorites','Google Favorites में जोड़ें']
]
export function resourceLinks(label=en=>en,base=''){
 return resources.map(([path,en,hi])=>{
  const external=path.startsWith('https:')
  return '<a href="'+(external?'':base)+path+'"'+(external?' target="_blank" rel="noopener noreferrer"':'')+'>'+label(en,hi||en)+(external?' ↗':'')+'</a>'
 }).join('')
}
