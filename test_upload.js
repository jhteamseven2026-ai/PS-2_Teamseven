const fs = require('fs');

async function testUpload() {
  try {
    const formData = new FormData();
    const fileBuffer = fs.readFileSync('prescription.pdf');
    const blob = new Blob([fileBuffer], { type: 'application/pdf' });
    formData.append('documents', blob, 'prescription.pdf');

    console.log('Sending request to API...');
    
    // We expect the server to be running on 3000
    const response = await fetch('http://localhost:3000/api/ingest', {
      method: 'POST',
      body: formData
    });

    console.log('Status Code:', response.status);
    
    if (response.ok) {
        const result = await response.json();
        fs.writeFileSync('api_result.json', JSON.stringify(result, null, 2));
        console.log('Success! Wrote full response to api_result.json');
    } else {
        const text = await response.text();
        console.error('Failed with:', text);
    }
  } catch (err) {
    console.error('Error during fetch:', err);
  }
}

testUpload();
