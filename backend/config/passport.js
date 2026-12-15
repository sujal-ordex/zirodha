const passport = require("passport");
const { Strategy: JwtStrategy, ExtractJwt } = require("passport-jwt");
const { UsersModel } = require("../model/UsersModel");
const { ROLES } = require("./rbac");

/**
 * Extracts the JWT from the HttpOnly `token` cookie when present.
 */
const cookieExtractor = (req) => {
  return req && req.cookies ? req.cookies.token : null;
};

/**
 * Registers Passport Local (via passport-local-mongoose) and JWT strategies.
 */
function configurePassport() {
  passport.use(UsersModel.createStrategy());

  passport.use(
    new JwtStrategy(
      {
        jwtFromRequest: ExtractJwt.fromExtractors([
          cookieExtractor,
          ExtractJwt.fromAuthHeaderAsBearerToken(),
        ]),
        secretOrKey: process.env.JWT_SECRET,
      },
      async (jwtPayload, done) => {
        try {
          const user = await UsersModel.findById(jwtPayload.id).select(
            "_id email username role"
          );
          if (!user) {
            return done(null, false);
          }
          if (!user.role) {
            user.role = ROLES.USER;
          }
          return done(null, user);
        } catch (err) {
          return done(err, false);
        }
      }
    )
  );
}

module.exports = { configurePassport };
