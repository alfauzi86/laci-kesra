import { randomBytes } from "node:crypto";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashSecret } from "../src/lib/scrypt-hash.mjs";

async function readPipedCredentials() {
  const rl = createInterface({ input, crlfDelay: Infinity });
  const lines = rl[Symbol.asyncIterator]();

  try {
    output.write("Username admin: ");
    const usernameLine = await lines.next();

    if (usernameLine.done) {
      throw new Error("Username tidak tersedia pada input.");
    }

    output.write("\nPassword admin: ");
    const passwordLine = await lines.next();
    output.write("\n");

    if (passwordLine.done) {
      throw new Error("Password tidak tersedia pada input.");
    }

    return {
      username: String(usernameLine.value).trim().toLowerCase(),
      password: String(passwordLine.value),
    };
  } finally {
    rl.close();
  }
}

async function readInteractiveCredentials() {
  let muted = false;

  const promptOutput = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) {
        output.write(chunk, encoding);
      }
      callback();
    },
  });

  const rl = createInterface({
    input,
    output: promptOutput,
    terminal: true,
  });

  try {
    const username = (await rl.question("Username admin: "))
      .trim()
      .toLowerCase();

    output.write("Password admin: ");
    muted = true;

    let password;

    try {
      password = await rl.question("");
    } finally {
      output.write("\n");
      muted = false;
    }

    return { username, password };
  } finally {
    muted = false;
    rl.close();
  }
}

async function main() {
  const { username, password } = input.isTTY
    ? await readInteractiveCredentials()
    : await readPipedCredentials();

  if (!username) {
    throw new Error("Username tidak boleh kosong.");
  }

  if (!password) {
    throw new Error("Password tidak boleh kosong.");
  }

  const usernameHash = await hashSecret(username);
  const passwordHash = await hashSecret(password);
  const sessionSecret = randomBytes(32).toString("base64url");

  console.log("");
  console.log("Salin nilai berikut ke .env.local (atau environment produksi):");
  console.log("");
  console.log(`ADMIN_USERNAME_HASH=${usernameHash}`);
  console.log(`ADMIN_PASSWORD_HASH=${passwordHash}`);
  console.log(`ADMIN_SESSION_SECRET=${sessionSecret}`);
  console.log("");
  console.log(
    "Jangan commit nilai tersebut. Untuk mengganti kredensial, jalankan ulang script ini.",
  );
}

try {
  await main();
} catch (error) {
  console.error(
    `\nGagal membuat hash: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
