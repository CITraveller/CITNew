import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaStar } from "react-icons/fa";
import InquiryForm from "./InquiryForm";
import QuoteModal from "./QuoteModal";
import Button from "./ui/Button";
import Heading from "./ui/Heading";
import Section from "./ui/Section";
import { packageService } from "../services/packageService";
import { uploadUrl } from "../utils/imageUrl";

function TourCard({ pkg, onGetQuote }) {
  const navigate = useNavigate();
  if (!pkg) return null;

  const price = parseInt(pkg.price) || 0;
  const discountedPrice =
    pkg.discount > 0 ? Math.round(price * (1 - pkg.discount / 100)) : null;
  const displayPrice = discountedPrice ?? price;
  const rating =
    pkg.review_count > 0
      ? parseFloat(pkg.calculated_rating).toFixed(1)
      : pkg.hotel_rating
      ? parseFloat(pkg.hotel_rating).toFixed(1)
      : "0.0";

  return (
    <div className="ft-card" onClick={() => navigate(`/package/${pkg.slug || pkg.id}`)}>
      <div className="ft-card-img">
        <img src={uploadUrl(pkg.image)} alt={pkg.title} />
        {pkg.discount > 0 && (
          <span className="ft-badge">-{pkg.discount}% OFF</span>
        )}
      </div>
      <div className="ft-card-body">
        <h3 className="ft-card-title">{pkg.title}</h3>
        <div className="ft-detail-list">
          <div className="ft-detail-item">
            <span>Duration</span>
            <strong>{pkg.days} days</strong>
          </div>
          <div className="ft-detail-item">
            <span>Rating</span>
            <strong className="ft-rating">
              <FaStar aria-hidden="true" />
              {rating}
            </strong>
          </div>
        </div>
        <div className="ft-price-row">
          {pkg.discount > 0 && (
            <span className="ft-price-old">
              From Rs. {price.toLocaleString("en-IN")}
            </span>
          )}
          <span className="ft-price-main">
            Rs. {displayPrice.toLocaleString("en-IN")}
          </span>
          <span className="ft-price-per">per person</span>
        </div>
        <button
          type="button"
          className="ft-quote-btn"
          onClick={(e) => {
            e.stopPropagation();
            onGetQuote(pkg);
          }}
        >
          Get Quote
        </button>
      </div>
    </div>
  );
}

/**
 * Props:
 *   title           – section heading
 *   subtitle        – section subheading
 *   destinationType – "Domestic" | "International" — filters packages server-side
 *   viewAllLabel    – button label (default "View All Tours")
 *   viewAllPath     – where button navigates (default "/tours")
 */
function FeaturedPackagesRow({
  title,
  subtitle,
  destinationType,
  viewAllLabel = "View All Tours",
  viewAllPath = "/tours",
}) {
  const navigate = useNavigate();
  const [allPackages, setAllPackages] = useState([]);
  const [activeTab, setActiveTab] = useState(null);
  const [tabs, setTabs] = useState([]);
  const [inquiryPkg, setInquiryPkg] = useState(null);

  useEffect(() => {
    const filters = { featured: "true" };
    if (destinationType) filters.destinationType = destinationType;

    packageService
      .list(filters, 1, 100)
      .then((res) => {
        const packages = Array.isArray(res) ? res : (res?.data ?? []);
        setAllPackages(packages);

        const destMap = new Map();
        packages.forEach((pkg) => {
          if (pkg.destination && !destMap.has(pkg.destination)) {
            destMap.set(pkg.destination, true);
          }
        });
        const destList = [...destMap.keys()].slice(0, 5);
        setTabs(destList);
        if (destList.length > 0) setActiveTab(destList[0]);
      })
      .catch((err) => console.error(err));
  }, [destinationType]);

  const visiblePackages = activeTab
    ? allPackages
        .filter((pkg) => pkg.destination?.toLowerCase() === activeTab.toLowerCase())
        .slice(0, 3)
    : allPackages.slice(0, 3);

  if (!allPackages.length) return null;

  return (
    <Section variant="white" className="featured-tours-section">
      <div className="ft-header-row">
        <Heading title={title} subtitle={subtitle} />
      </div>

      <div className="ft-tab-row">
        <div className="ft-tabs">
          {tabs.map((dest) => (
            <button
              key={dest}
              className={`ft-tab${activeTab === dest ? " ft-tab-active" : ""}`}
              onClick={() => setActiveTab(dest)}
              type="button"
            >
              {dest}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate(viewAllPath)}>
          {viewAllLabel}
        </Button>
      </div>

      {visiblePackages.length > 0 ? (
        <div className="ft-cards-grid">
          {visiblePackages.map((pkg) => (
            <TourCard key={pkg.id} pkg={pkg} onGetQuote={setInquiryPkg} />
          ))}
        </div>
      ) : (
        <p className="ft-empty">No tours available yet.</p>
      )}

      <QuoteModal
        open={Boolean(inquiryPkg)}
        title="Get a Free Quote"
        subtitle={inquiryPkg?.title}
        onClose={() => setInquiryPkg(null)}
      >
        {inquiryPkg && (
          <InquiryForm
            packageName={inquiryPkg.title}
            packageId={inquiryPkg.id}
            destination={inquiryPkg.destination}
            onClose={() => setInquiryPkg(null)}
          />
        )}
      </QuoteModal>
    </Section>
  );
}

export default FeaturedPackagesRow;
