import * as Crypto from "expo-crypto";
import forge from "node-forge";

const MAX_ENVELOPE_BYTES = 75 * 1024;
const ALGORITHM = "RSA-OAEP-256+A256GCM";

function binaryString(bytes) {
  let result = "";
  for (let index = 0; index < bytes.length; index += 1) {
    result += String.fromCharCode(bytes[index]);
  }
  return result;
}

function utf8Bytes(value) {
  const bytes = [];
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint <= 0x7f) {
      bytes.push(codePoint);
    } else if (codePoint <= 0x7ff) {
      bytes.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f));
    } else if (codePoint <= 0xffff) {
      bytes.push(
        0xe0 | (codePoint >> 12),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    } else {
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

export async function encryptDossier(dossier, serverKey) {
  if (!serverKey?.keyId || !serverKey?.publicKey) {
    throw new Error("The server encryption key is unavailable.");
  }

  const publicKey = forge.pki.publicKeyFromPem(serverKey.publicKey);
  if (publicKey.n.bitLength() < 2048) {
    throw new Error("The server encryption key must be at least 2048 bits.");
  }

  const plaintext = JSON.stringify(dossier);
  const plaintextBytes = utf8Bytes(plaintext);
  const aesKey = await Crypto.AESEncryptionKey.generate(256);
  const sealed = await Crypto.aesEncryptAsync(plaintextBytes, aesKey);
  const randomSeed = await Crypto.getRandomBytesAsync(64);
  forge.random.collect(binaryString(randomSeed));

  const wrappedKey = publicKey.encrypt(binaryString(await aesKey.bytes()), "RSA-OAEP", {
    md: forge.md.sha256.create(),
    mgf1: { md: forge.md.sha256.create() },
  });
  const envelope = {
    version: 1,
    algorithm: ALGORITHM,
    keyId: serverKey.keyId,
    wrappedKey: forge.util.encode64(wrappedKey),
    ciphertext: await sealed.combined("base64"),
  };

  if (JSON.stringify(envelope).length > MAX_ENVELOPE_BYTES) {
    throw new Error(
      "The encrypted telemetry dossier exceeds the emergency upload size limit.",
    );
  }

  return envelope;
}
