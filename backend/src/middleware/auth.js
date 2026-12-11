const { badRequest, forbidden } = require('../utils/errors');

const ALLOWED_ROLES = ['client', 'admin'];

/**
 * Lightweight role-simulation middleware for the technical assignment.
 *
 * SECURITY NOTE:
 * Relying on an unverified `x-role` header is NOT production-grade authentication.
 * In production, replace `attachActor` with verified JWT/session token extraction
 * where role claims and user IDs are cryptographically signed by an identity provider.
 */
function attachActor(req, _res, next) {
  const rawRole = req.headers['x-role'];
  const normalizedRole = rawRole ? String(rawRole).trim().toLowerCase() : 'client';

  if (!ALLOWED_ROLES.includes(normalizedRole)) {
    return next(
      badRequest(
        'INVALID_ROLE_HEADER',
        `Invalid x-role header "${rawRole}". Allowed values: client, admin.`
      )
    );
  }

  const rawActor = req.headers['x-actor'];
  const actorId = rawActor
    ? String(rawActor).trim().slice(0, 80)
    : normalizedRole === 'admin'
      ? 'admin-ops-lead'
      : 'client-host-1';

  req.actor = {
    role: normalizedRole,
    id: actorId,
  };

  return next();
}

function requireRole(...roles) {
  return (req, _res, next) => {
    const role = req.actor?.role;
    if (!role || !roles.includes(role)) {
      return next(
        forbidden(
          'INSUFFICIENT_PERMISSIONS',
          `Role "${role || 'unknown'}" is not authorized for this action. Required role: ${roles.join(' or ')}.`
        )
      );
    }
    return next();
  };
}

module.exports = {
  attachActor,
  requireRole,
  ALLOWED_ROLES,
};
