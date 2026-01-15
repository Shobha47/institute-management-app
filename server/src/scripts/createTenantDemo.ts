import { exec } from 'child_process';
import { Client } from 'pg';
import { centralPrisma } from '../prisma-client/central-client';
import { getTenantPrisma } from '../prisma-client/tenant-client';
import dotenv from 'dotenv';
import path from 'path';
import { randomUUID } from "crypto";

dotenv.config({ path: './prisma/central/.env' });

const schemaPath = path.resolve(__dirname, '../prisma/institute/schema.prisma');

async function createTenant(instituteName: string, email: string, password: string, contact: string, position: string, country: string, state: string, city: string, zipCode: string) {
  const dbName = `tenant_${instituteName.toLowerCase().replace(/\s/g, '_')}_${Date.now()}`;
  const dbUrl = `postgresql://postgres:root@localhost:5432/${dbName}`;

  // 1. Create DB
  const admin = new Client({
    user: 'postgres',
    password: 'root',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
  });

  await admin.connect();
  await admin.query(`CREATE DATABASE "${dbName}"`);
  await admin.end();
  console.log(`✅ Created database ${dbName}`);

  // 2. Run Prisma migrations
  await new Promise((resolve, reject) => {
    exec(
      `npx cross-env DATABASE_URL="${dbUrl}" npx prisma migrate deploy --schema=${schemaPath}`,
      (err, stdout, stderr) => {
        if (err) {
          console.error(stderr);
          reject(err);
        } else {
          console.log(stdout);
          resolve(true);
        }
      }
    );
  });

  // 3. Save to central DB
  await centralPrisma.tenant.create({
    data: {
      name: instituteName,
      instituteName,             // REQUIRED
      tenantId: randomUUID(),    // REQUIRED
      email,
      contact,
      country,
      state,
      city,
      zipCode,
      position,
      password,  // You should hash it ideally
      dbUrl,
    },
  });
  console.log(`✅ Tenant "${instituteName}" saved in central DB`);

  // 4. Connect to tenant DB and create ClientAdmin
  const tenantPrisma = getTenantPrisma(dbUrl); // This should return a new PrismaClient with the given dbUrl

  await tenantPrisma.clientAdmin.create({
    data: {
      name: instituteName,
      email,
      contact,
      country,
      state,
      city,
      zipCode,
      position,
      password, // You should hash it in production
      instituteName,
    },
  });

  console.log(`✅ ClientAdmin "${email}" created in tenant DB`);
}

createTenant('Admin Institute', 'admin@myinstitute.com', 'admin123', '9090909090', 'Admin', 'India', 'Maharashtra', 'Mumbai', '400024' ).catch(console.error);
