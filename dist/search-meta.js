export const homepage={
 title:'PDFWITHLOVE | Free Online PDF Editor, Converter & PDF Tools',
 description:'Edit and sign PDFs, merge files, compress PDFs and convert Word, Excel or PowerPoint documents in your browser. Start free with PDFWITHLOVE.',
 heading:'Free online PDF tools',
 intro:'Edit, sign, merge and compress PDFs. Convert Word, Excel and PowerPoint files right in your browser.'
}
const featured={
 pdfedit:['Free Online PDF Editor – Edit Text & Sign PDFs','Edit PDF text, add a signature, draw or highlight a passage. Recognize English words on scanned pages and download a new PDF.'],
 docedit:['Free Online Word Editor – Edit DOCX Files','Edit Word paragraphs, tables and pictures in your browser. Scan English text in photos, change fonts and save a new DOCX file.'],
 pptedit:['Free Online PowerPoint Editor – Edit PPTX Slides','Edit slide text, adjust fonts and correct words in slide pictures. Save an updated PowerPoint file in its original slide size.'],
 sheetedit:['Free Online Excel Editor – Edit XLSX Cells','Open an Excel workbook, switch worksheets and update values in non-formula cells. Download a new XLSX file.'],
 merge:['Merge PDF Online – Combine PDF Files','Combine multiple PDFs into one file for free. Reorder the documents, merge them in your browser and download the result.'],
 split:['Split PDF Online – Separate PDF Pages','Split a PDF into smaller files by page count. Download the groups together in a ZIP file.'],
 compress:['Compress PDF Online – Reduce PDF File Size','Adjust resolution and JPEG quality to make a smaller, image-only PDF. Check readability before downloading your copy.'],
 docx2pdf:['Word to PDF Converter – Convert DOCX Online','Convert a Word file with text, simple tables and photos to PDF for free. Check the page breaks and download your document.'],
 pdfdoc:['PDF to Word Converter – Convert PDF to DOCX','Turn PDF text into editable Word paragraphs or keep the page layout as images. Download your DOCX file directly from your browser.'],
 pptx2pdf:['PowerPoint to PDF Converter – PPTX to PDF','Convert slide text and pictures to image-based PDF pages. Review the layout before sharing your presentation.'],
 xlsx2pdf:['Excel to PDF Converter – XLSX to PDF','Save values from the first worksheet of an Excel file as a PDF. Supports up to 14 columns.'],
 pdfppt:['PDF to PowerPoint Converter – PDF to PPTX','Convert PDF pages to slide images or build an editable PowerPoint outline from the text.'],
 pdfxls:['PDF to Excel Converter – Extract Tables','Find rows and columns in selectable PDF text and export the tables to an Excel workbook.'],
 ocr:['Free Online OCR – Extract Text from Scans','Recognize English text in scans and images in your browser. Review the extracted words before using them.']
}
export function searchMeta(t){
 const [name,summary]=featured[t.id]||[t.title+' Online',t.details]
 const detail=featured[t.id]?summary:t.title+' with PDFWITHLOVE. '+summary
 return {title:name+' | PDFWITHLOVE',description:detail.length>160?detail.slice(0,157).replace(/\s+\S*$/,'')+'…':detail}
}
