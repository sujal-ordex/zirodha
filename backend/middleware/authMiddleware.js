const passport = require("passport");
const { hasPermission, isValidRole } = require("../config/rbac");

/**
 * Express middleware that authenticates requests via the Passport JWT strategy.
 */
const requireAuth = (req, res, next) => {
  passport.authenticate("jwt", { session: false }, (err, user, info) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      return res.status(401).json({
        message: info?.message || "Unauthorized: authentication required",
      });
    }
    req.user = user;
    return next();
  })(req, res, next);
};

/**
 * Express middleware factory that restricts access to users holding one of the allowed roles.
 */
const requireRole = (...allowedRoles) => {
  const roles = allowedRoles.flat();

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Unauthorized: authentication required",
      });
    }

    const userRole = req.user.role;
    if (!isValidRole(userRole) || !roles.includes(userRole)) {
      return res.status(403).json({
        message: "Forbidden: insufficient role privileges",
      });
    }

    return next();
  };
};

/**
 * Express middleware factory that restricts access to users whose role grants all required permissions.
 */
const requirePermission = (...requiredPermissions) => {
  const permissions = requiredPermissions.flat();

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Unauthorized: authentication required",
      });
    }

    const userRole = req.user.role;
    const authorized =
      isValidRole(userRole) &&
      permissions.every((permission) => hasPermission(userRole, permission));

    if (!authorized) {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    return next();
  };
};

/**
 * Checks whether the authenticated user owns the target resource or holds an override permission.
 */
function canAccessUserResource(user, resourceOwnerId, overridePermission) {
  if (!user) return false;
  if (overridePermission && hasPermission(user.role, overridePermission)) {
    return true;
  }
  if (!resourceOwnerId) return false;
  return String(resourceOwnerId) === String(user._id);
}

/**
 * Express middleware that attaches a scoped MongoDB filter (`req.ownerFilter`)
 * based on whether the user has an admin/global-read permission or only own-resource access.
 */
const scopeToOwnerOrPermission = (allAccessPermission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Unauthorized: authentication required",
      });
    }

    if (hasPermission(req.user.role, allAccessPermission)) {
      if (req.query?.userId) {
        req.ownerFilter = { user: req.query.userId };
      } else {
        req.ownerFilter = {};
      }
    } else {
      req.ownerFilter = { user: req.user._id };
    }

    return next();
  };
};

module.exports = {
  requireAuth,
  requireRole,
  requirePermission,
  canAccessUserResource,
  scopeToOwnerOrPermission,
};
