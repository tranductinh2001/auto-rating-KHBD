import * as fs from 'fs';

async function main() {
  const pdfPath = './samples/khbd-test.pdf';
  const pdfBuffer = fs.readFileSync(pdfPath);
  const arrayBuffer = pdfBuffer.buffer.slice(
    pdfBuffer.byteOffset,
    pdfBuffer.byteOffset + pdfBuffer.byteLength
  );

  const pdfjsLib = await import('pdfjs-dist');
  
  // Set worker
  const path = await import('path');
  const workerPath = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;

  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDocument = await loadingTask.promise;

  console.log(`Pages: ${pdfDocument.numPages}`);

  // Get first page
  const page = await pdfDocument.getPage(1);
  const viewport = page.getViewport({ scale: 1.0 });
  console.log(`Page 1 size: ${viewport.width}x${viewport.height}`);

  const textContent = await page.getTextContent();
  console.log(`Text items: ${textContent.items.length}`);

  // Print first 10 items
  let emptyStr = 0;
  let hasTransform = 0;
  let hasWidth = 0;
  
  for (let i = 0; i < Math.min(20, textContent.items.length); i++) {
    const item = textContent.items[i] as any;
    console.log(`Item ${i}:`, {
      hasStr: 'str' in item,
      hasTransform: 'transform' in item,
      hasWidth: 'width' in item,
      str: item.str?.substring(0, 30),
      transform: item.transform,
      width: item.width,
      height: item.height,
    });
    
    if (!item.str) emptyStr++;
    if (item.transform) hasTransform++;
    if (item.width) hasWidth++;
  }

  console.log('\nStats:');
  console.log(`  Empty str: ${emptyStr}`);
  console.log(`  Has transform: ${hasTransform}`);
  console.log(`  Has width: ${hasWidth}`);
}

main().catch(console.error);
