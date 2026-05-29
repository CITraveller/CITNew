import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Hotel,
  MapPin,
  Phone,
  Star,
  Tag,
  Users,
  X,
} from "lucide-react";
import { WHATSAPP_NUMBER } from "../../../app/config";
import Button from "../../../components/ui/Button";
import Heading from "../../../components/ui/Heading";
import InquiryForm from "../../../components/InquiryForm";
import QuoteModal from "../../../components/QuoteModal";
import Section from "../../../components/ui/Section";
import { uploadUrl } from "../../../utils/imageUrl";
import { packageService } from "../../../services/packageService";
import SeoHead from "../../../seo/SeoHead";
import { breadcrumbSchema, packageProductSchema } from "../../../seo/schema";
import "./PackageDetailsPage.css";

function safeArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return typeof value === "string" ? [value] : [];
  }
}

function safeItinerary(value) {
  if (!value) return [];

  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildGalleryImages(pkg) {
  const rawImages = [
    ...safeArray(pkg.images),
    ...safeArray(pkg.gallery),
    ...safeArray(pkg.package_images),
    pkg.image,
  ].filter(Boolean);

  return [...new Set(rawImages)].slice(0, 4);
}

function splitPackageTypes(value) {
  return safeArray(value)
    .flatMap((item) => String(item).split(","))
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function shouldShowDayDescription(dayDescription, packageDescription) {
  if (!dayDescription) return false;
  const cleanDay = String(dayDescription).trim();
  const cleanPackage = String(packageDescription || "").trim();
  return cleanDay && cleanDay !== cleanPackage;
}

function StarRating({ value }) {
  const rating = parseFloat(value) || 0;

  return (
    <span className="pd-stars" aria-label={`${rating.toFixed(1)} star rating`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={14}
          fill={star <= Math.round(rating) ? "currentColor" : "none"}
        />
      ))}
      <span>{rating.toFixed(1)}</span>
    </span>
  );
}

