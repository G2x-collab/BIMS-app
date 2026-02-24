import pg from "pg";

function formatCert(raw: string): string {
  const stripped = raw
    .replace("-----BEGIN CERTIFICATE-----", "")
    .replace("-----END CERTIFICATE-----", "")
    .replace(/\s+/g, "");

  const bodyLines = stripped.match(/.{1,64}/g) || [];
  return ["-----BEGIN CERTIFICATE-----", ...bodyLines, "-----END CERTIFICATE-----"].join("\n");
}

const rawCaCert = process.env.AIVEN_CA_CERT;
const caCert = rawCaCert ? formatCert(rawCaCert) : undefined;

let connectionString = process.env.AIVEN_DATABASE_URL || "";

const url = new URL(connectionString);
url.searchParams.delete("sslmode");
connectionString = url.toString();

const pool = new pg.Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
    ca: caCert,
  },
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
});

pool.on("connect", () => {
  console.log("Connected to Aiven PostgreSQL database");
});

export default pool;
