const { mysqlTable, int, varchar, datetime, mysqlEnum, timestamp, unique, index, } = require("drizzle-orm/mysql-core");

const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["visitor", "admin"]).notNull().default("visitor"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});



module.exports = { users };

