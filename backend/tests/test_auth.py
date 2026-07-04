import pytest
from app.utils.security import hash_password, verify_password, create_access_token, decode_token, create_refresh_token


def test_hash_and_verify():
    hashed = hash_password("test123456")
    assert verify_password("test123456", hashed)
    assert not verify_password("wrong", hashed)


def test_access_token():
    token = create_access_token("test-user-id")
    payload = decode_token(token)
    assert payload is not None
    assert payload["sub"] == "test-user-id"
    assert payload["type"] == "access"


def test_refresh_token():
    token = create_refresh_token("test-user-id")
    payload = decode_token(token)
    assert payload is not None
    assert payload["sub"] == "test-user-id"
    assert payload["type"] == "refresh"


def test_decode_invalid():
    assert decode_token("invalid-token") is None
