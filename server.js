import config from "./config/config.js";
import app from "./server/express.js";
import mongoose from "mongoose";
import seedAdmin from "./server/helpers/seedAdmin.js";
import printBanner from "./server/helpers/banner.js";

// Connect to my MongoDB database (Portfolio)
mongoose.Promise = global.Promise;
mongoose
  .connect(config.mongoUri)
  .then(async () => {
    // Make sure the hardcoded admin account exists in the database
    await seedAdmin();
    await printBanner();
  })
  .catch((err) => {
    console.error("Unable to connect to the database:", err.message);
  });
mongoose.connection.on("error", (err) => {
  console.error("Database error:", err.message);
});

app.listen(config.port, (err) => {
  if (err) {
    console.log(err);
  }
  console.info("Server started on port %s, connecting to the database...", config.port);
});
