const fs = require('fs');
const pdf = require('pdfjs-dist/legacy/build/pdf.js');

async function inspect() {
  const buf = fs.readFileSync('./giáo án demo.pdf');
  const data = new Uint8Array(buf);
  const doc = await pdf.getDocument({ data }).promise;
  console.log('Total pages:', doc.numPages);
  for (let i = 1; i <= Math.min(4, doc.numPages); i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1.0 });
    console.log(`Page ${i}: width=${viewport.width}, height=${viewport.height}, rotation=${page.rotate}, view=${JSON.stringify(page.view)}`);
    const txt = await page.getTextContent();
    console.log(`Page ${i} text items count: ${txt.items.length}`);
    if (txt.items.length > 0) {
      console.log(`Page ${i} first 3 text items:`, txt.items.slice(0, 3).map(it => it.str));
    }
  }
}

inspect().catch(console.error);
