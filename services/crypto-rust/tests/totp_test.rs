use std::ffi::CString;
use trailguard_crypto::ffi::trailguard_verify_totp_sha256;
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

#[test]
fn c_abi_verify_totp_sha256_handles_valid_invalid_and_null() {
    let secret = b"TrailGuard-FFI-TOTP-Key";
    let ts = 1_700_000_000u64;
    let valid_code = format!(
        "{:06}",
        generate_totp_sha256(secret, ts, DEFAULT_STEP_SECONDS, DEFAULT_DIGITS)
    );
    let c_valid = CString::new(valid_code).unwrap();
    let c_bad = CString::new("000000").unwrap();

    unsafe {
        assert_eq!(
            trailguard_verify_totp_sha256(
                secret.as_ptr(),
                secret.len(),
                c_valid.as_ptr(),
                ts,
                DEFAULT_STEP_SECONDS,
                DEFAULT_DIGITS,
                DEFAULT_WINDOW,
            ),
            1
        );
        assert_eq!(
            trailguard_verify_totp_sha256(
                secret.as_ptr(),
                secret.len(),
                c_bad.as_ptr(),
                ts,
                DEFAULT_STEP_SECONDS,
                DEFAULT_DIGITS,
                DEFAULT_WINDOW,
            ),
            0
        );
        assert_eq!(
            trailguard_verify_totp_sha256(
                std::ptr::null(),
                0,
                c_valid.as_ptr(),
                ts,
                DEFAULT_STEP_SECONDS,
                DEFAULT_DIGITS,
                DEFAULT_WINDOW,
            ),
            -1
        );
    }
}
