// Copy for the site's public information pages. Slugs are also used by the footer.
const legal='Legal',solutions='Solutions',company='Company'
export const pages={
 security:[legal,'Security','How to work with a document on your own device, check the result and share it safely.','Closed padlock on a computer keyboard',[
 ['Before you open a file','Use a device you trust. Check that the address starts with https://pdfwithlove.in/ before choosing a document. If the browser displays a connection warning, go back and try later. Never enter a document password on a warning page.'],
 ['Where the work happens','PDFWITHLOVE runs its document tools in the current browser tab. The site downloads the code, fonts and recognition data it needs. Selecting a local document does not send it to a PDFWITHLOVE conversion server. The video downloader sends supported social links to our Render service. Your device combines the tracks. Other links are read directly by your browser.'],
 ['Password protection','Protect PDF creates a copy with an opening password. Keep the original in a secure place and store your password separately. We do not hold a recovery copy. If you need to share the password, use a different channel from the one you used for the file.'],
 ['Check what is still visible','Cropping a page or placing a black shape over a number may leave the original data inside the document. Search results can miss text split between lines or drawn inside a picture. For sensitive redaction, use an approved redaction process and check the finished file independently.'],
 ['Report a problem privately','Email the support address with the tool name, browser version and a way to reproduce the issue using sample data. Leave out passwords and real records. If you discover a problem affecting someone else’s information, stop and contact us before sharing details elsewhere.']
 ],['privacy-policy','storage-policy','contact-us']],
 'privacy-policy':[legal,'Privacy policy','What happens to your documents, which information your browser saves and when another service receives a request.','Paper and clips on a light desktop',[
 ['Your documents','Choose a document to work on a local copy in your browser. We do not ask you to create an account or send your document to a PDFWITHLOVE conversion service. Your browser handles the preview and creates the download. Extensions, managed devices and synced folders may have their own data policies.'],
 ['Visits to this website','GitHub Pages hosts this site. When you load a page or an asset, your browser sends a web request. GitHub logs visitor IP addresses for security. Photos, fonts and editor resources used by these pages are served with the site.'],
 ['Preferences and history','Your theme, language, favorite tools and recent activity can be saved in this browser. History records a tool identifier, an action and a time. It does not store your document, filename or edited text. You can pause recording or clear the list from History.'],
 ['Links and messages','When you choose Download for YouTube, Instagram, Facebook, X, TikTok, Wikimedia Commons or Vimeo, our service at serverless-ou3r.onrender.com receives the public link and your network request. It checks the source and streams the thumbnail and selected tracks. Other video links contact the source directly. That host receives your network request and may have its own privacy policy. The downloader uses temporary browser memory. For some formats, your browser downloads Pyodide or FFmpeg from jsDelivr. That service receives the request for the software, including your IP address. The tool does not send your video or its link to jsDelivr. The streaming routes do not create saved video files or download history on our server. Hosting providers can keep operational logs. Your browser combines tracks and converts audio locally. Downloads you save remain on your device. External links take you to other services. Submitting a rating sends the tool name, stars, optional comment and a random per-tool browser ID to PDFWITHLOVE Ratings. Only the total count is public. We use private comments to improve the tools. Do not include personal details. The separate support form can prepare an email draft. When you press Send, your email address, message and any details you include reach our support mailbox. We use them to respond and investigate the issue.'],
 ['Your choices','You can use the tools without contacting us. Avoid sending files, identifiers or confidential information in a report. To ask about a message you previously sent or request its deletion, email us from the same address. We cannot access or clear local history on your device.']
 ],['storage-policy','security','contact-us']],
 'terms-and-conditions':[legal,'Terms & conditions','Please read these terms before editing, downloading or sharing a document with PDFWITHLOVE.','Two people reviewing paperwork together',[
 ['Using PDFWITHLOVE','The tools are free to use without a PDFWITHLOVE account. Use them only where you have permission to access and change the material. If your school, employer or organization has document handling rules, follow those rules first.'],
 ['Your files and rights','You retain your rights in the files you bring to the site. Check that you have permission to use any text, photos, signatures and videos you include. Only sign for yourself or with valid authorization. Do not misrepresent a changed document as an unaltered original.'],
 ['Acceptable use','Do not interfere with the service, attempt to access other people’s data or bypass access controls. The direct video tool is intended for files you are allowed to save. External services have their own terms and permissions.'],
 ['Review before relying on a result','Keep an original copy. Fonts may change, slides may reflow, recognition can misread characters and compression may remove interactive elements. Editing can affect a digital signature. Check the exported copy in its intended viewer before submitting it or signing it.'],
 ['Service changes and help','Tool behavior may change as browsers and file formats evolve. Availability and exact output are not guaranteed. Nothing here limits rights that cannot be excluded under applicable law. If a tool fails, tell us the steps and format using a non-sensitive example.']
 ],['security','privacy-policy','contact-us']],
 'storage-policy':[legal,'Storage policy','Find out what stays in the tab, what persists after you close it and how to clear it.','Rows of labeled archive drawers',[
 ['While a file is open','The editor uses browser memory for the working document, page previews and undo history. Large scans and presentations can require much more memory than the file size shown on disk. Save a copy before closing, reloading or switching tools.'],
 ['After you download','Your browser saves the result to the location you choose or to its default download folder. PDFWITHLOVE does not provide an online file archive. If your downloads folder syncs to another device, manage those copies in your sync provider’s settings.'],
 ['Local site data','The site uses local storage for language, theme, favorites, the activity recording preference and up to 200 recent actions. These can persist between visits. The browser may also cache static resources such as fonts, sample files and OCR language data.'],
 ['Clear a shared device','Open History and choose Clear history. Pause recording if you do not want more actions added. Clear site data for pdfwithlove.in in your browser to reset preferences and favorites too. Separately check your downloads, any exported support reports and email drafts.'],
 ['Support and hosting records','A rating is stored separately from your history. This browser keeps a random ID for each tool you rate. Clearing site data removes the ID but does not delete a submitted rating. Your next submission may then be counted separately. A support message is held in email. Contact us if you want help with a previous message. Clearing site data does not remove hosting logs, a sent email or files saved elsewhere.']
 ],['privacy-policy','faq','contact-us']],
 students:[solutions,'For students','Turn handwritten notes, lecture slides and assignments into a submission that fits the upload limit.','A student reading at a desk beside a laptop',[
 ['Build a single assignment','Photograph each sheet in good light with all four corners visible. Crop the desk out of the photos, then choose Images to PDF. Check the order against the question numbers before creating your file.','imgpdf'],
 ['Add the cover sheet','Choose the cover page and your assignment in Merge PDF. Move the cover to the top, then check the page after it. This is a good place to catch a missing first answer or a duplicate page.','merge'],
 ['Meet a portal limit','If the portal says “under 500 KB”, choose that preset in Compress PDF. Compare the reported byte count with the limit. Zoom in on fractions and small diagrams. If they become hard to read, try removing unneeded pages first.','compress'],
 ['Revise from your notes','Use Scan to text on a clear printed English page. Correct names and symbols against the original, then turn important definitions into question and answer pairs in Make flashcards. Handwriting may need manual transcription.','cards'],
 ['Check the final file','Open the downloaded copy, count the pages and check that your name and course are correct. Keep an editable original until the assignment is accepted.','pdfedit']
 ],['teachers','faq','contact-us']],
 teachers:[solutions,'For teachers','Prepare a worksheet, organize a slide deck and share a readable handout.','A quiet study desk with a notebook',[
 ['Adapt the lesson','Open a DOCX in Word editor. Select the instruction you want to revise, enter the new wording and press Enter. Save a class copy before preparing the next version.','docedit'],
 ['Update a presentation','Choose a slide, select the text you want to change and review the result in your presentation software. Check diagrams and tables before showing them in class.','pptedit'],
 ['Make a print version','For a short slide handout, convert the deck to PDF. Use Multiple pages per sheet to fit two or four pages on each sheet and check a test print.','nup'],
 ['Separate the answer key','Extract only the pages students need into a new PDF. Reopen the file and check the last page before distributing it.','extract'],
 ['Prepare a practice set','Start with Question and Answer columns in a CSV. Create the question paper and answer key, then review both before sending them to different groups.','exam']
 ],['students','office-teams','faq']],
 business:[solutions,'For business','Prepare a client proposal from a cover letter, supporting documents and a price sheet.','Colleagues reviewing an agreement at a desk',[
 ['Update the proposal','Start with a copy of your DOCX. Check customer names, quantities and dates. Select text inside a paragraph or table cell to make a correction and download the new draft.','docedit'],
 ['Prepare the price sheet','Recalculate your workbook in Excel first. Put the figures you need on the first sheet and review your PDF for cut-off columns and missing currency symbols.','xlsx2pdf'],
 ['Build the client copy','Merge the proposal and the supporting PDFs in the order a reader needs them. Check that internal notes and unrelated customer records are absent.','merge'],
 ['Choose the right size','Try lossless optimization first to preserve searchable text. If the file is still too large, check whether your recipient can accept a different delivery method before flattening it.','compact'],
 ['Share deliberately','Use your organization’s approved delivery process. If you protect a PDF with an opening password, keep a separate original and share the password through an appropriate second channel.','lock']
 ],['office-teams','security','contact-us']],
 'office-teams':[solutions,'For office teams','Build a meeting pack that colleagues can open, review and follow up on.','A team organizing a schedule on a laptop',[
 ['Start with one version','Keep an agreed master copy in your normal team folder. Use the editors to prepare individual changes. Download each revision with a clear date or version because PDFWITHLOVE does not sync edits between colleagues.','docedit'],
 ['Prepare slides','Review slide titles and speaker notes. Remove private notes from the distribution copy if appropriate and verify the result in your presentation application.','pptclear'],
 ['Combine the reading pack','Collect the agenda, previous minutes and reports. Merge the PDFs, then add bookmarks for longer sections so readers can jump directly to an item.','tabs'],
 ['Check revisions','Compare selectable PDF text across two versions. Review tables and charts visually as the difference report covers text, not every visual change.','compare'],
 ['Record follow-ups','Enter one owner, task and due date per line in Meeting action tracker. Save the spreadsheet and share it in the team’s existing workspace.','minutes']
 ],['business','storage-policy','faq']],
 'non-profits':[solutions,'For non-profit organizations','Get volunteer materials and grant applications ready while keeping personal records separate.','A volunteer working with a clipboard outdoors',[
 ['Plan the application','Make a checklist from the funder’s instructions. Give each supporting item a clear file name and track approvals outside the browser.','checklist'],
 ['Choose the public material','Extract the pages you are authorized to share from a report. Check every page for donor information, private addresses and photographs that require consent.','extract'],
 ['Organize volunteer resources','Combine the event schedule, directions and training notes in one PDF. Keep private contact sheets separate and send them only through an approved channel.','merge'],
 ['Prepare a smaller copy','For an upload portal, choose a size target and inspect the result. Make sure small captions, scanned letters and budget totals are legible at the intended reading size.','compress'],
 ['Keep an accessible original','Save an editable source and a searchable version where possible. An image-only PDF may be difficult to use with assistive technology. Check the recipient’s requirements before sending.','compact']
 ],['office-teams','privacy-policy','contact-us']],
 government:[solutions,'For government','Prepare public information documents and check copies against your department’s publication requirements.','Stone columns at the entrance of a civic building',[
 ['Check permission first','Use only materials your organization permits you to process here. Local processing alone does not establish approval for restricted, classified or personal records. Use an authorized internal system when required.','security'],
 ['Organize public documents','Work on a copy of approved public material. Assemble the notice and supporting pages in reading order, keeping official records and signed originals in the designated records system.','merge'],
 ['Review reference information','Check page numbers, printed dates and referenced annexures. A page inventory can help identify unusual page sizes and rotation before you print.','index'],
 ['Check accessibility and integrity','Review reading order, text selection, alternative text and links using your approved validation tools. Do not rely on image-only compression for accessible documents. An edit can invalidate an existing digital signature.','compact'],
 ['Publish through approved channels','Confirm the destination, version and retention rules. PDFWITHLOVE does not certify compliance, issue government documents or submit files to a portal on your behalf.','storage-policy']
 ],['security','privacy-policy','contact-us']],
 'about-us':[company,'About us','PDFWITHLOVE brings PDF, Word, PowerPoint, Excel and image tools together in one browser workspace.','People working together at a shared desk',[
 ['Why we made it','A single assignment can involve a photo, a Word file and a strict PDF size limit. We wanted a place where you could handle those steps without registering for a new account or installing a separate app.','students'],
 ['Try a tool first','Choose Try a sample to see how a tool works before opening your own file. In the editors, click text directly, try a change and use Undo to compare it with the original.','pdfedit'],
 ['Work on a copy','The document tools run on your device. You decide which copy to download and where to save it. Tool history helps you find an action again without storing your document as an online project.','privacy-policy'],
 ['Know the limits','A complex presentation may look different after conversion. An OCR result may contain mistakes. We encourage you to check each output and keep the original, especially when a document needs a signature or contains precise figures.','faq'],
 ['Help us improve','If an example fails or a control is difficult to use, tell us which device, format and tool you tried. A short description using the built-in sample is often enough.','contact-us']
 ],['students','business','office-teams']],
 faq:[company,'Frequently asked questions','Answers about opening files, selecting text, converting documents, compression, downloads and privacy.','A person working at a laptop',[],['security','storage-policy','contact-us']],
 'contact-us':[company,'Contact us','Email the PDFWITHLOVE team for help with a tool, a bug report or a privacy question.','Two colorful envelopes',[
 ['Ask for help','Tell us the tool name, the file type and what you expected. For example, “I used Word editor on Android and could not select a table cell.” Please keep your original document on your device.','faq'],
 ['Report a bug','Include your device, browser and the steps that led to the problem. Try the sample file and tell us if the same thing happens. Remove names, account numbers and other personal details from screenshots.','bug'],
 ['Privacy and security','Describe the issue without including passwords, private documents or sensitive records. If you are following up on a previous email, reply in that thread.','private']
 ],['faq','privacy-policy','about-us']]
}

