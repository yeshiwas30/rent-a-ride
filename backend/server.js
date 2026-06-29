import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from 'cors';
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { cloudinaryConfig } from "./utils/cloudinaryConfig.js";

// 🔄 IMPORT THE CONTROLLER DIRECTLY HERE:
import { getCarModelData } from "./controllers/adminControllers/masterCollectionController.js";

// --- Fix for Environment Variables ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') }); 

// Now import routes
import userRoute from "./routes/userRoute.js";
import authRoute from "./routes/authRoute.js";
import adminRoute from './routes/adminRoute.js';
import vendorRoute from './routes/venderRoute.js'; // Keep your original spelling sync

const App = express();
const port = 3000;

// ==========================================
// 1. GLOBAL MIDDLEWARE 
// ==========================================
App.use(express.json());
App.use(cookieParser());

// CORS config must be declared BEFORE routes are hit
const allowedOrigins = ['https://rent-a-ride-two.vercel.app', 'http://localhost:5173'];
App.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'PUT', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  })
);

App.use('*', cloudinaryConfig);

// ==========================================
// 2. DATABASE CONNECTION
// ==========================================
mongoose
  .connect("mongodb://127.0.0.1:27017/rent_a_ride") 
  .then(() => console.log("MongoDB connected successfully!")) 
  .catch((error) => {
    console.error("MongoDB connection error:");
    console.error(error);
  });

// ==========================================
// 3. API ROUTES 
// ==========================================

// ✅ ADD THIS LINE RIGHT HERE: A completely open public route path
App.get("/api/public/getVehicleModels", getCarModelData);

App.use("/api/user", userRoute);
App.use("/api/auth", authRoute);
App.use("/api/admin", adminRoute);
App.use("/api/vendor", vendorRoute);

// ==========================================
// 4. BULLETPROOF ERROR HANDLING MIDDLEWARE 
// ==========================================
App.use((err, req, res, next) => {
  console.error("--- GLOBAL ERROR HANDLER TRIGGERED ---");
  console.error(err);
  console.error("--------------------------------------");

  const statusCode = (err && typeof err.statusCode === 'number') ? err.statusCode : 500;
  const message = (err && err.message) ? err.message : "Internal Server Error";

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message
  });
});

App.listen(port, () => {
  console.log(`server listening on port ${port} !`);
});