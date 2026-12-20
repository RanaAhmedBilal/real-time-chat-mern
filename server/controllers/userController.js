import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import User from "../models/userModel.js";
import generateToken from "../config/generateToken.js";

const MAX_PICTURE_BYTES = 2 * 1024 * 1024;
const PICTURE_DATA_URL_PATTERN =
  /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

const isValidPicture = (pic) => {
  if (pic === undefined || pic === null || pic === "") return true;
  if (typeof pic !== "string") return false;

  const match = PICTURE_DATA_URL_PATTERN.exec(pic);
  if (!match) return false;

  const [, mimeType, base64] = match;
  const image = Buffer.from(base64, "base64");
  if (
    image.length === 0 ||
    image.length > MAX_PICTURE_BYTES ||
    image.toString("base64") !== base64
  ) {
    return false;
  }

  if (mimeType === "image/png") {
    return image.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
  }
  if (mimeType === "image/jpeg") {
    return image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  }
  return (
    mimeType === "image/webp" &&
    image.toString("ascii", 0, 4) === "RIFF" &&
    image.toString("ascii", 8, 12) === "WEBP"
  );
};

//@description     Get or Search all users
//@route           GET /api/user?search=
//@access          Public
export const allUsers = asyncHandler(async (req, res) => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";
  const filters = [{ _id: { $ne: req.user._id } }];

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchConditions = [
      { name: { $regex: escapedSearch, $options: "i" } },
      { email: { $regex: escapedSearch, $options: "i" } },
    ];

    if (mongoose.isObjectIdOrHexString(search)) {
      searchConditions.push({ _id: search });
    }

    filters.unshift({ $or: searchConditions });
  }

  const users = await User.find({ $and: filters }).select("-password");
  res.send(users);
});

//@description     Get a user by ID
//@route           GET /api/user/:id
//@access          Private
export const getUserById = asyncHandler(async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    res.status(400);
    throw new Error("Invalid user ID");
  }

  const user = await User.findById(req.params.id).select("-password");
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.json(user);
});

//@description     Get the authenticated user's profile
//@route           GET /api/user/profile
//@access          Private
export const getCurrentUser = asyncHandler(async (req, res) => {
  res.json(req.user);
});

//@description     Register new user
//@route           POST /api/user/
//@access          Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, pic } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Please Enter all the Fields");
  }

  if (!isValidPicture(pic)) {
    res.status(400);
    throw new Error("Profile picture must be a JPEG, PNG, or WebP image up to 2 MB.");
  }

  const userExists = await User.findOne({ email });

  if (userExists) {
    res.status(400);
    throw new Error("User already exists");
  }

  const user = await User.create({
    name,
    email,
    password,
    pic,
  });

  if (user) {
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      pic: user.pic,
      token: generateToken(user._id),
    });
  } else {
    res.status(400);
    throw new Error("User not found");
  }
});

//@description     Auth the user
//@route           POST /api/users/login
//@access          Public
export const authUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (user && (await user.matchPassword(password))) {
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      pic: user.pic,
      token: generateToken(user._id),
    });
  } else {
    res.status(401);
    throw new Error("Invalid Email or Password");
  }
});