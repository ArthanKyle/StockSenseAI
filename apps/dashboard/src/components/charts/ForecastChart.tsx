import { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import apiClient from "../../lib/api-client";

export interface ForecastData {
  date: string;
  predictedDemand: number;
  upperBound: number;
  lowerBound: number;
}

interface ForecastChartProps {
  productId: string;
}

export function ForecastChart({ productId }: ForecastChartProps) {
  const [forecastData, setForecastData] = useState<ForecastData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchForecast = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiClient.get<ForecastData[]>(`/forecast/${productId}`);
        setForecastData(response.data);
      } catch (err) {
        setError("Failed to load forecast data");
      } finally {
        setLoading(false);
      }
    };

    fetchForecast();
  }, [productId]);

  if (loading) {
    return (
      <div className="forecast-chart-loading">
        <span className="spinner">Loading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="forecast-chart-error">
        <span className="error-message">{error}</span>
      </div>
    );
  }

  return (
    <div className="forecast-chart-container">
      <ResponsiveContainer width="100%" minHeight={300}>
        <AreaChart data={forecastData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <defs>
            <linearGradient id="colorDemand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8884d8" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip
            contentStyle={{ backgroundColor: "#fff", border: "1px solid #ccc" }}
            itemStyle={{ color: "#8884d8" }}
          />
          <Area
            type="monotone"
            dataKey="predictedDemand"
            stroke="#8884d8"
            strokeWidth={2}
            fill="url(#colorDemand)"
            name="Predicted Demand"
          />
          <Area
            type="monotone"
            dataKey="upperBound"
            stroke="transparent"
            fill="transparent"
            name="Upper Bound"
          />
          <Area
            type="monotone"
            dataKey="lowerBound"
            stroke="transparent"
            fill="transparent"
            name="Lower Bound"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ForecastChart;


