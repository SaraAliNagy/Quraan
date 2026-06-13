// Initializes MongoDB with a default database and user.
// Customize values via environment variables.

// Create application database
var dbName = process.env.MONGO_DATABASE || "app";
var dbUser = process.env.MONGO_ROOT_USERNAME || "app_user";
var dbPass = process.env.MONGO_ROOT_PASSWORD || "app_password";

var adminDb = db.getSiblingDB("admin");
var appDb = db.getSiblingDB(dbName);

appDb.createUser({
  user: dbUser,
  pwd: dbPass,
  roles: [
    {
      role: "readWrite",
      db: dbName,
    },
  ],
});

print("MongoDB initialization completed");