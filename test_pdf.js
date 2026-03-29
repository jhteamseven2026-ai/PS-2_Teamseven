const fs = require('fs');
const { PDFDocument } = require('pdf-lib');

async function testPdf() {
  const bytes = fs.readFileSync('patient_admission_form.pdf');
  const pdfDoc = await PDFDocument.load(bytes);
  const form = pdfDoc.getForm();
  const fields = form.getFields();
  console.log("Found fields:", fields.length);
  fields.forEach(f => {
     console.log(f.getName(), f.constructor.name);
  });
}

testPdf().catch(console.error);
