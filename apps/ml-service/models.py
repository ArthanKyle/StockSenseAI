"""Pydantic v2 models for ML Service requests and responses."""
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import List, Optional, Literal


class SaleRecord(BaseModel):
    """Single sales record with date and quantity."""
    date: datetime = Field(..., description="Sale date in ISO 8601 format")
    quantity: int = Field(..., ge=0, description="Quantity sold (non-negative integer)")

    @field_validator("date", mode="before")
    @classmethod
    def strip_date_whitespace(cls, v):
        """Strip whitespace from date strings before parsing."""
        if isinstance(v, str):
            return v.strip()
        return v


class ForecastRequest(BaseModel):
    """Request model for forecast endpoint."""
    productId: str = Field(..., description="Product ID (UUID)")
    salesHistory: List[SaleRecord] = Field(
        ..., 
        min_length=1, 
        description="Array of sales records (at least 1 required)"
    )


class ForecastResult(BaseModel):
    """Single forecast result with demand and confidence."""
    date: str = Field(..., description="Forecast date in ISO 8601 format")
    demand: float = Field(..., ge=0, description="Predicted demand (non-negative)")
    confidence: float = Field(..., ge=0, le=1, description="Confidence score (0-1)")


class ForecastResponse(BaseModel):
    """Response model for forecast endpoint."""
    productId: str
    forecasts: List[ForecastResult]
    avgDailyDemand: float


class StockAnalysisRequest(BaseModel):
    """Request model for stock analysis endpoint."""
    productId: str = Field(..., description="Product ID (UUID)")
    dateRange: Optional[dict] = Field(
        None,
        description="Optional date range with 'start' and 'end' ISO 8601 dates"
    )


class StockAnalysisResult(BaseModel):
    """Response model for stock analysis endpoint."""
    productId: str
    daysOfStockRemaining: float = Field(..., description="Days until stockout")
    turnoverRate: float = Field(..., description="Inventory turnover rate")
    restockPriority: Literal["HIGH", "MEDIUM", "LOW"] = Field(
        ..., 
        description="Priority level for restocking"
    )
    confidence: Literal["HIGH", "MEDIUM", "LOW"] = Field(
        ..., 
        description="Confidence level based on data quality"
    )
    warnings: Optional[List[str]] = Field(
        None,
        description="List of warnings when data is insufficient"
    )


class HealthCheckResponse(BaseModel):
    """Response model for health check endpoint."""
    status: str
    service: str
