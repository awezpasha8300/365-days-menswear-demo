
import { useEffect, useState } from "react";

interface Customer {
  id: number;
  name: string;
  whatsapp_number: string;
  marketing_consent: boolean;
  created_at: string;
  total_orders: number;
  total_spent: number;
  last_order: string | null;
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("adminToken");

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/api/admin/customers`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const data = await res.json();

        if (res.ok && data.success) {
          setCustomers(data.customers || []);
        } else {
          setMessage(data.message || "Unable to load customers.");
        }
      } catch {
        setMessage("Unable to connect to server.");
      } finally {
        setLoading(false);
      }
    };

    loadCustomers();
  }, []);

  const filteredCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.whatsapp_number}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="products-management">
      <div className="admin-welcome">
        <span>365 DAYS / MANAGEMENT</span>
        <h1>Customers Management</h1>
        <p>Manage your registered customers and their activity.</p>
      </div>

      <div className="customer-summary">
        <div>
          <span>TOTAL CUSTOMERS</span>
          <h2>{customers.length}</h2>
        </div>
        <div>
          <span>TOTAL ORDERS</span>
          <h2>
            {customers.reduce((sum, c) => sum + Number(c.total_orders), 0)}
          </h2>
        </div>
        <div>
          <span>TOTAL SPENDING</span>
          <h2>
            ₹{customers.reduce(
              (sum, c) => sum + Number(c.total_spent), 0
            ).toLocaleString("en-IN")}
          </h2>
        </div>
      </div>

      <input
        className="customer-search"
        type="text"
        placeholder="Search by customer name or WhatsApp number..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {message && <p className="product-message">{message}</p>}

      {loading ? (
        <p>Loading customers...</p>
      ) : filteredCustomers.length === 0 ? (
        <p>No customers found.</p>
      ) : (
        <div className="admin-product-grid">
          {filteredCustomers.map((customer) => (
            <article className="admin-product-card" key={customer.id}>
              <div className="admin-product-details">
                <span>CUSTOMER #{customer.id}</span>
                <h3>{customer.name}</h3>

                <p>WhatsApp: {customer.whatsapp_number}</p>
                <p>Total Orders: {customer.total_orders}</p>
                <p>
                  Total Spent: ₹
                  {Number(customer.total_spent).toLocaleString("en-IN")}
                </p>
                <p>
                  Joined:{" "}
                  {new Date(customer.created_at).toLocaleDateString("en-IN")}
                </p>
                <p>
                  Last Order:{" "}
                  {customer.last_order
                    ? new Date(customer.last_order).toLocaleDateString("en-IN")
                    : "No orders yet"}
                </p>
                <p>
                  Marketing Consent:{" "}
                  {customer.marketing_consent ? "Yes" : "No"}
                </p>

                <a
                  className="customer-whatsapp"
                  href={`https://wa.me/${customer.whatsapp_number.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  CONTACT ON WHATSAPP
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
