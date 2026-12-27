import {comparisons} from '../dist/resources.js'
// Keep each guide tied to real tool IDs. The first link is the starting point.
export const chapters=[
 ['edit','Edit & sign PDFs',[
  ['How do I edit an image-only PDF?', 'Open your scan in PDF Editor. Wait for automatic English text recognition to finish.|Select the detected line. If a word is missing, use Select area to draw around it.|Apply the edit, download a copy and check the surrounding text at high zoom.', 'pdfedit searchpdf'],
  ['How can I edit PDF text without retyping the page?', 'Try selecting a word in the PDF viewer. If you can copy it, open the PDF editor and click the line that needs fixing. If the whole page behaves like a picture, wait for the English scan to finish. After editing, zoom in and check both ends of the line.', 'pdfedit pdfview ocr'],
  ['How do I fill in a form and add my signature?', 'For a form with empty lines, position your first answer just above the printed rule. Match the size to a nearby label before filling the remaining fields. Add your signature last, download the result and open it again to check the placement. Keep an unsigned copy for future use.', 'addtext pdfedit stamp'],
  ['What is the easiest way to review a draft?', 'When several people review an article, agree on one meaning for each mark. For example, highlight a passage that needs a source and cross out a sentence that repeats an earlier point. Put the suggested replacement in a comment so the writer can see the reasoning.', 'highlight strike sticky notes'],
  ['How do I spot changes between two PDF versions?', 'Start with two copies of the same report and check that the text can be selected in both. Run the comparison, then review the changed lines alongside the originals. A line break can look like a change. Check illustrations, fonts and page layout visually as a separate step.', 'compare pdftxt fonts']
 ]],
 ['pages','Merge, split & print',[
  ['How do I merge PDFs in the right order?', 'For a job application, put the cover letter first, followed by the résumé and certificates. If one certificate is part of a longer document, save only the relevant page first. Check the boundary between each pair of files before committing to the final page order.', 'merge extract order'],
  ['How do I split a scanned book into readable pages?', 'Look at the first few pages before choosing a split. A photograph of an open book has two printed pages in one image. A stack of single pages needs a page range instead. Rotate sideways scans first and check that the new inner margins leave the text intact.', 'rotate cut split'],
  ['How can I combine separate front and back scans?', 'Number three test sheets with a pencil and scan each side in a separate batch. The second batch sometimes starts with the last sheet. If it does, reverse that batch before alternating the files. Keep blank backs in place until each front is paired with the correct back.', 'reverse alternate trimblank'],
  ['How do I print a long report on fewer sheets?', 'Try two pages per sheet on one chapter and print a single proof. A four-page arrangement works well for large slides but can make footnotes difficult to read. Check that the selected paper size matches your printer and turn off any extra page reduction in the print dialog.', 'nup resize graypdf']
 ]],
 ['size','File size & sharing',[
  ['How can I keep text searchable while reducing PDF size?', 'Try Optimize PDF first to preserve selectable text.|Download the result and search for a phrase from the original file.|If you still need a smaller file, compare it with Compress PDF. Check whether your links and selectable text survived before you use that copy.', 'compact compress pdfview'],
  ['Can I compress a PDF under 100 KB or 200 KB?', 'Check the exact upload limit on the website accepting your file. For a text document, try optimization first. A scan with photographs usually needs stronger compression. For limits such as 300 KB, 400 KB, 500 KB or 1 MB, inspect small print at actual size. Some documents cannot reach the target legibly.', 'compact compress delete'],
  ['How do I prepare a PDF for someone else to read?', 'Start with a copy and look for empty pages, old review notes and missing sections. Once the order is final, add page numbers so the reader can refer to a specific passage. For a long manual, add a bookmark at each chapter and test the destinations in a PDF viewer.', 'pagenum tabs header'],
  ['How do I check what is inside a PDF before sharing?', 'A visible page can have attachments and clickable links. Inspect the document and open the links report to review their destinations. If the recipient only needs the main document, remove unwanted attachments from a copy. Run the inspection again and review the actual page contents separately.', 'audit links detach unlink'],
  ['How do I remove old author information?', 'A file name change leaves the document properties untouched. Check the title and author fields, especially if the document started from a shared template. Clear old properties in the source or the exported PDF as appropriate. Check the cover, headers, footers and comments for visible names too.', 'wipe officeprops metadata']
 ]],
 ['scan','Scan text & OCR',[
  ['How do I scan several pages with my phone camera?', 'Open Scan to PDF and choose Open camera. Allow camera access or choose photos from your device.|Take a photo, check all four corners and tap Use photo. Repeat for each page.|Move or rotate pages in the preview. Choose A4, Letter or Original ratio, then Create PDF. Check the saved file before closing the tab.', 'scanpdf imgpdf searchpdf'],
  ['How can I copy text from a photo?', 'Place the page flat and fill the camera frame with the printed area. Move the light to one side to avoid glare. Open the image in Scan to text and let recognition finish. Compare names and amounts with the photo before you paste the result into your notes.', 'ocr scan textclean'],
  ['How do I make a scanned PDF searchable?', 'Use a searchable PDF when the original layout matters. The text layer lets you find a phrase while you read the pictured page. Try searching for a short, distinctive word near the top and another near the bottom. Split files longer than 15 pages into smaller groups before scanning.', 'searchpdf split merge'],
  ['Why does scanning take longer on my phone?', 'Large camera photos take more memory to decode. Crop out the desk around the document and turn the text upright. Test one image before resizing the rest. If the smallest numbers are already hard to read, keep the original resolution. A sharp photo saves more time than repeated scans of a blurry one.', 'imgmeta imgturn imgsize'],
  ['How do I get numbers from a scanned table into Excel?', 'First try copying a number in the PDF. If you can select it, try table extraction directly. For a photo, make a searchable copy and check the detected columns. Compare the first and last row with the original and verify decimal points, minus signs and leading zeros by hand.', 'pdfxls searchpdf sheetedit']
 ]],
 ['images','Image tools',[
  ['How do I turn JPG or PNG photos into one PDF?', 'Take photos with Scan to PDF or collect pictures from your gallery. Check the orientation of each page. If you have dozens of similar pictures, a contact sheet helps you find duplicates quickly. Choose the final images, convert them to PDF and make sure each photograph appears on the intended page.', 'scanpdf imgpdf contact batch'],
  ['How can I resize an image for an application form?', 'Read both limits on the form. A request for 600 by 800 pixels describes a portrait shape, while 100 KB describes the file size. Crop to the right shape first, keeping the subject centered. Resize the result, then compress the image only if it is still too large.', 'imgcrop imgsize jpgsmall'],
  ['Should I save an image as JPG, PNG or WebP?', 'For a screenshot with small lettering, zoom in and inspect the edges after conversion. PNG is often a good fit for diagrams. Try JPG for a photo or WebP when the destination accepts it. For a transparent logo going into a JPG, choose the background color first.', 'imgformat bg imgdiff'],
  ['How do I save a picture from a PDF?', 'To reuse one photograph from your own report, extract the embedded pictures and look through the results. If you need the chart title, labels and caption together, export the whole page as an image. Check the dimensions of the saved picture before placing it in a presentation.', 'pdfimgs pdfpics imgmeta']
 ]],
 ['office','Word, Excel & PowerPoint',[
  ['How do I change text in a Word table?', 'Open a DOCX in Word Editor and select the cell text.|Edit the words and check that the new text still fits the column.|Download the document. Reopen it in Word to check fonts and page breaks before sending it.', 'docedit docxview docx2pdf'],
  ['How do I convert a PDF to an editable Word file?', 'Choose editable paragraphs when you want to rewrite the content. If the exact page appearance matters more, use the page image option. Look at headings and column breaks in the Word editor. For scanned pages, try recognizing the text before you start rebuilding the document.', 'pdfdoc docedit docx2pdf'],
  ['How do I prepare a set of letters from a spreadsheet?', 'Create one sample letter and prepare a CSV with a header row. Test the template with two rows, including the longest name or address. Check spaces around the inserted fields and the line breaks in the greeting. Review the output before using the rest of the list.', 'docletter xlscsv docfind'],
  ['How can I turn PowerPoint slides into a handout?', 'Decide whether readers need to see the slide design or take notes beside the text. Export designed slides as a PDF. For an editable handout, use Word and inspect any presenter notes included in the result. Make a copy of the original deck before removing private notes.', 'pptx2pdf pptword pptclear'],
  ['How do I clean a spreadsheet before converting it to PDF?', 'Keep a separate working copy of the workbook. Check for repeated headers, extra spaces and rows that look identical. Two payments with the same amount might still be separate entries. Compare the row count and the total after cleanup, then check the PDF preview for clipped columns.', 'clean dedup sheetedit xlsx2pdf']
 ]],
 ['study','Study & planning',[
  ['How can I make a revision plan from class notes?', 'List the chapters you still need to revise and divide long topics into smaller questions. Put the harder questions earlier in the week so there is time to review them again. Turn tricky definitions into flashcards, then use a short practice test to decide what needs another session.', 'plan cards exam'],
  ['How can I shorten an essay without losing the argument?', 'Record the word count before you edit. Look for repeated phrases and read one paragraph at a time. If two sentences make the same point, keep the more precise example. Check the assignment rules for references and headings, then count the final draft again before submission.', 'count freq references'],
  ['How do I check my progress during a semester?', 'Write down each marked assignment and its share of the final grade. Make sure the weights reflect your syllabus, then calculate the result. Check attendance separately using completed classes and your own target. Make a checklist of the next deadlines so you can update the calculation after each one.', 'average attendance checklist'],
  ['How do I organize a group project after a meeting?', 'Give each task a short description, one owner and a deadline. Track those decisions in a sheet that the group can review. For the next meeting, filter the list by owner and sort it by date. Keep any open questions separate from the work that has already been assigned.', 'minutes filter sort']
 ]],
 ['more','QR, web & media',[
  ['How do I create a QR code for a printed poster?', 'Open the final destination on a phone before making the code. Use a vector file if the poster will be enlarged. Leave clear space around the square and scan a printed sample from the distance you expect people to stand. Check the complete address before publishing the poster.', 'qrcode qrsvg qrscan'],
  ['How do I convert JSON data into spreadsheet rows?', 'Start with a small set of sample records. Validate the JSON, expand the indentation and check whether each record uses the same field names. For a simple array of objects, convert to CSV and open the result in a spreadsheet. Inspect commas and quotation marks in long text fields.', 'jsoncheck jsonformat jsoncsv csvxls'],
  ['How do I turn a local HTML document into a PDF?', 'Open the saved HTML file and decide which parts you need. For a printable copy, review the headings, tables and embedded images after export. If you want to rewrite an article, start with Word or extract the plain text. Keep the original HTML so you can revisit its links.', 'htmlpdf htmlword htmltext'],
  ['How do I prepare a short video for a presentation?', 'Watch the clip once and note where the useful part starts and ends. Trim a copy and check that your presentation software accepts WebM. If you only need a still image, pause at a sharp frame and export it. A silent copy can work well when you plan to speak over the demonstration.', 'clip frame mute']
 ]]
]

