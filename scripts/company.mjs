// Company pages share the site navigation, theme and article layout.
export const company={blog:'Blog',press:'Press'}
export function companyPages({output,base,shell,trail,count}){
 const pages={
  blog:['PDFWITHLOVE Blog – Practical PDF and Media Tips','Learn how to make clearer phone scans, meet a PDF upload limit and clean up a photo or a video in your browser.',
  `<div class="resourceHero"><div class="guideKicker">PDFWITHLOVE Blog</div><h1>Better files, step by step</h1><p>Short, practical reads for the moments between opening a file and sending the finished copy.</p></div>
  <nav class="guideTopics" aria-label="Blog articles"><a href="#scan">Phone scans</a><a href="#size">Smaller PDFs</a><a href="#media">Media cleanup</a></nav>
  <section id="scan" class="guideCard"><small>Scanning · Camera</small><h2>How to get a sharper scan with your phone</h2>
  <p>Before pressing the shutter, check the smallest line of print. If you cannot read a page number, move closer or tap to focus. Keep the phone parallel to the paper so the top edge stays as wide as the bottom.</p>
  <p>Use light from the side to reduce glare. Select Color for diagrams and stamps. Black and white can help with dark printed letters, but it can also erase faint handwriting. Check the thumbnails and rotate any sideways pages before saving.</p>
  <a href="/tools/scanpdf/">Scan pages to PDF →</a></section>
  <section id="size" class="guideCard"><small>PDF · Compression</small><h2>A 500 KB upload limit and a 2 MB application</h2>
  <p>Keep a copy of the original. If your application has fields or links, try Optimize PDF first and check the resulting size. If most of the space comes from scanned pages, choose a 500 KB target in Compress PDF.</p>
  <p>Read the actual output size before submitting. A target is an estimate. Zoom in on the smallest figures, search for a word and try the links. An image-only copy can lose selectable text and interactive fields.</p>
  <a href="/tools/compact/">Optimize PDF →</a><a href="/tools/compress/">Compress PDF →</a></section>
  <section id="media" class="guideCard"><small>Media · Editing</small><h2>Cleaning up your own logo after a rebrand</h2>
  <p>If you have the original project, hide the old logo layer and export again. For a flattened copy, mark the logo closely, including the outer edge of its shadow. Smaller selections leave more of the surrounding texture to work with.</p>
  <p>Compare the preview with the original. For video, check a few moments where the background changes. A fixed selection works best when the logo stays in one place. A moving subject behind it can leave visible artifacts.</p>
  <a href="/tools/photo-watermark-remover/">Photo watermark remover →</a><a href="/tools/video-watermark-remover/">Video watermark remover →</a></section>`],
  press:['PDFWITHLOVE Press – Facts, Logo and Media Contact','Find a short introduction to PDFWITHLOVE, its browser tools, a downloadable brand mark and a contact for press enquiries.',
  `<div class="resourceHero"><div class="guideKicker">PDFWITHLOVE</div><h1>Press room</h1><p>Product facts, a logo and a direct contact for journalists and creators.</p><a href="mailto:pdfwithlove@gmail.com?subject=Press%20enquiry">Contact the team →</a></div>
  <section class="guideCard"><small>About the product</small><h2>PDFWITHLOVE at a glance</h2>
  <p>PDFWITHLOVE is a free collection of ${count} browser tools for documents, photos, media and everyday tasks. People can edit PDFs, convert Office files, scan paper with a camera and create downloadable copies without signing up.</p>
  <p>Tools process selected files on the user’s device. The website uses the network to load resources and handle features such as ratings. Browser support and device memory can affect which files work.</p>
  <a href="/tools/">Browse all tools →</a><a href="/privacy-policy/">Privacy policy →</a></section>
  <div class="guideGrid"><section class="guideCard"><img width="62" height="62" src="/dist/mark.svg" alt="PDFWITHLOVE app icon"><h2>Brand mark</h2><p>Write the name as PDFWITHLOVE. Keep the icon’s proportions and colors intact.</p><a href="/dist/mark.svg" download="PDFWITHLOVE.svg">Download logo (SVG) ↓</a></section>
  <section class="guideCard"><small>Media enquiries</small><h2>Get in touch</h2><p>For an interview, a product question or a correction, include your publication, topic and deadline.</p><a href="mailto:pdfwithlove@gmail.com">pdfwithlove@gmail.com</a></section></div>`]
 }
 for(const [slug,label] of Object.entries(company)){
  const [title,desc,body]=pages[slug],path='/'+slug+'/'
  const main=`<main class="howHub compareHub companyHub"><nav class="crumbtrail" aria-label="Breadcrumb"><a href="/">PDFWITHLOVE</a> / ${label}</nav>${body}<nav class="exploreGuides" aria-label="Explore PDFWITHLOVE"><a href="/about-us/">About us →</a><a href="/guides/">How-to guides →</a><a href="${slug==='blog'?'/press/':'/blog/'}">${slug==='blog'?'Press':'Blog'} →</a></nav></main>`
  output(slug+'/index.html',shell(title,desc,base+path,main,trail([label,path])+'<link rel="stylesheet" href="/dist/guides.css">'))
 }
}
