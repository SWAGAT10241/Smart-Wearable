use trailguard_crypto::{
    constant_time_eq, generate_totp_sha256, verify_totp_sha256, DEFAULT_DIGITS,
    DEFAULT_STEP_SECONDS, DEFAULT_WINDOW,
};

#[test]
fn constant_time_eq_compares_slices_correctly() {
    assert!(constant_time_eq(b"123456", b"123456"));
    assert!(!constant_time_eq(b"123456", b"123457"));
    assert!(!constant_time_eq(b"12345", b"123456"));
}

#[test]
fn totp_sha256_verifies_within_window_and_rejects_expired_or_malformed() {
    let secret = b"TrailGuard-Rust-TOTP-Key";
    let ts = 1_700_000_000u64;
    let code = format!(
        "{:06}",
        generate_totp_sha256(secret, ts, DEFAULT_STEP_SECONDS, DEFAULT_DIGITS)
    );

    assert!(verify_totp_sha256(
        secret,
        &code,
        ts,
        DEFAULT_STEP_SECONDS,
        DEFAULT_DIGITS,
        DEFAULT_WINDOW
    ));
    assert!(verify_totp_sha256(
        secret,
        &code,
        ts + 30,
        DEFAULT_STEP_SECONDS,
        DEFAULT_DIGITS,
        DEFAULT_WINDOW
    ));
    assert!(verify_totp_sha256(
        secret,
        &code,
        ts - 30,
        DEFAULT_STEP_SECONDS,
        DEFAULT_DIGITS,
        DEFAULT_WINDOW
    ));
    assert!(!verify_totp_sha256(
        secret,
        &code,
        ts + 120,
        DEFAULT_STEP_SECONDS,
        DEFAULT_DIGITS,
        DEFAULT_WINDOW
    ));
    assert!(!verify_totp_sha256(
        secret,
        "12ab56",
        ts,
        DEFAULT_STEP_SECONDS,
        DEFAULT_DIGITS,
        DEFAULT_WINDOW
    ));
    assert!(!verify_totp_sha256(
        secret,
        "12345",
        ts,
        DEFAULT_STEP_SECONDS,
        DEFAULT_DIGITS,
        DEFAULT_WINDOW
    ));
}
