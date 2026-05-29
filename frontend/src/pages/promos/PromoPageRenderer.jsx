import "./BaliPromoPage.css";
import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { WHATSAPP_NUMBER } from "../../app/config";
import QuoteModal from "../../components/QuoteModal";
import InquiryForm from "../../components/InquiryForm";
import Button from "../../components/ui/Button";
import BaliPackageSection from "../../components/promos/BaliPackageSection";
import SeoHead from "../../seo/SeoHead";
import { uploadUrl } from "../../utils/imageUrl";

function resolveSlideSrc(src) {
  if (!src) return "";
  if (/^https?:\/\//i.test(src)) return src;
  if (src.startsWith("/uploads/")) return uploadUrl(src.replace(/^\/uploads\//, ""));
  return uploadUrl(src);
}

const BALI_FAMILY_FILTERS = { destination: "Bali", category: "Family" };
const BALI_HONEYMOON_FILTERS = { destination: "Bali", category: "Honeymoon" };

/**
 * Renders a promo landing page from admin-managed config.
 */
export default function PromoPageRenderer({ promo }) {
  const destName = promo.destination_filter || promo.title || "Destination";
  const slides =
    Array.isArray(promo.hero_slides) && promo.hero_slides.length > 0
      ? promo.hero_slides.map((s, i) => ({
          src: resolveSlideSrc(s.src),
          pos: s.pos || "50% 40%",
          label: s.label || `Slide ${i + 1}`,
        }))
      : [{ src: "", pos: "50% 40%", label: destName }];

  const waMsg = encodeURIComponent(
    promo.wa_message || `Hi CITraveller! I'm interested in ${destName} tour packages.`
  );
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMsg}`;

  const [activeSlide, setActiveSlide] = useState(0);
  const [showQuote, setShowQuote] = useState(false);
  const [quotePkg, setQuotePkg] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    timerRef.current = setInterval(
      () => setActiveSlide((c) => (c + 1) % slides.length),
      4800
    );
    return () => clearInterval(timerRef.current);
  }, [slides.length]);

  useEffect(() => {
    document.documentElement.classList.add("bali-promo-page-active");
    return () => document.documentElement.classList.remove("bali-promo-page-active");
  }, []);

  const openQuote = useCallback((pkg = null) => {
    setQuotePkg(pkg);
    setShowQuote(true);
  }, []);
  const closeQuote = useCallback(() => {
    setShowQuote(false);
    setQuotePkg(null);
  }, []);

  const seoImage = promo.seo_image ? resolveSlideSrc(promo.seo_image) : slides[0]?.src;

  return (
    <div className="bali-promo-page">
      <SeoHead
        title={promo.seo_title || `${promo.title} | CITraveller`}
        description={promo.seo_description || `Explore ${destName} tour packages with CITraveller.`}
        path={`/promos/${promo.slug}`}
        image={seoImage}
        type="website"
      />

      <section className="bali-hero" aria-label={`${destName} tour packages hero`}>
        <div className="bali-hero-bg" aria-hidden="true">
          {slides.map((slide, i) =>
            slide.src ? (
              <img
                key={slide.label + i}
                src={slide.src}
                alt=""
                className={`bali-hero-img${i === activeSlide ? " bali-hero-img--active" : ""}`}
                style={{ objectPosition: slide.pos }}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
              />
            ) : (
              <div
                key={slide.label + i}
                className={`bali-hero-img bali-hero-img--placeholder${i === activeSlide ? " bali-hero-img--active" : ""}`}
              />
            )
          )}
        </div>
        <div className="bali-hero-overlay" aria-hidden="true" />

        {slides.length > 1 && (
          <div className="bali-hero-dots" aria-label="Change hero slide">
            {slides.map((slide, i) => (
              <button
                key={slide.label}
                type="button"
                className={i === activeSlide ? "is-active" : ""}
                onClick={() => {
                  setActiveSlide(i);
                  clearInterval(timerRef.current);
                }}
                aria-label={`Show ${slide.label}`}
                aria-pressed={i === activeSlide}
              />
            ))}
          </div>
        )}

        <div className="container hero-grid">
          <div className="hero-content">
            {promo.hero_eyebrow && (
              <div className="bali-hero-eyebrow">
                <span className="bali-hero-eyebrow-dot" />
                {promo.hero_eyebrow}
              </div>
            )}
            <h1>
              <span className="bali-hero-h1-main">{promo.hero_headline_main || promo.title}</span>
              {promo.hero_headline_price && (
                <span className="bali-hero-h1-price">{promo.hero_headline_price}</span>
              )}
            </h1>
            {promo.hero_subcopy && <p className="bali-hero-sub">{promo.hero_subcopy}</p>}
            {Array.isArray(promo.hero_trust_lines) && promo.hero_trust_lines.length > 0 && (
              <div className="bali-hero-trust">
                {promo.hero_trust_lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            )}
            <div className="hero-actions">
              <Button size="lg" onClick={() => openQuote()}>
                Plan My {destName} Trip <ArrowRight size={18} aria-hidden="true" />
              </Button>
              <Button as="a" href={waHref} target="_blank" rel="noopener noreferrer" variant="ghost" size="lg">
                WhatsApp Expert
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div id="packages">
        <BaliPackageSection
          headingId="bali-honeymoon-heading"
          carouselId={`promo-honeymoon-${promo.slug}`}
          title="Trending Bali Honeymoon"
          subtitle="Discover romantic Bali honeymoon packages with the same carousel style and experience as domestic destination pages."
          filters={BALI_HONEYMOON_FILTERS}
          onGetQuote={openQuote}
        />
        <BaliPackageSection
          headingId="bali-family-heading"
          carouselId={`promo-family-${promo.slug}`}
          title="Trending Bali Family Tour Packages"
          subtitle="Explore family-friendly Bali tours in the same domestic-destination carousel and section design."
          filters={BALI_FAMILY_FILTERS}
          onGetQuote={openQuote}
        />
      </div>

      <QuoteModal
        open={showQuote}
        title={quotePkg ? `Get Quote — ${quotePkg.title}` : `Plan Your ${destName} Trip`}
        subtitle="We'll call you within 2 hours with a custom quote"
        onClose={closeQuote}
      >
        <InquiryForm
          packageName={quotePkg?.title || `${destName} Tour Package`}
          packageId={quotePkg?.id || null}
          destination={destName}
          onClose={closeQuote}
        />
      </QuoteModal>
    </div>
  );
}
