// tenant-setup.ts
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { createTenant } from '../utils/createTenant';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';

// Load central DB env if needed
dotenv.config({ path: path.resolve(__dirname, '../prisma/central/.env') });

const argv = yargs(hideBin(process.argv))
  .option('institute', {
    alias: 'i',
    type: 'string',
    demandOption: true,
    describe: 'Institute name for the tenant',
  })
   .option('name', {
    alias: 'p',
    type: 'string',
    demandOption: true,
    describe: 'Name for the tenant admin',
  })
  .option('email', {
    alias: 'e',
    type: 'string',
    demandOption: true,
    describe: 'Admin email for the tenant',
  })
  .option('password', {
    alias: 'p',
    type: 'string',
    demandOption: true,
    describe: 'Password for the tenant admin',
  })
  .usage('Usage: $0 --institute <name> --email <email> --password <password>')
  .help()
  .argv as {
    name: string,
    institute: string;
    email: string;
    password: string;
  };

async function main() {
  const {name, institute, email, password } = argv;

  try {
    console.log('🚀 Creating tenant...');
    const tenant = await createTenant(name,
  institute,
  email,
  password);
    
    console.log(`🎉 Tenant created successfully!`);
    console.log(`📘 DB Name: ${tenant.dbName}`);
    console.log(`🌐 DB URL: ${tenant.dbUrl}`);
    console.log(`👤 Email: ${tenant.email}`);
    console.log(`🔐 Password: ${tenant.password}`);

    const envContent = `CLIENT_DATABASE_URL="${tenant.dbUrl}"\n`;
    const backendEnvPath = path.resolve(__dirname, '../backend/.env');
    fs.writeFileSync(backendEnvPath, envContent);
    console.log(`✅ .env created at ${backendEnvPath}`);

    console.log(`🚀 Starting local backend...`);
    exec('npm run start', {
      cwd: path.resolve(__dirname, '../backend'),
    });

    console.log(`🚀 Starting local frontend...`);
    exec('npm run start', {
      cwd: path.resolve(__dirname, '../frontend'),
    });

    console.log(`🎉 Setup complete! Visit http://localhost:3000`);
  } catch (error: any) {
    console.error('❌ Tenant creation failed:', error.message || error);
  }
}

main();
