import User from "../models/userModel.js";
import bcryptjs from "bcryptjs";
import { errorHandler } from "../utils/error.js";
import Jwt from "jsonwebtoken";

const expireDate = new Date(Date.now() + 3600000);

// ==========================================
// 1. SIGN UP CONTROLLER
// ==========================================
export const signUp = async (req, res, next) => {
  console.log("--- INCOMING SIGNUP DATA ---");
  console.log("Body:", req.body);
  console.log("----------------------------");

  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return next(errorHandler(400, "All fields (username, email, password) are required."));
  }

  try {
    const hashedPassword = bcryptjs.hashSync(password, 10);
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      isUser: true,
    });
    
    await newUser.save();
    res.status(200).json({ message: "newUser added successfully" });
  } catch (error) {
    console.error("Mongoose Save Error:", error);
    next(error);
  }
};

// ==========================================
// 2. REFRESH TOKEN CONTROLLER
// ==========================================
export const refreshToken = async (req, res, next) => {
  if (!req.headers.authorization) {
    return next(errorHandler(403, "bad request no header provided"));
  }

  const refreshToken = req.headers.authorization.split(" ")[1].split(",")[0];
  const accessToken = req.headers.authorization.split(" ")[1].split(",")[1];

  console.log(refreshToken);
  console.log(accessToken);

  if (!refreshToken) {
    return next(errorHandler(401, "You are not authenticated"));
  }

  try {
    const decoded = Jwt.verify(refreshToken, process.env.REFRESH_TOKEN);
    const user = await User.findById(decoded.id);

    if (!user) return next(errorHandler(403, "Invalid refresh token"));
    if (user.refreshToken !== refreshToken) {
      return next(errorHandler(403, "Invalid refresh token"));
    }

    const newAccessToken = Jwt.sign(
      { id: user._id },
      process.env.ACCESS_TOKEN,
      { expiresIn: "15m" }
    );
    const newRefreshToken = Jwt.sign(
      { id: user._id },
      process.env.REFRESH_TOKEN,
      { expiresIn: "7d" }
    );

    await User.updateOne({ _id: user._id }, { refreshToken: newRefreshToken });

    res
      .cookie("access_token", newAccessToken, {
        httpOnly: true,
        maxAge: 900000,
        sameSite: "None",
        secure: true,
        domain: "rent-a-ride-two.vercel.app",
      }) 
      .cookie("refresh_token", newRefreshToken, {
        httpOnly: true,
        maxAge: 604800000,
        sameSite: "None",
        secure: true,
        domain: "rent-a-ride-two.vercel.app",
      }) 
      .status(200)
      .json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (error) {
    next(errorHandler(500, "error in refreshToken controller in server"));
  }
};

// ==========================================
// 3. SIGN IN CONTROLLER (With logs & No hanging next())
// ==========================================
export const signIn = async (req, res, next) => {
  const { email, password } = req.body;
  
  console.log("--- 1. SIGNIN ATTEMPT ---");
  console.log("Received Email:", email);

  try {
    const validUser = await User.findOne({ email });
    if (!validUser) {
      console.log("❌ Error: User not found in database");
      return next(errorHandler(404, "user not found"));
    }
    console.log("✅ 2. User found in database");

    const validPassword = bcryptjs.compareSync(password, validUser.password);
    if (!validPassword) {
      console.log("❌ Error: Password mismatch");
      return next(errorHandler(401, "wrong credentials"));
    }
    console.log("✅ 3. Password is valid");
    
    if (!process.env.ACCESS_TOKEN || !process.env.REFRESH_TOKEN) {
      console.log("⚠️ WARNING: process.env.ACCESS_TOKEN or REFRESH_TOKEN is undefined! Using fallbacks.");
    }

    let accessToken = Jwt.sign({ id: validUser._id }, process.env.ACCESS_TOKEN || "fallback_access", {
      expiresIn: "15m",
    }); 
    let refreshToken = Jwt.sign({ id: validUser._id }, process.env.REFRESH_TOKEN || "fallback_refresh", {
      expiresIn: "7d",
    }); 
    console.log("✅ 4. JWT Tokens generated successfully");

    const updatedData = await User.findByIdAndUpdate(
      { _id: validUser._id },
      { refreshToken },
      { new: true }
    ); 
    console.log("✅ 5. Database updated with fresh refresh token");

    const { password: hashedPassword, isAdmin, ...rest } = updatedData._doc;

    const responsePayload = {
      refreshToken: refreshToken,
      accessToken,
      isAdmin,
      ...rest,
    };

    console.log("🚀 6. Sending successful response payload to frontend...");
    return res.status(200).json(responsePayload);

  } catch (error) {
    console.log("❌ CATCH BLOCK TRIGGERED - SERVER CRASHED MIDDLEWARE:");
    console.error(error);
    next(error);
  }
};

// ==========================================
// 4. GOOGLE OAUTH CONTROLLER
// ==========================================
export const google = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email }).lean();
    if (user && !user.isUser) {
      return next(errorHandler(409, "email already in use as a vendor"));
    }
    if (user) {
      const { password: hashedPassword, ...rest } = user;
      const token = Jwt.sign({ id: user._id }, process.env.ACCESS_TOKEN);

      res
        .cookie("access_token", token, {
          httpOnly: true,
          expires: expireDate,
          SameSite: "None",
          Domain: ".vercel.app",
        })
        .status(200)
        .json(rest);
    } else {
      const generatedPassword =
        Math.random().toString(36).slice(-8) +
        Math.random().toString(36).slice(-8); 
      const hashedPassword = bcryptjs.hashSync(generatedPassword, 10);
      const newUser = new User({
        profilePicture: req.body.photo,
        password: hashedPassword,
        username:
          req.body.name.split(" ").join("").toLowerCase() +
          Math.random().toString(36).slice(-8) +
          Math.random().toString(36).slice(-8),
        email: req.body.email,
        isUser: true,
      });
      const savedUser = await newUser.save();
      const userObject = savedUser.toObject();

      const token = Jwt.sign({ id: newUser._id }, process.env.ACCESS_TOKEN);
      const { password: hashedPassword2, ...rest } = userObject;
      res
        .cookie("access_token", token, {
          httpOnly: true,
          expires: expireDate,
          sameSite: "None",
          secure: true,
          domain: ".vercel.app",
        })
        .status(200)
        .json(rest);
    }
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 5. SIGN OUT CONTROLLER
// ==========================================
export const signOut = async (req, res, next) => {
  try {
    res
      .clearCookie("access_token", {
        httpOnly: true,
        sameSite: "None",
        secure: true,
      })
      .clearCookie("refresh_token", {
        httpOnly: true,
        sameSite: "None",
        secure: true,
      })
      .status(200)
      .json({ success: true, message: "User has been logged out successfully!" });
  } catch (error) {
    next(error);
  }
};