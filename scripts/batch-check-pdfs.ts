import * as fs from 'fs';
import * as path from 'path';

const baseDir = '/c/Users/Admin/Desktop/MMO';

const pdfs = [
  path.join(baseDir, 'educations/education-platform/public/uploads/circulars/1782614389909-2. Phụ lục 4.pdf'),
  path.join(baseDir, 'educations/education-platform/storage/books/a/1.0/original.pdf'),
  path.join(baseDir, 'educations/education-platform/storage/books/CN6/1.0/original.pdf'),
  path.join(baseDir, 'educations/education-platform/storage/books/TiengViet3/1.0/original.pdf'),
  path.join(baseDir, 'educations/education-platform/uploads/lesson-plans/1786554194813-1-pages-2.pdf'),
  path.join(baseDir, 'extract_PDF_Data_list_To_Excell/listdata.pdf'),
  path.join(baseDir, 'extract_PDF_Data_list_To_Excell/SKM_361i26050616131.pdf'),
  path.join(baseDir, 'giaoduc/DieutraPhoCapHBT/M02_Phiếu điều tra (1).pdf'),
];

async function checkPDF(pdfPath: string): Promise<{hasText: boolean, size: number}> {
  try {
    const buffer = fs.readFileSync(pdfPath);
    const header = buffer.slice(0, 2000).toString('binary');
    
    const btCount = (header.match(/BT/g) || []).length;
    const hasText = btCount > 0;
    
    return { hasText, size: buffer.length };
  } catch (e: any) {
    return { hasText: false, size: 0 };
  }
}

async function main() {
  console.log('=== PDF Text Content Check ===\n');
  
  for (const pdfPath of pdfs) {
    if (!fs.existsSync(pdfPath)) {
      console.log(`❌ ${pdfPath}: File not found`);
      continue;
    }
    
    const result = await checkPDF(pdfPath);
    const status = result.hasText ? '✅ TEXT' : '❌ SCAN';
    const sizeMB = (result.size / 1024 / 1024).toFixed(2);
    
    console.log(`${status} ${path.basename(pdfPath)} (${sizeMB} MB)`);
  }
}

main().catch(console.error);