function InfoItem({ icon: Icon, label, value }) {
  if (!value) return null;

  return (
    <div className="pd-info-item">
      <Icon size={18} />
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export default function PackageDetailsPage() {
  const { slug } = useParams();
  const id = slug;
  const navigate = useNavigate();

  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openDay, setOpenDay] = useState(0);
  const [quoteOpen, setQuoteOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    packageService
      .getById(id)
      .then(setPkg)
      .catch((err) => setError(err.message || "Failed to load package"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Section variant="white" className="pd-state-section">
        <div className="pd-state-card premium-card">
          <div className="pd-loading-spinner" />
          <p>Loading package...</p>
        </div>
      </Section>
    );
  }

  if (error || !pkg) {
    return (
      <Section variant="white" className="pd-state-section">
        <div className="pd-state-card premium-card">
          <h2>Package not found</h2>
          <p>{error}</p>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Go Back
          </Button>
        </div>
      </Section>
    );
  }

  const inclusions = safeArray(pkg.inclusions);
  const exclusions = safeArray(pkg.exclusions);
  const itinerary = safeItinerary(pkg.itinerary);
  const galleryImages = buildGalleryImages(pkg);
  const packageTypes = splitPackageTypes(pkg.package_type);
  const hasDiscount = Number(pkg.discount) > 0;
  const finalPrice = hasDiscount
    ? Math.round(Number(pkg.price || 0) * (1 - Number(pkg.discount) / 100))
    : Number(pkg.price || 0);

  const whatsappMessage = encodeURIComponent(
    `Hi! I'm interested in the package: "${pkg.title}" (${pkg.days}D/${pkg.nights}N). Please share details.`
  );
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`;

  return (
    <div className="pd-root">
      <SeoHead
        title={`${pkg.title} Tour Package`}
        description={pkg.description || `Book ${pkg.title} with CITraveller. Get custom itinerary, hotels, transfers and expert travel support.`}
        path={`/package/${pkg.slug || slug}`}
        image={galleryImages[0] ? uploadUrl(galleryImages[0]) : undefined}
        schema={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Tours", path: "/tours" },
            { name: pkg.title, path: `/package/${pkg.slug || slug}` },
          ]),
          packageProductSchema(
            { ...pkg, images: galleryImages.map(uploadUrl) },
            `/package/${pkg.slug || slug}`
          ),
        ]}
      />
      <Section variant="white" className="pd-hero-section">
        <button className="pd-back-link" type="button" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className={`pd-gallery pd-gallery-count-${Math.min(galleryImages.length, 4)}`}>
          {galleryImages.length ? (
            galleryImages.map((image, index) => (
              <div
                className={index === 0 ? "pd-gallery-main" : "pd-gallery-thumb"}
                key={`${image}-${index}`}
              >
                <img
                  src={uploadUrl(image)}
                  alt={`${pkg.title} ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  decoding="async"
                />
               </div>
            ))
          ) : (
            <div className="pd-image-fallback pd-gallery-empty">
              <MapPin size={42} />
            </div>
          )}
        </div>

        <div className="pd-hero-summary">
          <div className="pd-hero-copy">
            <div className="pd-badge-row">
              {hasDiscount ? <span className="pd-badge pd-badge-discount">{pkg.discount}% off</span> : null}
              {packageTypes.map((packageType) => (
                <span className="pd-badge pd-badge-category" key={packageType}>
                  <Tag size={14} /> {packageType}
                </span>
              ))}
            </div>
            <h1>{pkg.title}</h1>
            <div className="pd-hero-meta">
              {pkg.destination ? (
                <span>
                  <MapPin size={16} /> {pkg.destination}
                </span>
              ) : null}
              {pkg.hotel_rating > 0 ? <StarRating value={pkg.hotel_rating} /> : null}
            </div>
          </div>

          <div className="pd-highlight-grid">
            <InfoItem
              icon={Calendar}
              label="Duration"
              value={`${pkg.days} Days / ${pkg.nights} Nights`}
            />
            <InfoItem
              icon={Users}
              label="Travellers"
              value={pkg.max_travelers ? `Up to ${pkg.max_travelers}` : ""}
            />
            <InfoItem
              icon={Hotel}
              label="Hotel Rating"
              value={pkg.hotel_rating > 0 ? `${parseFloat(pkg.hotel_rating).toFixed(1)} star` : ""}
            />
          </div>
        </div>
      </Section>

      <Section variant="white" className="pd-overview-section">
        <div className="pd-content-grid">
          <article className="pd-main-stack">
            {pkg.description ? (
              <section className="pd-panel premium-card">
                <Heading
                  title="Package Overview"
                  subtitle="A clear look at the trip experience before you request a quote."
                />
                <p className="pd-description">{pkg.description}</p>
              </section>
            ) : null}

            {itinerary.length > 0 ? (
              <section className="pd-panel premium-card">
                <Heading
                  title="Itinerary"
                  subtitle="Review the planned route, stays, and daily travel flow."
                />

                <div className="pd-itinerary-list">
                  {itinerary.map((day, index) => {
                    const isOpen = openDay === index;
                    const dayNumber = day.day || index + 1;
                    const hotelName = day.hotelName || day.hotel;

                    return (
                      <article className="pd-day-card" key={`${dayNumber}-${index}`}>
                        <button
                          className={`pd-day-toggle${isOpen ? " is-open" : ""}`}
                          type="button"
                          onClick={() => setOpenDay(isOpen ? -1 : index)}
                        >
                          <span className="pd-day-number">Day {dayNumber}</span>
                          <span className="pd-day-heading">
                            <strong>{day.title || `Day ${dayNumber}`}</strong>
                            {day.location ? (
                              <span>
                                <MapPin size={13} /> {day.location}
                              </span>
                            ) : null}
                          </span>
                          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </button>

                        {isOpen ? (
                          <div className="pd-day-body">
                            {shouldShowDayDescription(day.description, pkg.description) ? (
                              <p>{day.description}</p>
                            ) : null}

                            <div className="pd-day-details">
                              {day.mealPlan && day.mealPlan !== "No Meals" ? (
                                <span>
                                  <Clock size={14} /> {day.mealPlan}
                                </span>
                              ) : null}
                              {hotelName ? (
                                <span className="pd-hotel-pill">
                                  <Hotel size={14} /> {hotelName}
                                </span>
                              ) : null}
                              {day.hotelCategory ? (
                                <span>
                                  <Star size={14} /> {day.hotelCategory}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {(inclusions.length > 0 || exclusions.length > 0) ? (
              <section className="pd-panel premium-card">
                <Heading
                  title="Inclusions and Exclusions"
                  subtitle="Know exactly what is covered before speaking with our travel team."
                />

                <div className="pd-list-grid">
                  <div>
                    <h3>Included</h3>
                    <ul className="pd-check-list">
                      {inclusions.map((item, index) => (
                        <li key={`${item}-${index}`}>
                          <Check size={16} /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3>Excluded</h3>
                    <ul className="pd-check-list">
                      {exclusions.map((item, index) => (
                        <li key={`${item}-${index}`}>
                          <X size={16} /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            ) : null}
          </article>

          <aside className="pd-side-stack">
            <section className="pd-quote-panel premium-card">
              {hasDiscount ? <span className="pd-badge pd-badge-discount">{pkg.discount}% off</span> : null}
              {hasDiscount ? <del>{formatPrice(pkg.price)}</del> : null}
              <strong>{formatPrice(finalPrice)}</strong>
              <span>per person</span>

              <div className="pd-quote-actions">
                <Button onClick={() => setQuoteOpen(true)} fullWidth>
                  Get Quote
                </Button>
                <Button
                  as="a"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  fullWidth
                >
                  <Phone size={16} /> WhatsApp
                </Button>
              </div>

              <div className="pd-side-divider" />
              <p className="pd-quote-note">Share your dates and traveller count for the best available price.</p>
            </section>
          </aside>
        </div>
      </Section>

      <QuoteModal
        open={quoteOpen}
        title="Get a Free Quote"
        subtitle={pkg.title}
        onClose={() => setQuoteOpen(false)}
      >
        <InquiryForm
          packageName={pkg.title}
          packageId={pkg.id}
          destination={pkg.destination}
          onClose={() => setQuoteOpen(false)}
        />
      </QuoteModal>
    </div>
  );
}
