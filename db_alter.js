const { Client } = require('pg');

const connectionString = 'postgresql://postgres:7%2C26.dNgf-Cf%2FpS@db.fdivzadlysdcjuuypicm.supabase.co:5432/postgres';

const client = new Client({
  connectionString,
});

async function alterDatabase() {
  try {
    await client.connect();
    console.log('Connected to Supabase PostgreSQL locally for altering schema.');

    const schemaQuery = `
      ALTER TABLE extracted_data ADD COLUMN IF NOT EXISTS admission_number TEXT;
      ALTER TABLE extracted_data ADD COLUMN IF NOT EXISTS vitals JSONB;
      ALTER TABLE extracted_data ADD COLUMN IF NOT EXISTS fhir_data JSONB;
      ALTER TABLE extracted_data ADD COLUMN IF NOT EXISTS feedback TEXT;
    `;

    await client.query(schemaQuery);
    console.log('Database tables altered successfully with new columns.');
  } catch (err) {
    console.error('Error altering the database:', err.stack);
  } finally {
    await client.end();
  }
}

alterDatabase();