export const questions={
 'Getting started':[
 ['Is PDFWITHLOVE free?','Yes. The tools on this website are free to use. You do not need a payment card or subscription.'],
 ['Do I have to create an account?','No. Open a tool and choose a file or try the sample. Favorites and history belong to this browser.'],
 ['Can I work on a phone?','Yes. Use a current browser. Swipe the editor toolbar sideways to find more controls and zoom in to select small text.'],
 ['How do I find a specific tool?','Open All tools and choose a category. On a computer you can also use the Editor and Convert tools menus.'],
 ['Can I try a tool without my own document?','Choose Try a sample when available. The example opens in the same workspace as your own files.']
 ],
 'Editing documents':[
 ['How do I change existing text in Word or PowerPoint?','Open a DOCX or PPTX in its editor. Click a dotted text block, type and press Enter. To change just a word, use Select area and drag over it.'],
 ['How can I hide the dotted boxes?','Toggle Text boxes on the editor toolbar. The outlines are guides, so they do not appear in the downloaded document.'],
 ['Why can’t I click the words in a photo?','A photo contains pixels. Use Scan text for printed English or choose Select area and drag tightly around the text. Check the result before saving.'],
 ['Can I change a single table cell?','Select the text inside the cell in Word or a supported slide table. Merged cells and complex layouts may look different. In Excel, formula cells are read-only.'],
 ['Can I undo an edit?','Use Undo on the toolbar. Redo brings a change back. Save the copy you want before leaving the tab.'],
 ['Does adding a signature create a digital certificate?','No. A signature mark is a visual element. For a certificate-based signature use the signing system required by the recipient.']
 ],
 'Conversion and compression':[
 ['How do I combine PDFs in a specific order?','Open Merge PDF, choose the files and reorder them using the arrows. Review the first and last page of each section.'],
 ['Can I keep Word and slide text selectable in a PDF?','Supported text converts to PDF text. Select an outlined line in the preview to edit it. Photos and unsupported scripts may remain images.'],
 ['Why did fonts or page breaks change?','A font may be missing on your device. Complex tables, themes, spacing and slide effects may also convert differently. Check the result in the intended viewer.'],
 ['How do I get a PDF under 200 KB?','In Compress PDF, select 200 KB and create the PDF. Check the actual file size and make sure small text is readable.'],
 ['Can I enter a custom file size?','Choose Custom under Target file size, enter a positive number and select KB, MB or GB. Decimal values such as 1.5 MB work too.'],
 ['What does “Target not met” mean?','The smallest result found is still at or above your limit. Try removing unnecessary pages or using a larger limit.'],
 ['Which compression keeps text searchable?','Use Optimize PDF first. Stronger JPEG compression can turn text into an image and remove links and interactive fields.']
 ],
 'Files and privacy':[
 ['Where are my documents processed?','The document tools run in your browser. Supported social links use our Render service. Other links are read by your browser. Email support uses your email application.'],
 ['What is saved in History?','Up to 200 recent actions with a tool name and time. File names, document contents and edits are not included.'],
 ['How can I clear my history?','Open History and select Clear history. To stop recording future actions, choose Pause. Downloaded files remain in your downloads folder.'],
 ['Can you recover my unsaved edits?','No online backup of your working document is kept. If the tab is still open, download a copy before refreshing or closing it.'],
 ['Is there a maximum file size?','Your browser memory, document complexity and individual tool limits determine what will open. Try fewer pages or smaller images if a large document fails.'],
 ['Does a black box permanently remove private data?','A visual cover can leave text or images underneath. Use an approved redaction method for confidential material and verify the published copy.'],
 ['Why does the site need an internet connection?','Your browser downloads the website, processing libraries, fonts and other resources. Some tools load additional files when first opened.']
 ],
 'Downloads and support':[
 ['Where did my download go?','Check the Downloads list in your browser. On a phone, open Files and look in Downloads. The browser may also ask you to choose a folder.'],
 ['Will editing change the original file?','You download a separate copy. Choose a new filename if your device asks whether to replace an existing file.'],
 ['How do I report a bug?','Open Contact us and email the tool name, browser and steps to reproduce it. Try a sample first and leave out private files.'],
 ['How do I rate a tool?','Choose one to five stars, add an optional comment and press Submit. Cancel clears your draft. The count below the stars includes submissions from all visitors. Each browser counts once per tool. Submit again to replace your stars and comment.']
 ]
}
