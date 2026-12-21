import {pages,questions} from './pages.mjs'
const contact='pdfwithlove@gmail.com'
const emails={bug:['Report a bug','Bug report'],private:['Contact privately','Privacy or security'],help:['Email support','Support request']}
const email=k=>`<a class="readNext" href="mailto:${contact}?subject=${encodeURIComponent(emails[k][1])}">${emails[k][0]} ↗</a>`
export function article(id,tools,esc){
 const [category,title,lead,alt,parts,related]=pages[id]
 const faq=id==='faq',support=id==='contact-us'
 function link(key){
  if(emails[key])return email(key)
  const dest=pages[key],tool=tools.find(t=>t.id===key)
  if(!dest&&!tool)throw Error('Unknown destination '+key)
  return `<a class="readNext" href="/${dest?'':'tools/'}${key}/">${esc(dest?dest[1]:tool.title)} <span aria-hidden="true">↗</span></a>`
 }
 const chapters=faq?Object.entries(questions):parts
 const nav=chapters.map(([h],i)=>`<a href="#part-${i+1}">${esc(h)}</a>`).join('')
 const content=chapters.map(([h,body,key],i)=>`<section id="part-${i+1}" class="chapter${faq?' questions':''}">
 <span class="indexNo">0${i+1}</span><div><h2>${esc(h)}</h2>${faq?body.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join(''):`<p>${esc(body)}</p>${key?link(key):''}`}</div></section>`).join('')
 const callout=support?`<a class="mailLink" href="mailto:${contact}">${contact} ↗</a>`:category==='Legal'?'<small>Updated 21 December 2026</small>':`<a class="readNext" href="#part-1">${faq?'Browse answers':'Start reading'} ↓</a>`
 return `<main lang="en" class="infoPage">
 <div class="storyHead"><div class="storyTitle"><div class="eyebrow"><a href="/">PDFWITHLOVE</a> <span>/</span> ${category}</div>
 <h1>${esc(title)}</h1><p>${esc(lead)}</p>${callout}</div>
 <figure><img src="/dist/photos/${id}.jpg" alt="${esc(alt)}" width="880" height="740" fetchpriority="high"><span class="pageSeal" aria-hidden="true"><img src="/dist/mark.svg" width="28" height="28" alt=""> PDFWITHLOVE</span></figure></div>
 <div class="storyBody"><nav aria-label="On this page"><strong>On this page</strong>${nav}</nav>
 <div class="chapters">${content}
${id==='privacy-policy'?'<p class="sources">Hosting information · <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages">GitHub Pages</a> · <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy statement</a></p>':''}
 <div class="further">${related.map(link).join('')}</div></div></div></main>`
}
