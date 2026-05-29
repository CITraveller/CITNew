import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaChevronLeft, FaChevronRight, FaStar } from "react-icons/fa";
import { packageService } from "../../services/packageService";
import { uploadUrl } from "../../utils/imageUrl";
import Button from "../ui/Button";

function BaliPackageCard({ pkg, onGetQuote }) {
  const navigate = useNavigate();
  const price = parseInt(pkg.price, 10) || 0;
  const discounted = pkg.discount > 0 ? Math.round(price * (1 - pkg.discount / 100)) : null;
  const display = discounted ?? price;
  const rating =
    pkg.review_count > 0
      ? parseFloat(pkg.calculated_rating).toFixed(1)
      : pkg.hotel_rating
        ? parseFloat(pkg.hotel_rating).toFixed(1)
        : null;

  return (
    <article className="bali-pkg-card" role="listitem">
      <div
        className="bali-pkg-img"
        onClick={() => navigate(`/package/${pkg.slug || pkg.id}`)}
      >
        <img src={uploadUrl(pkg.image)} alt={pkg.title} loading="lazy" decoding="async" />
        {pkg.discount > 0 && <span className="bali-pkg-disc">-{pkg.discount}% OFF</span>}
      </div>
      <div className="bali-pkg-body">
        <h3
          className="bali-pkg-title"
          onClick={() => navigate(`/package/${pkg.slug || pkg.id}`)}
        >
          {pkg.title}
        </h3>
        <div className="bali-pkg-meta">
          {rating && (
            <span className="bali-pkg-rating">
              <FaStar aria-hidden="true" />
              {rating}
            </span>
          )}
          {rating && <span className="bali-pkg-meta-sep" aria-hidden="true">|</span>}
          <span className="bali-pkg-dur">
            {pkg.days}D / {pkg.nights}N
          </span>
        </div>
        {discounted != null && pkg.discount > 0 && (
          <span className="bali-pkg-price-old">Rs. {price.toLocaleString("en-IN")}</span>
        )}
        <div className="bali-pkg-price-row">
          <span className="bali-pkg-price-new">Rs. {display.toLocaleString("en-IN")}</span>
          <span className="bali-pkg-price-pp">per person</span>
        </div>
        <button
          type="button"
          className="bali-pkg-quote-btn"
          onClick={(e) => {
            e.stopPropagation();
            onGetQuote(pkg);
          }}
        >
          Get Quote
        </button>
      </div>
    </article>
  );
}

/**
 * Horizontal package row for the Bali promo page (matches domestic destination scroller UI).
 */
export default function BaliPackageSection({
  title,
  subtitle,
  headingId,
  carouselId,
  filters,
  onGetQuote,
  hideWhenEmpty = true,
  showEmptyState = false,
  onGetCustomQuote,
}) {
  const trackRef = useRef(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    packageService
      .listPaginated(filters, 1, 12)
      .then(({ data }) => {
        if (active) setPackages(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError("Unable to load packages right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    filters.destination,
    filters.featured,
    filters.category,
    filters.packageType,
  ]);

  const scroll = (dir) => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: dir * 270, behavior: "smooth" });
    }
  };

  if (!loading && !error && packages.length === 0 && hideWhenEmpty) {
    return null;
  }

  return (
    <section
      className="bali-section bali-pkgs-section"
      aria-labelledby={headingId}
    >
      <div className="container">
        <div className="bali-section-hd bali-section-hd--left">
          <h2 id={headingId}>{title}</h2>
          <p className="bali-section-sub bali-section-sub--left">{subtitle}</p>
        </div>

        {loading && (
          <div className="bali-pkg-loading" aria-live="polite">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bali-pkg-skeleton" aria-hidden="true" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="bali-pkg-error" role="alert">
            <p>{error}</p>
            <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && packages.length === 0 && showEmptyState && (
          <div className="bali-pkg-empty">
            <p className="bali-pkg-empty-icon">🌴</p>
            <h3>New Bali packages dropping soon!</h3>
            <p>Contact our experts to get a custom Bali quote tailored just for you.</p>
            {onGetCustomQuote && (
              <Button onClick={onGetCustomQuote}>Get a Custom Quote</Button>
            )}
          </div>
        )}

        {!loading && !error && packages.length > 0 && (
          <div className="bali-pkg-carousel-wrap">
            <button
              type="button"
              className="bali-pkg-carousel-btn bali-pkg-carousel-btn--prev"
              aria-label="Previous packages"
              onClick={() => scroll(-1)}
            >
              <FaChevronLeft aria-hidden="true" />
            </button>
            <div
              ref={trackRef}
              className="bali-pkg-carousel"
              id={carouselId}
              role="list"
              aria-label={title}
            >
              {packages.map((pkg) => (
                <BaliPackageCard key={pkg.id} pkg={pkg} onGetQuote={onGetQuote} />
              ))}
            </div>
            <button
              type="button"
              className="bali-pkg-carousel-btn bali-pkg-carousel-btn--next"
              aria-label="Next packages"
              onClick={() => scroll(1)}
            >
              <FaChevronRight aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
