import mongoose from "mongoose";

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not defined. Please create a .env file in the vaultify root folder and add your MongoDB Atlas connection string."
    );
  }

  if (uri.includes("<username>") || uri.includes("<password>") || uri.includes("<cluster-url>")) {
    throw new Error(
      "MONGODB_URI still contains placeholder values (<username>, <password>, or <cluster-url>). Replace them with your real MongoDB Atlas credentials in .env."
    );
  }

  mongoose.set("strictQuery", true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
  return conn;
}
