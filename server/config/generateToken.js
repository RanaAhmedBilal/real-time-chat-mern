import "dotenv/config";

import jwt from "jsonwebtoken";

const generateToken = (id) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing. Set it in .env and restart the server.");
  }

  return jwt.sign({ id }, secret, {
    expiresIn: "30d",
  });
};

export default generateToken;