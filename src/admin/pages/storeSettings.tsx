
import { useEffect, useState, type FormEvent } from "react";
import "./storeSettings.css";

interface Settings {
  store_name: string;
  whatsapp_number: string;
  store_email: string;
  store_address: string;
  announcement_text: string;
  shipping_charge: string | number;
  free_shipping_minimum: string | number;
}

const initialSettings: Settings = {
  store_name: "365 DAYS",
  whatsapp_number: "",
  store_email: "",
  store_address: "",
  announcement_text: "",
  shipping_charge: 0,
  free_shipping_minimum: 0,
};

export default function StoreSettings() {
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem("adminToken");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/admin/store-settings`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const data = await response.json();

        if (response.ok && data.success && data.settings) {
          setSettings(data.settings);
        }
      } catch (error) {
        console.error("Settings error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const updateField = (field: keyof Settings, value: string) => {
    setSettings((current) => ({ ...current, [field]: value }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/store-settings`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(settings),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setSettings(data.settings);
        alert("Store settings saved successfully!");
      } else {
        alert(data.message || "Unable to save settings.");
      }
    } catch {
      alert("Server connection failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading store settings...</p>;

  return (
    <div className="store-settings-page">
      <h2>Store Settings</h2>
      <p>Manage your 365 DAYS store information and delivery settings.</p>

      <form className="store-settings-form" onSubmit={handleSave}>
        <h3>Store Information</h3>

        <label>Store Name</label>
        <input
          required
          value={settings.store_name}
          onChange={(e) => updateField("store_name", e.target.value)}
        />

        <label>WhatsApp Number</label>
        <input
          value={settings.whatsapp_number || ""}
          onChange={(e) => updateField("whatsapp_number", e.target.value)}
          placeholder="Enter WhatsApp number"
        />

        <label>Store Email</label>
        <input
          type="email"
          value={settings.store_email || ""}
          onChange={(e) => updateField("store_email", e.target.value)}
          placeholder="Enter store email"
        />

        <label>Store Address</label>
        <textarea
          value={settings.store_address || ""}
          onChange={(e) => updateField("store_address", e.target.value)}
          placeholder="Enter store address"
        />

        <div className="store-settings-divider" />

        <h3>Announcement Bar</h3>

        <label>Announcement Text</label>
        <textarea
          value={settings.announcement_text || ""}
          onChange={(e) => updateField("announcement_text", e.target.value)}
          placeholder="Example: Free shipping on orders above ₹1999"
        />

        <div className="store-settings-divider" />

        <h3>Shipping Settings</h3>

        <label>Shipping Charge (₹)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={settings.shipping_charge}
          onChange={(e) => updateField("shipping_charge", e.target.value)}
        />

        <label>Free Shipping Minimum Order (₹)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={settings.free_shipping_minimum}
          onChange={(e) => updateField("free_shipping_minimum", e.target.value)}
        />

        <button type="submit" disabled={saving}>
          {saving ? "SAVING..." : "SAVE STORE SETTINGS"}
        </button>
      </form>
    </div>
  );
}
