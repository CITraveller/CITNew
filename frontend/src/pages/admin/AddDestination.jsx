import { useState, useEffect, useCallback } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";
import { Edit, Trash2, MapPin, Globe, Loader2 } from "lucide-react";
import { apiFetch } from "../../services/apiClient";
import { uploadUrl } from "../../utils/imageUrl";
import { useInfiniteScroll } from "../../hooks/useInfiniteScroll";
import SlugEditor from "../../components/admin/SlugEditor";
import "../../styles/admin/AdminAddPackage.css";

// Inject spin keyframe once
const spinStyle = document.createElement("style");
spinStyle.textContent = "@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}";
document.head.appendChild(spinStyle);

function AddDestination() {
  const [slug, setSlug] = useState("");
  const [slugOk, setSlugOk] = useState(false);

  const [form, setForm] = useState({
    name: "",
    country: "",
    description: "",
    about_description: "",
    destination_type: "International",
  });

  const [editId, setEditId] = useState(null);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [filterType, setFilterType] = useState("All");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const PAGE_SIZE = 12;

  const fetchDestinations = useCallback(async (pageNum = 1, reset = false) => {
    if (fetchLoading) return;
    setFetchLoading(true);
    try {
      const params = new URLSearchParams({ page: pageNum, limit: PAGE_SIZE });
      const res = await apiFetch(`/api/destinations?${params}`);
      const json = await res.json();
      const data = Array.isArray(json) ? json : (json.data || []);
      const pg   = json.pagination || null;
      setDestinations(prev => reset ? data : [...prev, ...data]);
      setHasMore(pg ? pageNum < pg.totalPages : false);
      if (pg?.total !== undefined) setTotalCount(pg.total);
    } catch (err) {
      console.log(err);
    } finally {
      setFetchLoading(false);
    }
  }, [fetchLoading]);

  useEffect(() => {
    setDestinations([]);
    setPage(1);
    setHasMore(true);
    fetchDestinations(1, true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMore = useCallback(() => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchDestinations(nextPage);
  }, [page, fetchDestinations]);

  const sentinelRef = useInfiniteScroll({ hasMore, loading: fetchLoading, onLoadMore: loadMore });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    Object.keys(form).forEach(key => {
      formData.append(key, form[key]);
    });

    if (image) formData.append("image", image);
    if (slug.trim()) formData.append("slug", slug);
    if (!slugOk || !slug.trim()) {
      alert("Choose an available URL slug before saving.");
      setLoading(false);
      return;
    }

    try {
      const url = editId ? `/api/destinations/${editId}` : "/api/destinations";
      const method = editId ? "PUT" : "POST";

      const res = await apiFetch(url, { method, body: formData });

      if (res.ok) {
        alert(editId ? "Destination Updated ✅" : "Destination Added ✅");
        resetForm();
        // Reload from scratch
        setDestinations([]);
        setPage(1);
        setHasMore(true);
        fetchDestinations(1, true);
      } else {
        alert("Operation failed ❌");
      }
    } catch (err) {
      console.error(err);
      alert("Error saving destination ❌");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (dest) => {
    setEditId(dest.id);
    setSlug(dest.slug || "");
    setSlugOk(true);
    setForm({
      name: dest.name || "",
      country: dest.country || "",
      description: dest.description || "",
      about_description: dest.about_description || "",
      destination_type: dest.destination_type || "International",
    });

    if (dest.image_url) setImagePreview(uploadUrl(dest.image_url));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this destination? ⚠️")) return;
    try {
      const res = await apiFetch(`/api/destinations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setDestinations(prev => prev.filter(d => d.id !== id));
      setTotalCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setEditId(null);
    setSlug("");
    setSlugOk(false);
    setForm({ name: "", country: "", description: "", about_description: "", destination_type: "International" });
    setImage(null);
    setImagePreview(null);
  };

  const filteredDestinations = filterType === "All"
    ? destinations
    : destinations.filter(d => d.destination_type === filterType);

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8fafc" }}>
      <AdminSidebar />
      <div style={{ flex: 1, padding: "30px 40px" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px" }}>
          <div>
            <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#1e293b", margin: 0 }}>Destinations</h1>
            <p style={{ color: "#64748b", marginTop: "5px" }}>Create and manage global travel destinations</p>
          </div>
          {editId && (
            <button onClick={resetForm} style={cancelBtnStyle}>Cancel Editing</button>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "30px", alignItems: "start" }}>

          {/* LEFT: FORM */}
          <div style={cardStyle}>
            <h3 style={cardTitleStyle}>{editId ? "Edit Destination" : "Create New Destination"}</h3>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

              <div style={inputGroup}>
                <label style={labelStyle}>Destination Name</label>
                <div style={{ position: "relative" }}>
                  <MapPin size={18} style={iconInputStyle} color="#94a3b8" />
                  <input name="name" style={inputWithIcon} value={form.name} onChange={handleChange} required />
                </div>
              </div>

              <SlugEditor
                type="destination"
                value={slug}
                onChange={setSlug}
                excludeId={editId}
                titleSource={form.name}
                pathPrefix="/destination/"
                onAvailabilityChange={setSlugOk}
              />

              <div style={inputGroup}>
                <label style={labelStyle}>Country</label>
                <div style={{ position: "relative" }}>
                  <Globe size={18} style={iconInputStyle} color="#94a3b8" />
                  <input name="country" style={inputWithIcon} value={form.country} onChange={handleChange} required />
                </div>
              </div>

              {/* NEW: Destination Type */}
              <div style={inputGroup}>
                <label style={labelStyle}>Destination Type <span style={{ color: "#ef4444" }}>*</span></label>
                <select
                  name="destination_type"
                  value={form.destination_type}
                  onChange={handleChange}
                  required
                  style={{ ...input, cursor: "pointer" }}
                >
                  <option value="Domestic">🇮🇳 Domestic (India)</option>
                  <option value="International">🌍 International</option>
                </select>
              </div>

              <div style={inputGroup}>
                <label style={labelStyle}>Short Description</label>
                <textarea name="description" style={textarea} value={form.description} onChange={handleChange} />
              </div>

              <div style={inputGroup}>
                <label style={labelStyle}>About Description</label>
                <textarea name="about_description" style={{ ...textarea, height: "120px" }} value={form.about_description} onChange={handleChange} />
              </div>

              <div style={inputGroup}>
                <label style={labelStyle}>Cover Image</label>
                {imagePreview && (
                  <img src={imagePreview} alt="Preview" style={{ width: "100%", height: "140px", objectFit: "cover", borderRadius: "10px", marginBottom: "10px" }} />
                )}
                <input type="file" onChange={handleImage} />
              </div>

              <button type="submit" disabled={loading || !slugOk} style={submitBtnStyle}>
                {loading ? "Processing..." : (editId ? "Update Destination" : "Add Destination")}
              </button>

            </form>
          </div>

          {/* RIGHT: LIST */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ ...cardTitleStyle, margin: 0 }}>Manage Destinations</h3>
              <div style={{ display: "flex", gap: "8px" }}>
                {["All", "Domestic", "International"].map(t => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    style={{
                      padding: "6px 14px", borderRadius: "8px", border: "1px solid #e2e8f0",
                      background: filterType === t ? "#1e293b" : "white",
                      color: filterType === t ? "white" : "#475569",
                      cursor: "pointer", fontSize: "13px", fontWeight: "600",
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div style={gridStyle}>
              {filteredDestinations.map(dest => (
                <div key={dest.id} style={destCardStyle}>
                  <img src={uploadUrl(dest.image_url)} alt={dest.name} style={destImageStyle} />
                  <div style={{ padding: "16px" }}>
                    <h4 style={{ margin: "0 0 4px", fontSize: "15px" }}>{dest.name}</h4>
                    <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: "13px" }}>{dest.country}</p>
                    <span style={{
                      display: "inline-block", padding: "2px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "600",
                      background: dest.destination_type === "Domestic" ? "#dcfce7" : "#dbeafe",
                      color: dest.destination_type === "Domestic" ? "#166534" : "#1e40af",
                      marginBottom: "10px",
                    }}>
                      {dest.destination_type === "Domestic" ? "🇮🇳 Domestic" : "🌍 International"}
                    </span>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button onClick={() => handleEdit(dest)} style={actionBtnStyle}><Edit size={16} /></button>
                      <button onClick={() => handleDelete(dest.id)} style={{ ...actionBtnStyle, color: "#ef4444" }}><Trash2 size={16} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {/* Infinite scroll sentinel */}
            <div ref={sentinelRef} style={{ height: "1px" }} />
            {fetchLoading && (
              <div style={{ display: "flex", justifyContent: "center", padding: "20px", color: "#64748b", gap: "8px", alignItems: "center" }}>
                <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> Loading more...
              </div>
            )}
            {!hasMore && destinations.length > 0 && (
              <p style={{ textAlign: "center", color: "#94a3b8", padding: "12px", fontSize: "13px" }}>All {totalCount} destinations loaded</p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

// STYLES (UNCHANGED + additions)
const cardStyle = { background: "#fff", padding: "24px", borderRadius: "20px", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)", border: "1px solid #f1f5f9" };
const cardTitleStyle = { margin: "0 0 15px 0", fontSize: "18px", fontWeight: "700", color: "#1e293b" };
const inputGroup = { display: "flex", flexDirection: "column", gap: "6px" };
const labelStyle = { fontSize: "13px", fontWeight: "600", color: "#475569" };
const input = { padding: "10px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#f8fafc", fontSize: "14px", outline: "none", width: "100%" };
const inputWithIcon = { ...input, paddingLeft: "40px" };
const iconInputStyle = { position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" };
const textarea = { ...input, height: "80px" };
const gridStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "20px" };
const destCardStyle = { background: "#fff", borderRadius: "16px", overflow: "hidden", border: "1px solid #f1f5f9" };
const destImageStyle = { width: "100%", height: "140px", objectFit: "cover" };
const submitBtnStyle = { marginTop: "10px", width: "100%", background: "linear-gradient(135deg, #2563eb, #1d4ed8)", color: "white", padding: "14px", border: "none", borderRadius: "12px", cursor: "pointer" };
const cancelBtnStyle = { background: "white", padding: "8px 16px", border: "1px solid #e2e8f0", borderRadius: "10px" };
const actionBtnStyle = { padding: "6px 10px", border: "1px solid #e2e8f0", borderRadius: "8px", background: "white", cursor: "pointer", color: "#475569" };

export default AddDestination;
