
const crypto = require("crypto");
const AppError = require("./AppError");

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

const getEncryptionKey = () => {
  const key = process.env.APP_ENCRYPTION_KEY;

  if (!key) {
    throw new AppError(
      "APP_ENCRYPTION_KEY is not configured",
      500
    );
  }

  const encryptionKey = Buffer.from(key, "base64");

  if (
    encryptionKey.length !== 32 ||
    encryptionKey.toString("base64") !== key
  ) {
    throw new AppError(
      "APP_ENCRYPTION_KEY must be a valid Base64 encoded 32-byte key",
      500
    );
  }

  return encryptionKey;
};

const encrypt = (plainText) => {
  if (typeof plainText !== "string" || !plainText.trim()) {
    throw new AppError("Invalid encryption input", 400);
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(
    ALGORITHM,
    key,
    iv
  );

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return JSON.stringify({
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  });
};

const decrypt = (encryptedData) => {
  if (typeof encryptedData !== "string" || !encryptedData) {
    throw new AppError("Invalid encrypted data", 500);
  }

  try {
    const key = getEncryptionKey();
    const data = JSON.parse(encryptedData);

    if (
      typeof data.iv !== "string" ||
      typeof data.authTag !== "string" ||
      typeof data.ciphertext !== "string"
    ) {
      throw new Error("Invalid encryption envelope");
    }

    const iv = Buffer.from(data.iv, "base64");
    const authTag = Buffer.from(data.authTag, "base64");
    const ciphertext = Buffer.from(data.ciphertext, "base64");

    if (
      iv.length !== IV_LENGTH ||
      authTag.length !== AUTH_TAG_LENGTH ||
      !ciphertext.length
    ) {
      throw new Error("Invalid encryption data");
    }

    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      key,
      iv
    );

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      "Unable to decrypt application credentials",
      500
    );
  }
};

module.exports = {
  encrypt,
  decrypt,
};
