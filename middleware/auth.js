// middleware/auth.js
module.exports = function (req, res, next) {
  const key = req.headers["x-api-key"] || req.query.api_key;
  if (!key || key !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
};
