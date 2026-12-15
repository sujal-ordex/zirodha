const ROLES = Object.freeze({
  VIEWER: "viewer",
  USER: "user",
  ADMIN: "admin",
});

const PERMISSIONS = Object.freeze({
  PORTFOLIO_READ: "portfolio:read",
  PORTFOLIO_READ_ALL: "portfolio:read:all",
  PORTFOLIO_MANAGE: "portfolio:manage",
  ORDERS_READ: "orders:read",
  ORDERS_READ_ALL: "orders:read:all",
  ORDERS_CREATE: "orders:create",
  ORDERS_DELETE: "orders:delete",
  ORDERS_DELETE_ALL: "orders:delete:all",
  FUNDS_READ: "funds:read",
  FUNDS_MANAGE: "funds:manage",
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
});

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.VIEWER]: Object.freeze([
    PERMISSIONS.PORTFOLIO_READ,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.FUNDS_READ,
  ]),
  [ROLES.USER]: Object.freeze([
    PERMISSIONS.PORTFOLIO_READ,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_CREATE,
    PERMISSIONS.ORDERS_DELETE,
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.FUNDS_MANAGE,
  ]),
  [ROLES.ADMIN]: Object.freeze([
    PERMISSIONS.PORTFOLIO_READ,
    PERMISSIONS.PORTFOLIO_READ_ALL,
    PERMISSIONS.PORTFOLIO_MANAGE,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_READ_ALL,
    PERMISSIONS.ORDERS_CREATE,
    PERMISSIONS.ORDERS_DELETE,
    PERMISSIONS.ORDERS_DELETE_ALL,
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.FUNDS_MANAGE,
    PERMISSIONS.USERS_READ,
    PERMISSIONS.USERS_MANAGE,
  ]),
});

const VALID_ROLES = Object.freeze(Object.values(ROLES));

function isValidRole(role) {
  return typeof role === "string" && VALID_ROLES.includes(role);
}

function getPermissionsForRole(role) {
  if (!isValidRole(role)) {
    return [];
  }
  return ROLE_PERMISSIONS[role] || [];
}

function hasPermission(role, permission) {
  return getPermissionsForRole(role).includes(permission);
}

module.exports = {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  VALID_ROLES,
  isValidRole,
  getPermissionsForRole,
  hasPermission,
};
