import User from "../../models/userModel.js";
import bcryptjs from "bcryptjs";
import Jwt from "jsonwebtoken";
import { errorHandler } from "../../utils/error.js";

const expireDate = new Date(Date.now() + 3600000);

// ==========================================
// 1. VENDOR SIGN UP CONTROLLER
// ==========================================
export const vendorSignup = async (req, res, next) => {
  const { username, email, password } = req.body;
  try {
    const hashedPassword = bcryptjs.hashSync(password, 10);
    const user = await User.create({
      username: username.trim(),
      password: hashedPassword,
      email: email.trim().toLowerCase(),
      isVendor: true,
    });
    await user.save();
    res.status(200).json({ message: "vendor created successfully" });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 2. VENDOR SIGN IN CONTROLLER
// ==========================================
export const vendorSignin = async (req, res, next) => {
  const { email, password } = req.body;
  try {
    const validVendor = await User.findOne({ email: email.trim().toLowerCase() }).lean();
    if (!validVendor || !validVendor.isVendor) {
      return next(errorHandler(404, "user not found"));
    }
    const validPassword = bcryptjs.compareSync(password, validVendor.password);
    if (!validPassword) {
      return next(errorHandler(404, "wrong credentials"));
    }
   
    // ✅ FIXED: Added fallback key string to prevent server crashes locally
    const token = Jwt.sign(
      { id: validVendor._id }, 
      process.env.ACCESS_TOKEN || "fallback_secret_token_key_123"
    );
    
    const { password: hashedPassword, ...rest } = validVendor;
    const thirtyDaysInMilliseconds = 30 * 24 * 60 * 60 * 1000;

    res
      .cookie("access_token", token, {
        httpOnly: true,
        maxAge: thirtyDaysInMilliseconds,
        sameSite: "None",
        secure: true,
      })
      .status(200)
      .json(rest);
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 3. VENDOR SIGN OUT CONTROLLER
// ==========================================
export const vendorSignout = async (req, res, next) => {
  try {
    res
      .clearCookie("access_token", {
        httpOnly: true,
        sameSite: "None",
        secure: true,
      })
      .status(200)
      .json({ message: "vendor signedout successfully" });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. VENDOR GOOGLE OAUTH CONTROLLER
// ==========================================
export const vendorGoogle = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.trim().toLowerCase() }).lean();
    
    // Safeguard: Prevent non-vendor customers from entering the vendor dashboard
    if (user && user.isUser && !user.isVendor) {
      return next(errorHandler(409, "This email is already in use as a standard customer account."));
    }

    if (user && user.isVendor) {
      const { password: hashedPassword, ...rest } = user;
      
      // ✅ FIXED: Added fallback key string
      const token = Jwt.sign(
        { id: user._id }, 
        process.env.ACCESS_TOKEN || "fallback_secret_token_key_123"
      );

      res
        .cookie("access_token", token, {
          httpOnly: true,
          expires: expireDate,
          sameSite: "None",
          secure: true,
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
        email: req.body.email.trim().toLowerCase(),
        isVendor: true,
        isUser: false,
      });
      
      try {
        const savedUser = await newUser.save();
        const userObject = savedUser.toObject();
        
        // ✅ FIXED: Added fallback key string
        const token = Jwt.sign(
          { id: newUser._id }, 
          process.env.ACCESS_TOKEN || "fallback_secret_token_key_123"
        );
        
        const { password: hashedPassword2, ...rest } = userObject;
        res
          .cookie("access_token", token, {
            httpOnly: true,
            expires: expireDate,
            sameSite: "None",
            secure: true,
          })
          .status(200)
          .json(rest);
      } catch (error) {
        if (error.code === 11000) {
          return next(errorHandler(409, "email already in use"));
        }
        next(error);
      }
    }
  } catch (error) {
    next(error);
  }
};