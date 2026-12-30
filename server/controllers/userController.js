import User from "../models/User.js";

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  bio: user.bio,
});

export const updateProfile = async (req, res, next) => {
  try {
    const { name, bio } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }

    if (bio !== undefined && typeof bio !== "string") {
      return res.status(400).json({ message: "Bio must be a string" });
    }

    const trimmedBio = bio !== undefined ? bio.trim() : req.user.bio;

    if (trimmedBio.length > 300) {
      return res
        .status(400)
        .json({ message: "Bio cannot exceed 300 characters" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        name: name.trim(),
        bio: trimmedBio,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};
