
require("dotenv").config();

const mongoose = require("mongoose");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const webpush = require("web-push");

const App = require("../models/App");
const { decrypt, encrypt } = require("../utils/encryption");

const migrate = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing.");
  }

  if (!process.env.APP_ENCRYPTION_KEY) {
    throw new Error("Old APP_ENCRYPTION_KEY is missing.");
  }

  if (!process.env.VAPID_SUBJECT) {
    throw new Error("VAPID_SUBJECT is missing.");
  }

  const keyFile = path.join(__dirname, "../.new-app-encryption-key");

  if (fs.existsSync(keyFile)) {
    throw new Error(
      ".new-app-encryption-key already exists. Review it before continuing."
    );
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected.");

  const apps = await App.find({ platforms: "web" }).select(
    "+vapidPrivateKeyEncrypted"
  );

  console.log(`Web applications found: ${apps.length}`);

  if (apps.length === 0) {
    throw new Error("No web applications found.");
  }

  // Prepare and validate everything before database changes.
  const preparedApps = apps.map((app) => {
    if (!app.vapidPublicKey || !app.vapidPrivateKeyEncrypted) {
      throw new Error(
        `App ${app._id} has incomplete VAPID configuration.`
      );
    }

    // Verify that the old encryption key can decrypt the stored key.
    const oldPrivateKey = decrypt(app.vapidPrivateKeyEncrypted);

    if (!oldPrivateKey) {
      throw new Error(`Could not decrypt App ${app._id} private key.`);
    }

    // Generate a fresh, unique VAPID key pair.
    const newVapidKeys = webpush.generateVAPIDKeys();

    return {
      id: app._id,
      oldEncryptedKey: app.vapidPrivateKeyEncrypted,
      publicKey: newVapidKeys.publicKey,
      privateKey: newVapidKeys.privateKey,
    };
  });

  // Generate a new independent encryption key.
  const newEncryptionKey = crypto.randomBytes(32).toString("base64");

  // Save it locally with restrictive permissions before database updates.
  fs.writeFileSync(keyFile, `${newEncryptionKey}\n`, {
    encoding: "utf8",
    mode: 0o600,
    flag: "wx",
  });

  // Use the new key for all subsequent encryption operations.
  process.env.APP_ENCRYPTION_KEY = newEncryptionKey;

  let migrated = 0;

  for (const app of preparedApps) {
    const encryptedPrivateKey = encrypt(app.privateKey);

    const result = await App.updateOne(
      {
        _id: app.id,
        vapidPrivateKeyEncrypted: app.oldEncryptedKey,
      },
      {
        $set: {
          vapidPublicKey: app.publicKey,
          vapidPrivateKeyEncrypted: encryptedPrivateKey,
        },
      }
    );

    if (result.matchedCount !== 1) {
      throw new Error(
        `Could not safely update App ${app.id}. Keep the new key file.`
      );
    }

    migrated += 1;
    console.log(`Rotated application ${migrated}/${preparedApps.length}`);
  }

  console.log("\nVAPID rotation completed.");
  console.log(`Applications rotated: ${migrated}`);
  console.log("New encryption key saved in Backend/.new-app-encryption-key");
  console.log("Do not delete this file until .env has been updated and verified.");
};

migrate()
  .catch((error) => {
    console.error("\nRotation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    console.log("MongoDB connection closed.");
  });
