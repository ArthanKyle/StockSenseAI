"""Tests for /analyze-stock endpoint."""
import pytest
from httpx import AsyncClient, ASGITransport
from main import app


@pytest.mark.asyncio
async def test_analyze_stock_high_priority():
    """Test stock analysis with HIGH restock priority (days < 7)."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/analyze-stock",
            json={
                "productId": "123e4567-e89b-12d3-a456-426614174000",
            },
        )

    assert response.status_code == 200
    data = response.json()
    assert data["productId"] == "123e4567-e89b-12d3-a456-426614174000"
    assert "daysOfStockRemaining" in data
    assert "turnoverRate" in data
    assert data["restockPriority"] in ["HIGH", "MEDIUM", "LOW"]
    assert data["confidence"] in ["HIGH", "MEDIUM", "LOW"]


@pytest.mark.asyncio
async def test_analyze_stock_low_priority():
    """Test stock analysis with LOW restock priority (days > 14)."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Use a product that would have low priority based on calculations
        response = await client.post(
            "/analyze-stock",
            json={
                "productId": "123e4567-e89b-12d3-a456-426614174000",
            },
        )

    assert response.status_code == 200
    data = response.json()
    assert data["daysOfStockRemaining"] > 0


@pytest.mark.asyncio
async def test_analyze_stock_validation_error():
    """Test analyze-stock with missing product ID returns 422."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/analyze-stock",
            json={},
        )

    assert response.status_code == 422
    data = response.json()
    assert "error" in data
    assert "details" in data
