
import { useEffect, useState, type FormEvent } from "react";
import "./homepage.css";

interface Section {
    id: number;
    section_name: string;
    heading: string;
    description: string;
    image_url: string;
    button_text: string;
    button_link: string;
    display_order: number;
    is_active: boolean;
}

const emptyForm = {
    section_name: "",
    heading: "",
    description: "",
    image_url: "",
    button_text: "",
    button_link: "",
    display_order: 0,
    is_active: true,
};

export default function Homepage() {
    const [sections, setSections] = useState<Section[]>([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);

    const token = localStorage.getItem("adminToken");

    const fetchSections = async () => {
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/admin/homepage`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const data = await response.json();
            if (response.ok && data.success) setSections(data.sections);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        fetchSections();
    }, []);

    const [uploading, setUploading] = useState(false);

    const handleImageUpload = async (file: File) => {
        const formData = new FormData();
        formData.append("image", file);

        setUploading(true);

        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/admin/homepage/upload-image`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            const data = await response.json();

            if (response.ok && data.success) {
                updateField("image_url", data.image_url);
                alert("Image uploaded successfully!");
            } else {
                alert(data.message || "Image upload failed.");
            }
        } catch {
            alert("Server connection failed.");
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/admin/homepage${editingId ? `/${editingId}` : ""}`,
                {
                    method: editingId ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(form),
                }
            );

            const data = await response.json();

            if (response.ok && data.success) {
                alert(editingId ? "Section updated!" : "Section added!");
                setForm(emptyForm);
                setEditingId(null);
                fetchSections();
            } else {
                alert(data.message || "Unable to save section.");
            }
        } catch (error) {
            alert("Server connection failed.");
        } finally {
            setLoading(false);
        }
    };

    const startEdit = (section: Section) => {
        setEditingId(section.id);
        setForm({
            section_name: section.section_name || "",
            heading: section.heading || "",
            description: section.description || "",
            image_url: section.image_url || "",
            button_text: section.button_text || "",
            button_link: section.button_link || "",
            display_order: section.display_order || 0,
            is_active: section.is_active,
        });
    };

    const deleteSection = async (id: number) => {
        if (!window.confirm("Delete this homepage section?")) return;

        const response = await fetch(
            `${import.meta.env.VITE_API_URL}/api/admin/homepage/${id}`,
            {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            }
        );

        const data = await response.json();

        if (response.ok && data.success) {
            fetchSections();
            alert("Section deleted.");
        } else {
            alert(data.message || "Unable to delete section.");
        }
    };

    const updateField = (field: string, value: string | number | boolean) => {
        setForm((current) => ({ ...current, [field]: value }));
    };

    return (
        <div className="homepage-admin">
            <h2>Homepage Management</h2>
            <p>Manage your store homepage content.</p>

            <form className="homepage-form" onSubmit={handleSubmit}>
                <h3>{editingId ? "Edit Section" : "Add New Section"}</h3>

                <label>Section Name *</label>
                <input
                    required
                    value={form.section_name}
                    onChange={(e) => updateField("section_name", e.target.value)}
                    placeholder="Example: Hero Banner"
                />

                <label>Heading</label>
                <input
                    value={form.heading}
                    onChange={(e) => updateField("heading", e.target.value)}
                    placeholder="Enter heading"
                />

                <label>Description</label>
                <textarea
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Enter description"
                />

                <label>Upload Homepage Image</label>

                <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file);
                    }}
                />

                {uploading && <p>Uploading image...</p>}

                {form.image_url && (
                    <img
                        src={form.image_url}
                        alt="Homepage preview"
                        style={{
                            width: "180px",
                            height: "120px",
                            objectFit: "cover",
                            marginTop: "12px",
                            borderRadius: "8px",
                        }}
                    />
                )}

                <label>Button Text</label>
                <input
                    value={form.button_text}
                    onChange={(e) => updateField("button_text", e.target.value)}
                    placeholder="Example: SHOP NOW"
                />

                <label>Button Link</label>
                <input
                    value={form.button_link}
                    onChange={(e) => updateField("button_link", e.target.value)}
                    placeholder="Example: #shop"
                />

                <label>Display Order</label>
                <input
                    type="number"
                    value={form.display_order}
                    onChange={(e) => updateField("display_order", Number(e.target.value))}
                />

                {editingId !== null && (
                    <label className="homepage-active">
                        <input
                            type="checkbox"
                            checked={form.is_active}
                            onChange={(e) => updateField("is_active", e.target.checked)}
                        />
                        Active on website
                    </label>
                )}

                <div className="homepage-form-actions">
                    <button type="submit" disabled={loading}>
                        {loading ? "Saving..." : editingId ? "UPDATE SECTION" : "ADD SECTION"}
                    </button>

                    {editingId !== null && (
                        <button
                            type="button"
                            className="homepage-cancel"
                            onClick={() => {
                                setEditingId(null);
                                setForm(emptyForm);
                            }}
                        >
                            CANCEL
                        </button>
                    )}
                </div>
            </form>

            <div className="homepage-section-list">
                <h3>Homepage Sections ({sections.length})</h3>

                {sections.length === 0 ? (
                    <p>No sections added yet.</p>
                ) : (
                    sections.map((section) => (
                        <div className="homepage-section-card" key={section.id}>
                            <div>
                                <h4>{section.section_name}</h4>
                                <p>{section.heading || "No heading"}</p>
                                <small>
                                    Order: {section.display_order} ·{" "}
                                    {section.is_active ? "Active" : "Inactive"}
                                </small>
                            </div>

                            <div className="homepage-card-actions">
                                <button onClick={() => startEdit(section)}>EDIT</button>
                                <button onClick={() => deleteSection(section.id)}>DELETE</button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
