
import { useEffect, useState, type FormEvent } from "react";

interface Product {
  id: number;
  name: string;
  category: string;
  product_type: "retail" | "wholesale";
  description: string;
  retail_price: number;
  wholesale_price: number;
  is_active: boolean;
  images: { url: string; publicId: string }[];
  sizes: string[];
}

const categorySizes: Record<string, string[]> = {
  Shirts: ["M", "L", "XL", "XXL"],
  "T-Shirts": ["M", "L", "XL", "XXL"],
  Jackets: ["M", "L", "XL", "XXL"],
  Hoodies: ["M", "L", "XL", "XXL"],
  Kurtas: ["M", "L", "XL", "XXL"],
  Jeans: ["28", "30", "32", "34", "36"],
  Formals: ["28", "30", "32", "34", "36"],
  Others: ["M", "L", "XL", "XXL"],
};

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [productType, setProductType] = useState<"retail" | "wholesale">("retail");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Shirts");
  const [description, setDescription] = useState("");
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [sizes, setSizes] = useState<string[]>(["M", "L", "XL", "XXL"]);
  const [images, setImages] = useState<File[]>([]);

  const token = localStorage.getItem("adminToken");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [savedImages, setSavedImages] = useState<{ url: string; publicId: string }[]>([]);

  const fetchProducts = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/products`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load products.");
      setProducts(data.products);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const changeCategory = (value: string) => {
    setCategory(value);
    setSizes(categorySizes[value] || []);
  };

  const toggleSize = (size: string) => {
    setSizes((current) =>
      current.includes(size)
        ? current.filter((item) => item !== size)
        : [...current, size]
    );
  };

  const editProduct = (product: Product) => {
    setEditingId(product.id);
    setProductType(product.product_type);
    setName(product.name);
    setCategory(product.category);
    setDescription(product.description || "");
    setRetailPrice(String(product.retail_price || ""));
    setWholesalePrice(String(product.wholesale_price || ""));
    setSizes(product.sizes || []);
    setSavedImages(product.images || []);
    setImages([]);
    setShowForm(true);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (id: number) => {
    if (!window.confirm("Are you sure you want to remove this product?")) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/products/${id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message);

      setMessage("Product removed successfully!");
      await fetchProducts();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to remove product.");
    }
  };

  const addProduct = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (sizes.length === 0) {
      setMessage("Please select at least one size.");
      return;
    }

    if (productType === "retail" && !retailPrice) {
      setMessage("Please enter retail price.");
      return;
    }

    if (productType === "wholesale" && !wholesalePrice) {
      setMessage("Please enter wholesale price.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      let uploadedImages: { url: string; publicId: string }[] = [];

      if (images.length > 0) {
        const formData = new FormData();
        images.forEach((image) => formData.append("images", image));

        const uploadResponse = await fetch(
          `${import.meta.env.VITE_API_URL}/api/admin/products/upload-images`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
          }
        );

        const uploadData = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploadData.message);
        uploadedImages = uploadData.images;
      }

      const response = await fetch(
        editingId
          ? `${import.meta.env.VITE_API_URL}/api/admin/products/${editingId}`
          : `${import.meta.env.VITE_API_URL}/api/admin/products`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name,
            category,
            product_type: productType,
            description,
            retail_price: productType === "retail" ? Number(retailPrice) : 0,
            wholesale_price: productType === "wholesale" ? Number(wholesalePrice) : 0,
            images: uploadedImages.length > 0 ? uploadedImages : savedImages,
            sizes,
            stock: {},
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save product.");

      setMessage(editingId ? "Product updated successfully!" : "Product added successfully!");
      setEditingId(null);
      setSavedImages([]);
      setName("");
      setDescription("");
      setRetailPrice("");
      setWholesalePrice("");
      setSizes([]);
      setImages([]);
      setShowForm(false);
      await fetchProducts();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Product could not be added.");
    } finally {
      setSaving(false);
    }
  };

  const retailProducts = products.filter((p) => p.product_type === "retail");
  const wholesaleProducts = products.filter((p) => p.product_type === "wholesale");

  const productSection = (heading: string, items: Product[], type: string) => (
    <section className="product-list-section">
      <div className="product-list-heading">
        <div>
          <span>365 DAYS / COLLECTION</span>
          <h2>{heading}</h2>
        </div>
        <strong>{items.length} PRODUCTS</strong>
      </div>

      {items.length === 0 ? (
        <p className="product-empty">No {type} products added yet.</p>
      ) : (
        <div className="admin-product-grid">
          {items.map((product) => (
            <article className="admin-product-card" key={product.id}>
              {product.images?.[0]?.url ? (
                <img src={product.images[0].url} alt={product.name} />
              ) : (
                <div className="admin-product-no-image">365 DAYS</div>
              )}
              <div className="admin-product-details">
                <span>{product.category}</span>
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                <strong>
                  ₹{Number(type === "retail" ? product.retail_price : product.wholesale_price).toLocaleString("en-IN")}
                </strong>
                <small>Sizes: {product.sizes?.join(", ")}</small>
                <small>{product.images?.length || 0} images</small>
                <div className="product-actions">
                  <button type="button" onClick={() => editProduct(product)}>
                    EDIT
                  </button>

                  <button type="button" onClick={() => deleteProduct(product.id)}>
                    REMOVE
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  if (loading) return <p>Loading products...</p>;

  return (
    <div className="products-management">
      <div className="admin-welcome">
        <span>365 DAYS / INVENTORY</span>
        <h1>Products Management</h1>
        <p>Manage your retail and wholesale collections.</p>
        <button className="product-add-trigger" onClick={() => setShowForm(!showForm)}>
          {showForm ? "CLOSE FORM −" : "+ ADD NEW PRODUCT"}
        </button>
      </div>

      {message && <p className="product-message">{message}</p>}

      {showForm && (
        <div className="product-form-card">
          <div className="product-form-heading">
            <span>NEW COLLECTION ENTRY</span>
            <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>
            <p>Enter product details and select its collection type.</p>
          </div>

          <form onSubmit={addProduct}>
            <label className="product-field-label">PRODUCT TYPE</label>
            <div className="product-type-toggle">
              <button type="button"
                className={productType === "retail" ? "active" : ""}
                onClick={() => setProductType("retail")}>
                RETAIL
              </button>
              <button type="button"
                className={productType === "wholesale" ? "active" : ""}
                onClick={() => setProductType("wholesale")}>
                WHOLESALE
              </button>
            </div>

            <label className="product-field-label">PRODUCT NAME</label>
            <input required value={name} id="productName" name="productName" onChange={(e) => setName(e.target.value)}
              placeholder="Enter product name" />

            <label className="product-field-label">CATEGORY</label>
            <select value={category} id="productCategory" name="category" onChange={(e) => changeCategory(e.target.value)}>
              {Object.keys(categorySizes).map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <label className="product-field-label">DESCRIPTION</label>
            <textarea value={description} id="productDescription" name="description" onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the product..." rows={4} />

            <label className="product-field-label">
              {productType === "retail" ? "RETAIL PRICE (₹)" : "WHOLESALE PRICE (₹)"}
            </label>

            {productType === "retail" ? (
              <input
                required
                type="number"
                min="1"
                value={retailPrice}
                id="retailPrice"
                name="retailPrice"
                onChange={(e) => setRetailPrice(e.target.value)}
                placeholder="Enter retail price"
              />
            ) : (
              <input
                required
                type="number"
                min="1"
                value={wholesalePrice}
                id="wholesalePrice"
                name="wholesalePrice"
                onChange={(e) => setWholesalePrice(e.target.value)}
                placeholder="Enter wholesale price"
              />
            )}

            <label className="product-field-label">AVAILABLE SIZES</label>
            <div className="product-size-checkboxes">
              {(categorySizes[category] || []).map((size) => (
                <label key={size} className={sizes.includes(size) ? "checked" : ""}>
                  <input type="checkbox" checked={sizes.includes(size)} name="sizes"
                    onChange={() => toggleSize(size)} />
                  <span>{size}</span>
                </label>
              ))}
            </div>

            <label className="product-field-label">PRODUCT IMAGES — MAXIMUM 8</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple id="productImages" name="productImages"
              onChange={(e) => {
                const selected = Array.from(e.target.files || []);
                if (selected.length > 8) {
                  setMessage("Maximum 8 images can be selected.");
                } else if (selected.some((file) => file.size > 8 * 1024 * 1024)) {
                  setMessage("Each image must be 8 MB or smaller.");
                } else {
                  setMessage("");
                  setImages(selected);
                }
              }} />

            <div className="product-image-previews">
              {images.map((file, index) => (
                <div key={`${file.name}-${index}`}>
                  <img src={URL.createObjectURL(file)} alt={file.name} />
                  <button type="button" onClick={() =>
                    setImages((current) => current.filter((_, i) => i !== index))
                  }>×</button>
                </div>
              ))}
            </div>

            <button className="product-save-button" type="submit" disabled={saving}>
              {saving
                ? "SAVING..."
                : editingId
                  ? "UPDATE PRODUCT"
                  : "SAVE PRODUCT"}
            </button>
          </form>
        </div>
      )}

      <div className="admin-stat-grid">
        <div className="admin-stat-card">
          <span>Total Products</span>
          <h2>{products.length}</h2>
          <small>Products in database</small>
        </div>
      </div>

      {productSection("Retail Collection", retailProducts, "retail")}
      {productSection("Wholesale Collection", wholesaleProducts, "wholesale")}
    </div>
  );
}
