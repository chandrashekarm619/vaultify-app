import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { getJwtSecret } from "../utils/generateToken.js";

export function protect(req, res, next) {
  try {
    let token = req.cookies?.vaultify_token;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ message: "Not authenticated. Please sign in." });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ message: "Session expired or user no longer exists." });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Session expired. Please sign in again." });
    }
    next(err);
  }
}
