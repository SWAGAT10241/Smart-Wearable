use sha2::{Digest, Sha256};

const BLOCK_SIZE: usize = 64;
pub const DEFAULT_STEP_SECONDS: u64 = 30;
pub const DEFAULT_DIGITS: u32 = 6;
pub const DEFAULT_WINDOW: i64 = 1;

/// Constant-time byte-slice comparison to prevent timing side-channel attacks.
pub fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff: u8 = 0;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

/// Computes HMAC-SHA256 using stack buffers (zero-allocation beyond Sha256 state).
pub fn hmac_sha256(key: &[u8], message: &[u8]) -> [u8; 32] {
    let mut key_block = [0u8; BLOCK_SIZE];
    if key.len() > BLOCK_SIZE {
        let hashed = Sha256::digest(key);
        key_block[..32].copy_from_slice(&hashed);
    } else {
        key_block[..key.len()].copy_from_slice(key);
    }

    let mut ipad = [0x36u8; BLOCK_SIZE];
    let mut opad = [0x5cu8; BLOCK_SIZE];
    for i in 0..BLOCK_SIZE {
        ipad[i] ^= key_block[i];
        opad[i] ^= key_block[i];
    }

    let mut inner = Sha256::new();
    inner.update(ipad);
    inner.update(message);
    let inner_digest = inner.finalize();

    let mut outer = Sha256::new();
    outer.update(opad);
    outer.update(inner_digest);
    let outer_digest = outer.finalize();

    let mut out = [0u8; 32];
    out.copy_from_slice(&outer_digest);
    out
}

/// Generates an RFC 6238 TOTP-SHA256 code for the given Unix timestamp in seconds.
pub fn generate_totp_sha256(
    secret: &[u8],
    timestamp_seconds: u64,
    step_seconds: u64,
    digits: u32,
) -> u32 {
    let step = if step_seconds == 0 {
        DEFAULT_STEP_SECONDS
    } else {
        step_seconds
    };
    let counter = timestamp_seconds / step;
    let mac = hmac_sha256(secret, &counter.to_be_bytes());
    let offset = (mac[mac.len() - 1] & 0x0f) as usize;
    let binary = ((mac[offset] as u32 & 0x7f) << 24)
        | ((mac[offset + 1] as u32) << 16)
        | ((mac[offset + 2] as u32) << 8)
        | (mac[offset + 3] as u32);
    let modulus = 10u32.pow(digits);
    binary % modulus
}

/// Constant-time RFC 6238 TOTP-SHA256 verification within +/- `window` time steps.
pub fn verify_totp_sha256(
    secret: &[u8],
    token: &str,
    timestamp_seconds: u64,
    step_seconds: u64,
    digits: u32,
    window: i64,
) -> bool {
    let trimmed = token.trim();
    if trimmed.len() != digits as usize || !trimmed.bytes().all(|b| b.is_ascii_digit()) {
        return false;
    }

    let step = if step_seconds == 0 {
        DEFAULT_STEP_SECONDS
    } else {
        step_seconds
    };
    let width = digits as usize;
    let mut matched = false;

    for delta in -window..=window {
        let adjusted_ts = if delta < 0 {
            timestamp_seconds.saturating_sub((-delta) as u64 * step)
        } else {
            timestamp_seconds.saturating_add(delta as u64 * step)
        };
        let code = generate_totp_sha256(secret, adjusted_ts, step, digits);
        let formatted = format!("{:0width$}", code);
        if constant_time_eq(formatted.as_bytes(), trimmed.as_bytes()) {
            matched = true;
        }
    }

    matched
}
