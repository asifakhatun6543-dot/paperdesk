// Published slugs are stable even when the catalog order changes.
export const categories={
 'PDF pages':['pdf-pages','Organize PDF pages','Merge or split PDFs, extract selected pages, change their order and rotate scans before sharing.'],
 'PDF editing':['pdf-editing','PDF editing tools','Edit PDF text, sign a form, highlight a paragraph or add dates, notes and watermarks.'],
 Optimize:['compression','File compression and PDF optimization','Compress PDFs, images and Office files for upload limits, or flatten a PDF for sharing.'],
 Security:['document-security','Document security tools','Protect a PDF with a password, redact matching text, check file fingerprints and inspect metadata.'],
 Convert:['document-converters','PDF and Office converters','Convert Word, PowerPoint, Excel and images to PDF. Scan paper documents or turn PDF text into an editable Word file.'],
 Word:['word','Word document tools','Edit DOCX paragraphs and tables, create Word documents, replace text or extract images.'],
 PowerPoint:['powerpoint','PowerPoint tools','Edit presentation slides, replace text, extract speaker notes or create a new PowerPoint file.'],
 Spreadsheets:['spreadsheets','Excel and spreadsheet tools','Edit workbook cells, move data between Excel and CSV and convert JSON records into spreadsheets.'],
 Images:['images','Image and photo tools','Crop, rotate, resize and compress photos. Convert image formats and prepare document scans.'],
 'Study & office':['study-office','Study and office tools','Make flashcards, plan revision, estimate reading time and turn meeting notes into action lists.'],
 Media:['media','Video and audio tools','Trim video clips, save thumbnails, mute recordings and edit audio files on your device.'],
 Developer:['developer','Developer tools','Format and validate JSON, transform code and convert developer data between common formats.'],
 'QR codes':['qr-codes','QR code tools','Generate QR codes for websites, text and Wi-Fi details or read a code from a saved image.'],
 Text:['text','Text tools','Clean up pasted text, remove empty lines, change letter case and sort or rearrange lines.'],
 Social:['social','Social media writing tools','Split long posts into threads, format hashtags and check character counts for social platforms.'],
 Conversions:['unit-converters','Unit and number converters','Convert lengths, weights, temperatures, speeds and file sizes or write numbers in words.'],
 Calculators:['calculators','Online calculators','Calculate percentages, compare ratios and solve everyday math problems with values you enter.'],
 Business:['business','Business calculators and tools','Calculate discounts, profit margins, markups and salary equivalents for business planning.'],
 Files:['files','File inspection and archive tools','Inspect file types and sizes, view bytes in hexadecimal or organize a collection of files in a ZIP archive.'],
 Data:['data','Data and CSV tools','Check rows and columns, validate CSV files, clean up tabular data and convert records between formats.'],
 Design:['design','Design and layout tools','Calculate aspect ratios, convert pixels to REM and work out responsive sizes for web layouts.'],
 Sound:['sound','Sound generators','Generate tones, frequency sweeps and noise samples directly in your browser.'],
 AI:['ai','AI document and image tools','Summarize documents, analyze images, translate files and extract structured data with AI.']
}
export const categoryPath=group=>'/tools/category/'+categories[group][0]+'/'
