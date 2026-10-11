const fs = require('fs');
const path = require('path');

async function checkSample() {
  const res = await fetch('http://localhost:3000/api/sample');
  const data = await res.json();
  console.log('Sample Document:');
  console.log('Pages:', data.document.pages);
  console.log('Paragraphs count:', data.document.paragraphs.length);
  data.document.paragraphs.slice(0, 5).forEach(p => {
    console.log(`[${p.id}] "${p.text.substring(0, 40)}" bbox:`, p.bbox);
  });
}

checkSample().catch(console.error);
