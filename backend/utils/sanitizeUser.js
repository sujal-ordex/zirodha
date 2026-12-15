const { ROLES, getPermissionsForRole } = require("../config/rbac");

function sanitizeUser(user, { includeTimestamps = false } = {}) {
  const role = user.role || ROLES.USER;
  const payload = {
    id: user._id,
    username: user.username,
    email: user.email,
    role,
    permissions: getPermissionsForRole(role),
  };

  if (includeTimestamps && user.createdAt !== undefined) {
    payload.createdAt = user.createdAt;
  }

  return payload;
}

module.exports = { sanitizeUser };