export const chapterByTool=new Map()
for(const [slug,label,entries] of chapters){
 for(const [,,ids] of entries){
  for(const id of ids.split(' ')){
   if(!chapterByTool.has(id))chapterByTool.set(id,{slug,label})
  }
 }
}

const glyphs=[
 'M4 20l4-1L20 7l-3-3L5 16z M14 7l3 3M13 20h7',
 'M5 3h11v14H5z M9 21h11V7',
 'M4 4l6 6m0-5v5H5m15 10l-6-6m0 5v-5h5',
 'M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M3 12h18M8 8h8M8 16h8',
 'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4M16 8h.01',
 'M5 3h10l4 4v14H5zM14 3v6h5M9 12h6M9 16h6',
 'M2 9l10-5 10 5-10 5z M6 11v5q6 6 12 0v-5M22 9v7',
 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4M14 21h.01'
]
const glyph=path=>`<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`
const book=`<svg class="guideBook" viewBox="0 0 400 250" fill="none" aria-hidden="true">
<defs>
 <linearGradient id="leaf"><stop stop-color="#fff"/><stop offset=".75" stop-color="#f4f7ff"/><stop offset="1" stop-color="#d9e4ff"/></linearGradient>
 <linearGradient id="leaf2"><stop stop-color="#cedcff"/><stop offset=".28" stop-color="#f5f8ff"/><stop offset="1" stop-color="white"/></linearGradient>
</defs>
<circle cx="202" cy="125" r="112" fill="#7592ff" opacity=".15"/>
<ellipse cx="199" cy="126" rx="195" ry="79" transform="rotate(-15 199 126)" stroke="#91aaf9" stroke-dasharray="4 7"/>
<g transform="rotate(-7 195 128)">
<path d="M54 77Q128 54 196 88Q255 53 336 77L349 202Q263 185 211 218Q197 225 183 218Q136 188 42 202Z" fill="#214ed6"/>
<path d="M59 68Q132 53 196 84Q260 48 331 68L340 191Q250 176 196 213Q134 180 51 191Z" fill="#acbffd"/>
<path d="M70 55Q141 38 196 79V204Q130 165 59 181Z" fill="url(#leaf)"/>
<path d="M196 79Q248 38 320 55L332 181Q255 163 196 204Z" fill="url(#leaf2)"/>
<path d="M94 84q30-5 67 8M92 119q39-5 75 11M90 136q40-5 76 11M89 153q27-3 49 3M225 127q31-18 76-16M225 145q35-17 78-16M225 162q20-11 50-15" stroke="#b4c6f7" stroke-width="6" stroke-linecap="round"/>
<path d="M94 84q30-5 67 8" stroke="#305bdb" stroke-width="10" stroke-linecap="round"/>
<path d="M265 53q12-3 27-2l5 52-15-9-13 12Z" fill="#f5575a"/>
<circle cx="317" cy="164" r="32" fill="#1e5aff" stroke="#eff3ff" stroke-width="6"/>
<path d="m305 164 8 8 16-18" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
<path d="m62 36 5 13 13 5-13 5-5 13-5-13-13-5 13-5zM335 18l4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" fill="#ffaf40"/></svg>`

