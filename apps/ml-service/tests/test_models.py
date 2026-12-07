"""Tests for Pydantic models."""
import pytest
from models import (
    SaleRecord,
    ForecastRequest,
    ForecastResult,
    ForecastResponse,
    StockAnalysisRequest,
    StockAnalysisResult,
)


class TestSaleRecord:
    """Test SaleRecord model validation."""

    def test_valid_sale_record(self):
        """Test valid SaleRecord creation."""
        record = SaleRecord(date="2024-01-01T00:00:00", quantity=10)
        assert record.quantity == 10

    def test_negative_quantity_raises_error(self):
        """Test that negative quantity raises validation error."""
        with pytest.raises(Exception):
            SaleRecord(date="2024-01-01T00:00:00", quantity=-1)

    def test_whitespace_in_date_is_stripped(self):
        """Test that whitespace is stripped from date."""
        record = SaleRecord(date=" 2024-01-01T00:00:00 ", quantity=10)
        assert record.quantity == 10


class TestForecastRequest:
    """Test ForecastRequest model validation."""

    def test_valid_forecast_request(self):
        """Test valid ForecastRequest creation."""
        request = ForecastRequest(
            productId="123e4567-e89b-12d3-a456-426614174000",
            salesHistory=[
                SaleRecord(date="2024-01-01T00:00:00", quantity=10),
                SaleRecord(date="2024-01-02T00:00:00", quantity=15),
            ],
        )
        assert len(request.salesHistory) == 2

    def test_empty_sales_history_raises_error(self):
        """Test that empty sales history raises validation error."""
        with pytest.raises(Exception):
            ForecastRequest(
                productId="123e4567-e89b-12d3-a456-426614174000",
                salesHistory=[],
            )

    def test_missing_product_id_raises_error(self):
        """Test that missing product ID raises validation error."""
        with pytest.raises(Exception):
            ForecastRequest(salesHistory=[])

    def test_whitespace_in_product_id_is_stripped(self):
        """Test that whitespace is stripped from product ID."""
        request = ForecastRequest(
            productId=" 123e4567-e89b-12d3-a456-426614174000 ",
            salesHistory=[SaleRecord(date="2024-01-01T00:00:00", quantity=10)],
        )
        assert "123e4567-e89b-12d3-a456-426614174000" in request.productId


class TestForecastResult:
    """Test ForecastResult model validation."""

    def test_valid_forecast_result(self):
        """Test valid ForecastResult creation."""
        result = ForecastResult(
            date="2024-01-01T00:00:00",
            demand=10.5,
            confidence=0.85,
        )
        assert result.demand == 10.5
        assert result.confidence == 0.85

    def test_negative_demand_raises_error(self):
        """Test that negative demand raises validation error."""
        with pytest.raises(Exception):
            ForecastResult(
                date="2024-01-01T00:00:00",
                demand=-1,
                confidence=0.85,
            )

    def test_confidence_above_1_raises_error(self):
        """Test that confidence above 1 raises validation error."""
        with pytest.raises(Exception):
            ForecastResult(
                date="2024-01-01T00:00:00",
                demand=10.5,
                confidence=1.5,
            )


class TestStockAnalysisRequest:
    """Test StockAnalysisRequest model validation."""

    def test_valid_stock_analysis_request(self):
        """Test valid StockAnalysisRequest creation."""
        request = StockAnalysisRequest(
            productId="123e4567-e89b-12d3-a456-426614174000",
        )
        assert request.productId == "123e4567-e89b-12d3-a456-426614174000"

    def test_stock_analysis_request_with_date_range(self):
        """Test StockAnalysisRequest with optional date range."""
        request = StockAnalysisRequest(
            productId="123e4567-e89b-12d3-a456-426614174000",
            dateRange={"start": "2024-01-01", "end": "2024-01-31"},
        )
        assert request.dateRange is not None


class TestStockAnalysisResult:
    """Test StockAnalysisResult model validation."""

    def test_valid_stock_analysis_result(self):
        """Test valid StockAnalysisResult creation."""
        result = StockAnalysisResult(
            productId="123e4567-e89b-12d3-a456-426614174000",
            daysOfStockRemaining=30.5,
            turnoverRate=2.5,
            restockPriority="MEDIUM",
            confidence="HIGH",
        )
        assert result.daysOfStockRemaining == 30.5
        assert result.restockPriority == "MEDIUM"

    def test_stock_analysis_result_with_warnings(self):
        """Test StockAnalysisResult with warnings."""
        result = StockAnalysisResult(
            productId="123e4567-e89b-12d3-a456-426614174000",
            daysOfStockRemaining=5,
            turnoverRate=1.5,
            restockPriority="HIGH",
            confidence="LOW",
            warnings=["Limited sales data"],
        )
        assert len(result.warnings) == 1
