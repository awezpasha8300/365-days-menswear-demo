
import { useEffect, useState } from "react";
import "./analytics.css";

interface AnalyticsData {
  stats: {
    total_visits: string;
    unique_visitors: string;
    product_views: string;
    add_to_cart: string;
    whatsapp_clicks: string;
    community_interest: string;
    total_customers: string;
  };
  topProducts: { name: string; views: string }[];
  dailyVisits: { date: string; visits: string }[];
}

export default function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = localStorage.getItem("adminToken");

        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/admin/analytics/overview`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (response.ok && result.success) {
          setData(result);
        }
      } catch (error) {
        console.error("Analytics error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) return <p>Loading analytics...</p>;
  if (!data) return <p>Unable to load analytics.</p>;

  const cards = [
    ["Total Visits", data.stats.total_visits],
    ["Unique Visitors", data.stats.unique_visitors],
    ["Product Views", data.stats.product_views],
    ["Add to Cart", data.stats.add_to_cart],
    ["WhatsApp Clicks", data.stats.whatsapp_clicks],
    ["Community Interest", data.stats.community_interest],
    ["Registered Customers", data.stats.total_customers],
  ];

  const maxVisits = Math.max(
    ...data.dailyVisits.map((day) => Number(day.visits)),
    1
  );

  return (
    <div className="analytics-page">
      <h2>Store Analytics</h2>
      <p>Track your 365 DAYS store activity.</p>

      <div className="analytics-cards">
        {cards.map(([label, value]) => (
          <div className="analytics-card" key={label}>
            <span>{label}</span>
            <h2>{Number(value).toLocaleString("en-IN")}</h2>
          </div>
        ))}
      </div>

      <div className="analytics-section">
        <h3>Visits — Last 7 Days</h3>

        <div className="analytics-chart">
          {data.dailyVisits.map((day) => (
            <div className="analytics-bar-item" key={day.date}>
              <span>{day.visits}</span>
              <div className="analytics-bar-track">
                <div
                  className="analytics-bar"
                  style={{
                    height: `${(Number(day.visits) / maxVisits) * 100}%`,
                  }}
                />
              </div>
              <small>{day.date}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="analytics-section">
        <h3>Top Viewed Products</h3>

        {data.topProducts.length === 0 ? (
          <p>No product views recorded yet.</p>
        ) : (
          data.topProducts.map((product, index) => (
            <div className="analytics-product-row" key={product.name}>
              <span>{index + 1}. {product.name}</span>
              <strong>{product.views} views</strong>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
