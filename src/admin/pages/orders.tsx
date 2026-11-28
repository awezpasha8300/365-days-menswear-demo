
import { useEffect, useState } from "react";

interface Order {
  id: number;
  customer_name: string;
  whatsapp_number: string;
  total_amount: number;
  order_status: string;
  payment_status: string;
  order_items: any[];
  delivery_address: string;
  customer_notes: string;
  created_at: string;
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("adminToken");

  const loadOrders = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setOrders(data.orders || []);
      } else {
        setMessage(data.message || "Unable to load orders.");
      }
    } catch {
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/orders/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ order_status: status }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Unable to update status.");
        return;
      }

      setMessage("Order status updated successfully!");
      loadOrders();
    } catch {
      setMessage("Unable to update order.");
    }
  };

  return (
    <div className="products-management">
      <div className="admin-welcome">
        <span>365 DAYS / MANAGEMENT</span>
        <h1>Orders Management</h1>
        <p>View and manage all customer orders.</p>
      </div>

      {message && <p className="product-message">{message}</p>}

      <div className="admin-product-grid">
        {loading ? (
          <p>Loading orders...</p>
        ) : orders.length === 0 ? (
          <p>No orders found yet.</p>
        ) : (
          orders.map((order) => (
            <article className="admin-product-card" key={order.id}>
              <div className="admin-product-details">
                <span>ORDER #{order.id}</span>
                <h3>{order.customer_name}</h3>

                <p>WhatsApp: {order.whatsapp_number}</p>
                <p>
                  Total: ₹{Number(order.total_amount).toLocaleString("en-IN")}
                </p>
                <p>Payment: {order.payment_status}</p>
                <p>
                  Date: {new Date(order.created_at).toLocaleString("en-IN")}
                </p>
                <p>Address: {order.delivery_address || "Not provided"}</p>

                <h4>Order Items</h4>
                <pre className="order-items">
                  {JSON.stringify(order.order_items, null, 2)}
                </pre>

                {order.customer_notes && (
                  <p>Notes: {order.customer_notes}</p>
                )}

                <label className="product-field-label">
                  ORDER STATUS
                </label>

                <select
                  value={order.order_status}
                  onChange={(e) =>
                    updateStatus(order.id, e.target.value)
                  }
                >
                  {[
                    "pending",
                    "confirmed",
                    "processing",
                    "shipped",
                    "delivered",
                    "cancelled",
                  ].map((status) => (
                    <option key={status} value={status}>
                      {status.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
