
import { useEffect, useState } from "react";
import "./admin.css";
import Login from "./pages/Login";
import Products from "./pages/products";
import Categories from "./pages/categories";
import Orders from "./pages/orders";
import Customers from "./pages/customers";
import Enquiries from "./pages/enquiries";
import Analytics from "./pages/analytics";
import Homepage from "./pages/homepage";
import Reviews from "./pages/reviews";
import ManageAdmins from "./pages/manageAdmins";
import StoreSettings from "./pages/storeSettings";

const menuItems = [
  "Overview",
  "Products",
  "Categories",
  "Orders",
  "Customers",
  "Enquiries",
  "Analytics",
  "Homepage",
  "Reviews",
  "Manage Admins",
  "Store Settings",
];


export default function AdminApp() {
  const [activeMenu, setActiveMenu] = useState("Overview");

  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalEnquiries: 0,
  });

  const [isChecking, setIsChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);


  // VERIFY ADMIN SESSION
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("adminToken");

      if (!token) {
        setIsChecking(false);
        return;
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          localStorage.removeItem("adminToken");
          localStorage.removeItem("adminDetails");
          return;
        }

        const data = await response.json();

        localStorage.setItem(
          "adminDetails",
          JSON.stringify(data.admin)
        );

        setIsAuthenticated(true);
      } catch (error) {
        console.error("Session verification failed:", error);
      } finally {
        setIsChecking(false);
      }
    };

    verifySession();
  }, []);

  // FETCH DASHBOARD STATISTICS
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("adminToken");

        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/admin/stats`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (response.ok && data.success) {
          setStats(data.stats);
        }
      } catch (error) {
        console.error("Dashboard stats error:", error);
      }
    };

    fetchStats();
  }, [isAuthenticated]);

  // AUTHENTICATION CHECK
  if (isChecking) {
    return <div>Verifying admin session...</div>;
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${isSidebarOpen ? "sidebar-open" : ""}`}>
        <div className="admin-brand">
          <h2>365 DAYS</h2>
          <span>STORE MANAGEMENT</span>
        </div>

        <div className="admin-menu-label">MAIN MENU</div>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item}
              className={
                activeMenu === item
                  ? "admin-menu-item active"
                  : "admin-menu-item"
              }
              onClick={() => {
                setActiveMenu(item);
                setIsSidebarOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <span>365 DAYS</span>
          <small>Premium Menswear</small>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-mobile-toggle"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label="Toggle admin menu"
          >
            {isSidebarOpen ? "✕" : "☰"}
          </button>
          <div>
            <span className="admin-breadcrumb">365 DAYS / ADMIN</span>
            <h2>{activeMenu}</h2>
          </div>


          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Store Owner</strong>
              <small>Super Admin</small>
            </div>

            <button
              className="admin-logout-btn"
              onClick={() => {
                localStorage.removeItem("adminToken");
                localStorage.removeItem("adminDetails");
                window.location.href = "/admin";
              }}
            >
              LOG OUT
            </button>
          </div>

        </header>

        <section className="admin-content">

          {activeMenu === "Overview" ? (
            <>
              <div className="admin-welcome">
                <span>WELCOME BACK</span>
                <h1>Store Overview</h1>
                <p>Manage your 365 DAYS store from one place.</p>
              </div>

              <div className="admin-stat-grid">
                {[
                  { title: "Total Products", value: stats.totalProducts },
                  { title: "Total Orders", value: stats.totalOrders },
                  { title: "Total Customers", value: stats.totalCustomers },
                  { title: "Total Enquiries", value: stats.totalEnquiries },
                ].map((item) => (
                  <div className="admin-stat-card" key={item.title}>
                    <span>{item.title}</span>
                    <h2>{item.value}</h2>
                    <small>Live database data</small>
                  </div>
                ))}
              </div>

              <div className="admin-bottom-card">
                <span>STORE MANAGEMENT</span>
                <h2>Your business. Your control.</h2>
                <p>
                  Manage products, monitor orders and maintain
                  your online store.
                </p>
              </div>
            </>
          ) : activeMenu === "Products" ? (
            <Products />
          ) : activeMenu === "Categories" ? (
            <Categories />
          ) : activeMenu === "Orders" ? (
            <Orders />
          ) : activeMenu === "Customers" ? (
            <Customers />
          ) : activeMenu === "Enquiries" ? (
            <Enquiries />
          ) : activeMenu === "Analytics" ? (
            <Analytics />
          ) : activeMenu === "Homepage" ? (
            <Homepage />
          ) : activeMenu === "Reviews" ? (
            <Reviews />
          ) : activeMenu === "Manage Admins" ? (
            <ManageAdmins />
          ) : activeMenu === "Store Settings" ? (
            <StoreSettings />
          ) : (
            <div className="admin-bottom-card">
              <span>365 DAYS MANAGEMENT</span>
              <h2>{activeMenu}</h2>
              <p>This section is ready for implementation.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
