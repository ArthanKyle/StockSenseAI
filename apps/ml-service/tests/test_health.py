def add(a: int, b: int) -> int:
    """Simple function to test pytest setup."""
    return a + b


def test_addition():
    """Smoke test to verify pytest is configured correctly."""
    assert add(2, 3) == 5
    assert add(-1, 1) == 0
    assert add(0, 0) == 0
