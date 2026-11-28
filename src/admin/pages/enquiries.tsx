
import { useEffect, useState } from "react";

interface Enquiry {
  id: number;
  customer_name: string;
  whatsapp_number: string;
  product_id: number | null;
  product_name: string | null;
  enquiry_type: string;
  message: string;
  enquiry_status: string;
  created_at: string;
}

export default function Enquiries() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("adminToken");

  const loadEnquiries = async () => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/enquiries`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();

      if (res.ok && data.success) {
        setEnquiries(data.enquiries || []);
      } else {
        setMessage(data.message || "Unable to load enquiries.");
      }
    } catch {
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, []);

  const updateStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/enquiries/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ enquiry_status: status }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Unable to update status.");
        return;
      }

      setMessage("Enquiry status updated!");
      loadEnquiries();
    } catch {
      setMessage("Unable to update enquiry.");
    }
  };

  const filteredEnquiries = enquiries.filter((item) =>
    `${item.customer_name} ${item.whatsapp_number} ${item.message} ${item.product_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="products-management">
      <div className="admin-welcome">
        <span>365 DAYS / MANAGEMENT</span>
        <h1>Enquiries Management</h1>
        <p>Manage customer questions and product enquiries.</p>
      </div>

      <div className="customer-summary">
        <div>
          <span>TOTAL ENQUIRIES</span>
          <h2>{enquiries.length}</h2>
        </div>
        <div>
          <span>PENDING</span>
          <h2>
            {enquiries.filter(
              e => e.enquiry_status.toLowerCase() === "pending"
            ).length}
          </h2>
        </div>
        <div>
          <span>RESPONDED</span>
          <h2>
            {enquiries.filter(
              e => e.enquiry_status.toLowerCase() === "responded"
            ).length}
          </h2>
        </div>
      </div>

      <input
        className="customer-search"
        placeholder="Search customer, WhatsApp, product or message..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {message && <p className="product-message">{message}</p>}

      {loading ? (
        <p>Loading enquiries...</p>
      ) : filteredEnquiries.length === 0 ? (
        <p>No enquiries found.</p>
      ) : (
        <div className="admin-product-grid">
          {filteredEnquiries.map((item) => (
            <article className="admin-product-card" key={item.id}>
              <div className="admin-product-details">
                <span>ENQUIRY #{item.id}</span>
                <h3>{item.customer_name}</h3>

                <p>WhatsApp: {item.whatsapp_number}</p>
                <p>Type: {item.enquiry_type}</p>
                <p>Product: {item.product_name || "General Enquiry"}</p>
                <p>Message: {item.message}</p>
                <p>
                  Date: {new Date(item.created_at).toLocaleString("en-IN")}
                </p>

                <a
                  className="customer-whatsapp"
                  href={`https://wa.me/${item.whatsapp_number.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  REPLY ON WHATSAPP
                </a>

                <label className="product-field-label">
                  ENQUIRY STATUS
                </label>

                <select
                  value={item.enquiry_status}
                  onChange={(e) => updateStatus(item.id, e.target.value)}
                >
                  {[...new Set([
                    item.enquiry_status,
                    "Pending",
                    "In Progress",
                    "Responded",
                    "Closed",
                  ])].map((status) => (
                    <option key={status} value={status}>
                      {status.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
