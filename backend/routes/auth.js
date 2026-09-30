const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");
const authController = require("../controllers/authController");
const auth = require("../middleware/auth");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array();
    return res.status(400).json({ msg: list[0].msg, errors: list });
  }
  next();
};

router.post(
  "/signup",
  [
    check("name", "Name is required").trim().not().isEmpty(),
    check("email", "Please include a valid email").trim().isEmail(),
    check("password", "Please enter a password with 6 or more characters")
      .isString()
      .isLength({ min: 6, max: 72 }),
  ],
  validate,
  authController.signup
);

router.post(
  "/login",
  [
    check("email", "Please include a valid email").trim().isEmail(),
    check("password", "Password is required").isString().not().isEmpty(),
  ],
  validate,
  authController.login
);

router.get("/user", auth, authController.getUser);

module.exports = router;
