import argon2 from '@node-rs/argon2';

/** Argon2id（OWASP 推荐的最低档参数：19 MiB 内存、2 轮、1 并行度）；哈希字符串自带盐与参数。 */
const ARGON_OPTIONS = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 };

export function hashPassword(password) {
  return argon2.hash(password, ARGON_OPTIONS);
}

export async function verifyPassword(hash, password) {
  try {
    return await argon2.verify(hash, password);
  } catch (err) {
    return false;
  }
}
