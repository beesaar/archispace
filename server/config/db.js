import dns from "node:dns";
import mongoose from "mongoose";

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error("MongoDB connection failed: MONGO_URI is not defined.");
    process.exit(1);
  }

  // Node.js on Windows can fall back to 127.0.0.1 for c-ares DNS, breaking mongodb+srv lookups.
  const dnsServers = dns.getServers();
  if (dnsServers.length === 1 && dnsServers[0] === "127.0.0.1") {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
