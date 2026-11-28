
import { useEffect, useRef, useState, type FormEvent } from "react";

interface Category {
  id: number;
  name: string;
  sizes: string[];
  image_url: string | null;
  is_active: boolean;
}

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [sizes, setSizes] = useState("M, L, XL, XXL");
  const [editing, setEditing] = useState<Category | null>(null);
  const [message, setMessage] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploading, setUploading] = useState(false);

  const token = localStorage.getItem("adminToken");

  const formRef = useRef<HTMLDivElement>(null);

  const loadCategories = async () => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/categories`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();

      if (res.ok) setCategories(data.categories || []);
      else setMessage(data.message || "Unable to load categories.");
    } catch {
      setMessage("Unable to connect to server.");
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const resetForm = () => {
    setName("");
    setSizes("M, L, XL, XXL");
    setEditing(null);
    setImage(null);
    setImagePreview("");
  };

  const handleImageChange = (file: File | null) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setMessage("Image must be smaller than 8 MB.");
      return;
    }

    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setMessage("");
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!image) return editing?.image_url || null;

    const formData = new FormData();
    formData.append("image", image);

    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/admin/categories/upload-image`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    );

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || "Image upload failed.");
    }

    return data.image_url;
  };

  const saveCategory = async (e: FormEvent) => {
    e.preventDefault();

    if (!name.trim()) return;

    try {
      setUploading(true);
      setMessage("Saving category...");

      const imageUrl = await uploadImage();

      const categorySizes = sizes
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);

      const res = await fetch(
        editing
          ? `${import.meta.env.VITE_API_URL}/api/admin/categories/${editing.id}`
          : `${import.meta.env.VITE_API_URL}/api/admin/categories`,
        {
          method: editing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: name.trim(),
            sizes: categorySizes,
            image_url: imageUrl,
            oldName: editing?.name,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to save category.");
      }

      setMessage(data.message);
      resetForm();
      loadCategories();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setUploading(false);
    }
  };

  const startEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    setSizes(category.sizes.join(", "));
    setImage(null);
    setImagePreview(category.image_url || "");
    setMessage("");
    formRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const removeCategory = async (id: number) => {
    if (!window.confirm("Remove this category?")) return;

    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/admin/categories/${id}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await res.json();
    setMessage(data.message);

    if (res.ok) loadCategories();
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview("");
  };

  return (
    <div className="products-management">
      <div className="admin-welcome">
        <span>365 DAYS / CATALOGUE</span>
        <h1>Categories Management</h1>
        <p>Add, edit and manage your collections.</p>
      </div>

      {message && <p className="product-message">{message}</p>}

      <div className="product-form-card" ref={formRef}>
        <h2>{editing ? "Edit Category" : "Add New Category"}</h2>

        <form onSubmit={saveCategory}>
          <label className="product-field-label">
            CATEGORY NAME
          </label>

          <input
            required
            id="categoryName"
            name="categoryName"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Example: Shirts"
          />

          <label className="product-field-label">
            AVAILABLE SIZES
          </label>

          <input
            required
            id="categorySizes"
            name="categorySizes"
            value={sizes}
            onChange={e => setSizes(e.target.value)}
            placeholder="M, L, XL, XXL"
          />

          <label className="product-field-label">
            CATEGORY IMAGE
          </label>

          <input
            type="file"
            accept="image/*"
            id="categoryImage"
            name="categoryImage"
            onChange={e =>
              handleImageChange(e.target.files?.[0] || null)
            }
          />

          {imagePreview && (
            <div className="category-image-preview">
              <img
                src={imagePreview}
                alt="Category preview"
              />

              <button
                type="button"
                onClick={removeImage}
                className="category-remove-image"
              >
                REMOVE IMAGE
              </button>
            </div>
          )}

          <button
            className="product-save-button"
            type="submit"
            disabled={uploading}
          >
            {uploading
              ? "SAVING..."
              : editing
                ? "UPDATE CATEGORY"
                : "ADD CATEGORY"}
          </button>

          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="category-cancel-button"
            >
              CANCEL
            </button>
          )}
        </form>
      </div>

      <div className="admin-product-grid">
        {categories
          .filter(c => c.is_active)
          .map(category => (
            <article
              className="admin-product-card"
              key={category.id}
            >
              {category.image_url && (
                <img
                  src={category.image_url}
                  alt={category.name}
                  className="category-card-image"
                />
              )}

              <div className="admin-product-details">
                <span>365 DAYS / CATEGORY</span>
                <h3>{category.name}</h3>
                <p>Sizes: {category.sizes.join(", ")}</p>

                <div className="product-actions">
                  <button
                    type="button"
                    onClick={() => startEdit(category)}
                  >
                    EDIT
                  </button>

                  <button
                    type="button"
                    onClick={() => removeCategory(category.id)}
                  >
                    REMOVE
                  </button>
                </div>
              </div>
            </article>
          ))}
      </div>
    </div>
  );
}
