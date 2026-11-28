import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
dotenv.config();

async function main() {
  const sql = neon(process.env.DATABASE_URL);
  
  const tables = await sql`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE';
  `;

  for (const table of tables) {
    const name = table.table_name;
    
    // exclude users, and drizzle migrations table
    if (name.toLowerCase() === 'users' || name.toLowerCase() === 'user' || name === '__drizzle_migrations') {
      console.log(`Skipping table: ${name}`);
      continue;
    }
    
    console.log(`Deleting all data from: ${name}`);
    await sql.query(`DELETE FROM "${name}"`);
  }
  
  console.log("Deletion complete.");
}

main().catch(console.error);
