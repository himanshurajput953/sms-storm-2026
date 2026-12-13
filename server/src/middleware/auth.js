import { verifyToken } from '../auth/jwt.js';

/**
 * Optionally extracts and verifies a Bearer JWT token from Authorization header.
 * Populates req.user if valid and user account is active.
 */
export function extractUser(db) {
  return (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);
    if (!decoded?.sub) {
      req.user = null;
      return next();
    }

    const user = db
      .prepare('SELECT id, name, email, role, status FROM users WHERE id = ?')
      .get(decoded.sub);

    if (!user || user.status !== 'active') {
      req.user = null;
      return next();
    }

    req.user = user;
    return next();
  };
}

/**
 * Require a valid authenticated user.
 */
export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
  }
  return next();
}

/**
 * Require an authenticated user with admin role.
 */
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Admin authentication required',
      code: 'AUTH_REQUIRED',
    });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Administrator privileges required for this operation',
      code: 'ADMIN_REQUIRED',
    });
  }
  return next();
}