export function howToPage(tools,searchMeta,esc){
 const lookup=new Map(tools.map(t=>[t.id,t]))
 const count=chapters.reduce((sum,c)=>sum+c[2].length,0)
 const item=id=>{
  const tool=lookup.get(id)
  if(!tool)throw Error('Unknown guide destination '+id)
  return `<a href="/tools/${id}/" title="${esc(searchMeta(tool).summary)}">${esc(tool.title)} ↗</a>`
 }
 const topic=([slug,title])=>`<a href="#${slug}">${esc(title)}</a>`
 function question([q,a,ids]){
  const steps=a.split('|')
  const text=steps.length>1?'<ol>'+steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'<p>'+esc(a)+'</p>'
  return `<details><summary>${esc(q)}</summary><div class="guideAnswer">${text}<div>${ids.split(' ').map(item).join('')}</div></div></details>`
 }
 const section=([slug,title,entries],i)=>`<section id="${slug}" class="guideCard"><h2><span class="topicIcon tone${i}">${glyph(glyphs[i])}</span>${esc(title)}</h2>
  ${entries.map(question).join('')}</section>`
 return `<main class="howHub">
 <nav class="crumbtrail" aria-label="Breadcrumb"><a href="/">PDFWITHLOVE</a> / How-to guides</nav>
 <div class="resourceHero howIntro"><div><div class="guideKicker">${count} guides · ${chapters.length} topics</div>
 <h1>How-to guides</h1>
 <p>Find the steps for editing a PDF, scanning a page or converting a file. Open the right tool as you go.</p>
 <label class="guideSearch" hidden>${glyph('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6')}<input type="search" id="guideSearch" aria-label="Search guides" placeholder="Search guides, e.g. PDF to Word"></label></div>${book}</div>
 <nav class="guideTopics" aria-label="Guide topics">${chapters.map(topic).join('')}</nav>
 <div class="guideStatus" hidden><span role="status"></span><button type="button">Clear search</button></div>
 <div class="guideGrid">${chapters.map(section).join('\n')}</div>
 <nav class="exploreGuides" aria-label="Tool comparisons"><h2>Which tool should I use?</h2>${comparisons.map(([slug,title])=>`<a href="/${slug}/">${esc(title)} →</a>`).join('')}</nav></main>`
}
