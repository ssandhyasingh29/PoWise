import jwt from "jsonwebtoken";
import prisma from "../config/db.js";

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.userId || !decoded.organizationId) {
      return res.status(401).json({ success: false, message: "Invalid authentication token" });
    }

    const user = await prisma.user.findFirst({
      where: { id: decoded.userId, organizationId: decoded.organizationId },
      select: { id: true, organizationId: true, role: true, name: true, email: true, status: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: "User account is no longer available" });
    }
    if (user.status !== "ACTIVE") {
      return res.status(403).json({ success: false, message: user.status === "PENDING" ? "Your account is waiting for administrator approval." : "Your organization access has been declined." });
    }

    req.user = {
      userId: user.id,
      organizationId: user.organizationId,
      role: user.role,
      name: user.name,
      email: user.email,
    };
    return next();
  } catch (error) {
    if (error.name !== "JsonWebTokenError" && error.name !== "TokenExpiredError") {
      console.error("Authentication middleware error:", error);
    }
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

export const requireRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
    });
  }
  return next();
};
