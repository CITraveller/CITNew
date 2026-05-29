import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState, useMemo, useCallback } from "react";
import "./DestinationDetails.css";
import InquiryForm from "../../components/InquiryForm";
import QuoteModal from "../../components/QuoteModal";
import Button from "../../components/ui/Button";
import Pagination from "../../components/ui/Pagination";
import { FaTag, FaCalendarAlt, FaUserFriends, FaMapMarkerAlt, FaHeadset } from "react-icons/fa";
import { destinationService } from "../../services/destinationService";
import { packageService } from "../../services/packageService";
import { uploadUrl } from "../../utils/imageUrl";
import SeoHead from "../../seo/SeoHead";
import { SITE_URL } from "../../seo/destinationClusters";

function DestinationDetails() {
  const { id, slug } = useParams();
  const identifier = slug || id;
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("popular");
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [inquiryPkg, setInquiryPkg] = useState(null);
  const [pkgPage, setPkgPage] = useState(1);
  const PKG_PAGE_SIZE = 10;

  const filteredPackages = useMemo(() => packages
    .filter((pkg) => {
      const matchCategory =
        !selectedCategory ||
        pkg.package_type?.toLowerCase().includes(selectedCategory.toLowerCase());
      const matchMin = !minPrice || pkg.price >= Number(minPrice);
      const matchMax = !maxPrice || pkg.price <= Number(maxPrice);
      return matchCategory && matchMin && matchMax;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      return 0;
    }), [packages, selectedCategory, minPrice, maxPrice, sortBy]);

  const totalPkgPages = Math.ceil(filteredPackages.length / PKG_PAGE_SIZE);
  const pagedPackages = filteredPackages.slice((pkgPage - 1) * PKG_PAGE_SIZE, pkgPage * PKG_PAGE_SIZE);

  // Reset to page 1 when filters change
  useEffect(() => { setPkgPage(1); }, [selectedCategory, minPrice, maxPrice, sortBy]);

  const handlePkgPage = useCallback((n) => {
    setPkgPage(n);
    document.querySelector(".packages-list-hz")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => {
    let active = true;

    async function loadDestination() {
      try {
        setLoading(true);
        setError("");
        const destination = await destinationService.get(identifier);
        const pkgResponse = await packageService.listByDestination(destination.id, 1, 200);
        if (!active) return;
        setData(destination);
        const pkgData = pkgResponse?.data ?? pkgResponse;
        setPackages(Array.isArray(pkgData) ? pkgData : []);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.error || "Unable to load this destination.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDestination();
    return () => {
      active = false;
    };
  }, [identifier]);

  useEffect(() => {
    if (!data) return;
    // SeoHead handles all meta tags; this effect is now a no-op kept for safety
  }, [data]);

  if (loading) return <div className="dest-page-state">Loading destination...</div>;
  if (error) return <div className="dest-page-state error">{error}</div>;
  if (!data) return <div className="dest-page-state error">Destination not found.</div>;

  const splitPackageTypes = (value) =>
    String(value || "Cultural")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

  return (
    <div className="dest-details-page">
      <SeoHead
        title={data.meta_title || `${data.name} Tour Packages`}
        description={data.meta_description || data.description || `Explore ${data.name} tour packages with CITraveller.`}
        path={`/destination/${data.slug || data.id}`}
        image={uploadUrl(data.image_url) || `${SITE_URL}/og-hero.jpg`}
        type="website"
      />

      {/* HERO SECTION */}
      <div className="dest-hero-card">
        <div className="dest-hero-img-wrapper">
          <img
            src={uploadUrl(data.image_url)}
            alt={data.name}
          />
        </div>
        <div className="dest-hero-content">
          <h1>{data.name}</h1>
          <p>{data.description}</p>
          <Button
            onClick={() => { setInquiryPkg(null); setShowInquiryModal(true); }}
            className="section-action"
          >
            <FaHeadset /> Get Quote
          </Button>
        </div>
      </div>
      <QuoteModal
        open={showInquiryModal}
        title="Plan My Trip"
        subtitle={inquiryPkg ? inquiryPkg.title : data?.name}
        onClose={() => setShowInquiryModal(false)}
      >
        <InquiryForm
          packageName={inquiryPkg?.title || ""}
          packageId={inquiryPkg?.id || null}
          destination={data?.name || ""}
          onClose={() => setShowInquiryModal(false)}
        />
      </QuoteModal>

      {/* ABOUT SECTION */}
      <div className="dest-section-title">About {data.name}</div>
      <div className="dest-about-card">
        <p>
          {data.about_description || data.description}
        </p>
      </div>

      <div className="dest-section-title">{data.name} Packages</div>

      <div className="packages-layout-hz">

        {/* LEFT SIDEBAR FILTERS */}
        <div className="sidebar-filters">
          <div className="filter-group-hz">
            <h4 className="filter-title">Filters</h4>
            <select
              className="filter-select-hz"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="popular">Popularity: Most popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <div className="filter-group-hz">
            <h4>Category</h4>
            <select
              className="filter-select-hz"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {["Luxury", "Family", "Honeymoon", "Adventure", "Leisure", "Group", "Couple", "Small Group Tours", "Cultural Tours", "Senior Tours", "Wildlife Tours", "River Cruises", "Walking & Trekking", "Wildlife & Nature"].map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="filter-group-hz">
            <h4>Price Range</h4>
            <div className="price-inputs-hz">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={e => setMinPrice(e.target.value)}
              />
              <span>to</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={e => setMaxPrice(e.target.value)}
              />
            </div>
          </div>

          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              setSelectedCategory("");
              setMinPrice("");
              setMaxPrice("");
              setSortBy("popular");
            }}
          >
            Clear Filters
          </Button>
        </div>

        {/* RIGHT PACKAGES LIST */}
        <div className="packages-list-hz">
          <div className="result-count-hz">
            <span>⭐⭐</span> {filteredPackages.length} Results
            {totalPkgPages > 1 && (
              <span style={{ marginLeft: "12px", fontSize: "13px", color: "#64748b" }}>
                — Page {pkgPage} of {totalPkgPages}
              </span>
            )}
          </div>

          {pagedPackages.map((pkg, idx) => (
            <div className="pkg-card-hz" key={pkg.id}>
              <div className="pkg-img-pane">
                <img src={uploadUrl(pkg.image)} alt={pkg.title} />
                {pkg.discount > 0 && <div className="pkg-discount">{pkg.discount}% Off</div>}
              </div>

              <div className="pkg-details">
                <div className="pkg-tag-row">
                  {idx === 0 && <span className="p-tag t-best">Best Seller</span>}
                  {splitPackageTypes(pkg.package_type).map((type) => (
                    <span className="p-tag t-cat" key={type}>{type}</span>
                  ))}
                </div>

                <div
                  className="pkg-title-hz"
                  onClick={() => navigate(`/package/${pkg.slug || pkg.id}`)}
                >
                  {pkg.title}
                </div>

                <div className="pkg-rating-hz">
                  {pkg.review_count > 0 ? (
                    <>
                      <span className="rating-num">{parseFloat(pkg.calculated_rating).toFixed(1)}</span>
                      <span className="star">★</span>
                      <span className="review-count">({pkg.review_count} Reviews) </span>
                    </>
                  ) : null}
                  <span className="loc">{data.name}</span>
                </div>

                <div className="pkg-info-grid">
                  <div className="pkg-info-item">
                    <label>DURATION</label>
                    <p>{pkg.days} days / {pkg.nights} nights</p>
                  </div>
                  <div className="pkg-info-item">
                    <label>DESTINATION</label>
                    <p>{data.name}</p>
                  </div>
                  <div className="pkg-info-item">
                    <label>BEST FOR</label>
                    <p>{splitPackageTypes(pkg.package_type).join(", ")}</p>
                  </div>
                  <div className="pkg-info-item">
                    <label>GROUP SIZE</label>
                    <p>{pkg.max_travelers ? `${pkg.max_travelers} ` : 'Flexible'}</p>
                  </div>
                </div>

                <div className="pkg-bottom-icons">
                  <span><FaCalendarAlt /> {pkg.days} days / {pkg.nights} nights</span>
                  <span><FaUserFriends /> Up to {pkg.max_travelers || '?'} travellers</span>
                  <span><FaMapMarkerAlt /> {data.name}</span>
                </div>
              </div>

              <div className="pkg-price-pane">
                <div className="pkg-price-from">
                  {pkg.discount > 0 ? (
                    <>From <del>₹{parseInt(pkg.price).toLocaleString("en-IN")}</del></>
                  ) : null}
                </div>
                <div className="pkg-price-main">
                  ₹{pkg.discount > 0 ? parseInt(pkg.price * (1 - pkg.discount / 100)).toLocaleString("en-IN") : parseInt(pkg.price).toLocaleString("en-IN")}
                </div>
                <div className="pkg-price-per">per person</div>
                <div className="pkg-price-flex">
                  <FaTag /> Flexible pricing
                </div>
                <Button fullWidth onClick={() => { setInquiryPkg(pkg); setShowInquiryModal(true); }}>
                  Get Quote
                </Button>
                <button
                  onClick={() => navigate(`/package/${pkg.slug || pkg.id}`)}
                  style={{
                    marginTop: '8px',
                    width: '100%',
                    padding: '10px',
                    background: '#fff',
                    border: '1.5px solid #d1d5db',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13.5px',
                    fontWeight: '500',
                    color: '#111',
                    transition: 'border-color 0.2s, background 0.2s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#888'; e.currentTarget.style.background = '#f9f9f9'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#d1d5db'; e.currentTarget.style.background = '#fff'; }}
                >
                  View Details
                </button>
              </div>
            </div>
          ))}

          {filteredPackages.length === 0 && (
            <div className="empty-state">
              No packages found matching your criteria.
            </div>
          )}

          <Pagination page={pkgPage} totalPages={totalPkgPages} onPage={handlePkgPage} />

        </div>
      </div>

    </div>
  );
}

export default DestinationDetails;
