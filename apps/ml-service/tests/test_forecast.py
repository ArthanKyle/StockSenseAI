"""Tests for /forecast endpoint."""
import pytest
from httpx import AsyncClient, ASGITransport
from main import app


@pytest.mark.asyncio
async def test_forecast_success():
    """Test successful forecast request."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/forecast",
            json={
                "productId": "123e4567-e89b-12d3-a456-426614174000",
                "salesHistory": [
                    {"date": "2024-01-01T00:00:00", "quantity": 10},
                    {"date": "2024-01-02T00:00:00", "quantity": 15},
                    {"date": "2024-01-03T00:00:00", "quantity": 12},
                    {"date": "2024-01-04T00:00:00", "quantity": 18},
                    {"date": "2024-01-05T00:00:00", "quantity": 14},
                    {"date": "2024-01-06T00:00:00", "quantity": 16},
                    {"date": "2024-01-07T00:00:00", "quantity": 13},
                    {"date": "2024-01-08T00:00:00", "quantity": 17},
                    {"date": "2024-01-09T00:00:00", "quantity": 11},
                    {"date": "2024-01-10T00:00:00", "quantity": 15},
                    {"date": "2024-01-11T00:00:00", "quantity": 14},
                    {"date": "2024-01-12T00:00:00", "quantity": 16},
                    {"date": "2024-01-13T00:00:00", "quantity": 12},
                    {"date": "2024-01-14T00:00:00", "quantity": 18},
                    {"date": "2024-01-15T00:00:00", "quantity": 14},
                    {"date": "2024-01-16T00:00:00", "quantity": 15},
                    {"date": "2024-01-17T00:00:00", "quantity": 13},
                    {"date": "2024-01-18T00:00:00", "quantity": 17},
                    {"date": "2024-01-19T00:00:00", "quantity": 11},
                    {"date": "2024-01-20T00:00:00", "quantity": 16},
                    {"date": "2024-01-21T00:00:00", "quantity": 14},
                    {"date": "2024-01-22T00:00:00", "quantity": 15},
                    {"date": "2024-01-23T00:00:00", "quantity": 12},
                    {"date": "2024-01-24T00:00:00", "quantity": 18},
                    {"date": "2024-01-25T00:00:00", "quantity": 14},
                    {"date": "2024-01-26T00:00:00", "quantity": 16},
                    {"date": "2024-01-27T00:00:00", "quantity": 13},
                    {"date": "2024-01-28T00:00:00", "quantity": 17},
                    {"date": "2024-01-29T00:00:00", "quantity": 11},
                    {"date": "2024-01-30T00:00:00", "quantity": 15},
                ],
            },
        )

    assert response.status_code == 200
    data = response.json()
    assert "forecasts" in data
    assert len(data["forecasts"]) == 7
    assert data["forecasts"][0]["demand"] >= 0
    assert 0 <= data["forecasts"][0]["confidence"] <= 1


@pytest.mark.asyncio
async def test_forecast_insufficient_data():
    """Test forecast with insufficient data (less than 30 days)."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/forecast",
            json={
                "productId": "123e4567-e89b-12d3-a456-426614174000",
                "salesHistory": [
                    {"date": "2024-01-01T00:00:00", "quantity": 10},
                    {"date": "2024-01-02T00:00:00", "quantity": 15},
                ],
            },
        )

    # Should still work but with warnings in logs
    assert response.status_code == 200
    data = response.json()
    assert "forecasts" in data
    assert len(data["forecasts"]) == 7


@pytest.mark.asyncio
async def test_forecast_empty_history():
    """Test forecast with empty history returns 422."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/forecast",
            json={
                "productId": "123e4567-e89b-12d3-a456-426614174000",
                "salesHistory": [],
            },
        )

    assert response.status_code == 422
    data = response.json()
    assert "error" in data
    assert "details" in data


@pytest.mark.asyncio
async def test_forecast_validation_error():
    """Test forecast with invalid data returns 422."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/forecast",
            json={
                "productId": "123e4567-e89b-12d3-a456-426614174000",
                "salesHistory": [{"date": "invalid-date", "quantity": -5}],
            },
        )

    assert response.status_code == 422
    data = response.json()
    assert "error" in data
    assert "details" in data
