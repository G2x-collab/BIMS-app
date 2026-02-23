import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.AIVEN_DATABASE_URL,
  ssl: {
    rejectUnauthorized: true, // Security is now ON
    ca: process.env.AIVEN_CA_CERT, // Using your Aiven certificate
  },
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
});

export default pool;
