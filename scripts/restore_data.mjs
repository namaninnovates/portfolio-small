import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

async function main() {
  const sql = neon(process.env.DATABASE_URL);
  
  const backupStr = fs.readFileSync('data_backup.json', 'utf8');
  const backup = JSON.parse(backupStr);
  
  const works = backup.works || [];
  
  console.log(`Restoring ${works.length} works...`);
  
  for (const w of works) {
    await sql`
      INSERT INTO "Work" 
       ("id", "title", "description", "imageUrl", "mediaType", "tags", "projectUrl", "liveUrl", "tools", "order", "createdAt", "updatedAt") 
      VALUES 
       (${w.id}, ${w.title}, ${w.description}, ${w.imageUrl}, ${w.mediaType}, ${w.tags}, ${w.projectUrl}, ${w.liveUrl}, ${w.tools}, ${w.order}, ${w.createdAt}, ${w.updatedAt})
    `;
  }
  
  console.log("Restoration complete.");
}

main().catch(console.error);
