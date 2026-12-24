const ABC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** 22 characters of base62: about 131 bits, from the platform's secure generator. */
export function randomId(len = 22) {
  let out = "";
  while (out.length < len) {
    for (const b of crypto.getRandomValues(new Uint8Array(len * 2))) if (b < 248 && out.length < len) out += ABC[b % 62];
  }
  return out;
}
export const isId = (s: string) => /^[0-9A-Za-z]{22}$/.test(s);
