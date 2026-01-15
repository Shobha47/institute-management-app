// utils/createCentralDB.ts
import { exec } from "child_process";
import { Client } from "pg";
import path from "path";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import fs from "fs";

// Load central env (this will contain DATABASE_URL placeholder)
dotenv.config({ path: "./prisma/central/.env" });

const envPath = path.resolve(".env");

function upsertEnvVariable(key: string, value: string) {
  let envContent = "";

  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, "utf-8");
  }

  const regex = new RegExp(`^${key}=.*$`, "m");

  if (regex.test(envContent)) {
    envContent = envContent.replace(regex, `${key}=${value}`);
  } else {
    if (envContent.length > 0 && !envContent.endsWith("\n")) {
      envContent += "\n";
    }
    envContent += `${key}=${value}\n`;
  }

  fs.writeFileSync(envPath, envContent, "utf-8");
}

const centralSchemaPath = path.resolve(
  __dirname,
  "../../prisma/central/schema.prisma"
);

export async function createCentralDB(clientId: string) {
  //const dbName = "master";
  const dbName = `client_root_${clientId}`;
  const dbUrl = `postgresql://${process.env.DB_USER}:${process.env.DB_PASS}@${process.env.DB_HOST}:${process.env.DB_PORT}/${dbName}`;

  //const dbUrl = `postgresql://postgres:8262@localhost:5432/${dbName}`;

  // 1️⃣ Create the central database (master DB)
  const admin = new Client({
    user: "postgres",
    password: "8262",
    host: "localhost",
    port: 5432,
    database: "postgres",
  });

  await admin.connect();

  // Create DB only if not exists
  const dbExists = await admin.query(
    `SELECT 1 FROM pg_database WHERE datname='${dbName}'`
  );

  if (dbExists.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName}";`);
    console.log(`✅ Central DB "${dbName}" created`);
  } else {
    console.log(`⚠️ Central DB "${dbName}" already exists, skipping...`);
  }

  await admin.end();

  // 2️⃣ Run migrations for central DB
  await new Promise((resolve, reject) => {
    exec(
      `npx cross-env DATABASE_URL="${dbUrl}" npx prisma migrate deploy --schema=${centralSchemaPath}`,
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

  console.log(`✅ Central DB migration successful ${dbUrl}`);

  // 3️⃣ Update .env (Optional)
  upsertEnvVariable("CENTRAL_DATABASE_URL", dbUrl);

  // 4️⃣ Create Master Admin inside central DB
  const { centralPrisma } = await import("../prisma-client/central-client");

  const name = "Shobha";
  const email = "shobha@vcinmotions.com";
  const password = "shobha123";
  const role = "MASTER_ADMIN";
  const contact = "9819234567";
  const position = "Master Admin";
  const state = "Maharashtra";
  const country = "India";
  const city = "Mumbai";
  const zipCode = "400024";

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    await centralPrisma.superAdmin.create({
      data: {
        name,
        email,
        contact,
        position,
        country,
        state,
        city,
        zipCode,
        role,
        password: hashedPassword,
      },
    });

    console.log("✅ Master Admin created successfully");
  } catch (error: any) {
    if (error.code === "P2002") {
      console.log("⚠️ Master admin already exists");
    } else {
      console.error("❌ Error creating master admin:", error);
    }
  } finally {
    await centralPrisma.$disconnect();
  }

  return { dbName, dbUrl };
}

createCentralDB("abc123");
