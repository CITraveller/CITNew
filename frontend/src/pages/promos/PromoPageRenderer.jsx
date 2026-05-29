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

function BaliWAIcon() {
  return (
    <svg viewBox="0 0 32 32" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M16 0C7.163 0 0 7.163 0 16c0 2.822.737 5.476 2.027 7.782L0 32l8.469-2.001A15.93 15.93 0 0016 32c8.837 0 16-7.163 16-16S24.837 0 16 0zm0 29.333a13.267 13.267 0 01-6.747-1.841l-.484-.287-5.027 1.188 1.213-4.893-.315-.503A13.227 13.227 0 012.667 16C2.667 8.636 8.636 2.667 16 2.667S29.333 8.636 29.333 16 23.364 29.333 16 29.333zm7.27-9.878c-.398-.199-2.355-1.162-2.72-1.295-.365-.133-.631-.199-.897.199-.266.398-1.029 1.295-1.261 1.561-.232.266-.465.299-.863.1-.398-.199-1.681-.619-3.203-1.977-1.184-1.057-1.983-2.362-2.215-2.76-.232-.398-.025-.613.174-.811.179-.178.398-.465.597-.698.199-.233.266-.399.398-.665.133-.266.066-.499-.033-.698-.1-.199-.897-2.162-1.229-2.96-.324-.777-.653-.672-.897-.684l-.765-.013c-.266 0-.698.1-1.063.499-.365.398-1.394 1.362-1.394 3.322s1.427 3.854 1.626 4.12c.199.266 2.808 4.287 6.803 6.013.951.411 1.693.656 2.271.839.954.304 1.823.261 2.509.158.765-.114 2.355-.962 2.688-1.892.333-.93.333-1.727.233-1.892-.099-.166-.365-.266-.763-.465z" />
    </svg>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`bali-faq-item${open ? " bali-faq-open" : ""}`}>
      <button type="button" className="bali-faq-q" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>{q}</span>
        <span className="bali-faq-icon">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="bali-faq-a">{a}</div>}
    </div>
  );
}

function StickyMobileCTA({ stickyLabel, stickyPrice, waHref, onQuote }) {
  return (
    <div className="bali-sticky-cta" role="complementary" aria-label="Quick booking bar">
      <div className="bali-sticky-price">
        <span className="bali-sticky-from">{stickyLabel}</span>
        <strong>
          {stickyPrice}
          {!String(stickyPrice).toLowerCase().includes("person") && <span>/person</span>}
        </strong>
      </div>
      <div className="bali-sticky-btns">
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="bali-sticky-wa" aria-label="Chat on WhatsApp">
          <BaliWAIcon />
        </a>
        <Button size="sm" onClick={onQuote}>
          Get Quote
        </Button>
      </div>
    </div>
  );
}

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

  const trustLines = Array.isArray(promo.hero_trust_lines) ? promo.hero_trust_lines : [];
  const experiences = Array.isArray(promo.experiences) ? promo.experiences : [];
  const whyItems = Array.isArray(promo.why_items) ? promo.why_items : [];
  const faqs = Array.isArray(promo.faqs) ? promo.faqs : [];
  const testimonials = Array.isArray(promo.testimonials) ? promo.testimonials : [];

  const pkgFilters = promo.package_filters || {};
  const packageFilterApi = {
    destination: pkgFilters.destination || destName,
    ...(pkgFilters.featured ? { featured: String(pkgFilters.featured) } : {}),
    ...(pkgFilters.category ? { category: pkgFilters.category } : {}),
  };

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
            {trustLines.length > 0 && (
              <div className="bali-hero-trust">
                {trustLines.map((line) => (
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

      <div className="bali-trust-strip">
        <div className="container bali-trust-inner">
          <span>⭐ 4.8 Rated</span>
          <span>🛡️ Verified Hotels</span>
          <span>✈️ 5000+ Happy Travellers</span>
          <span>🔒 Secure Booking</span>
        </div>
      </div>

      {experiences.length > 0 && (
        <section className="bali-section bali-why-bali" aria-labelledby="promo-exp-heading">
          <div className="container">
            <div className="bali-section-hd">
              <h2 id="promo-exp-heading">Why {destName} Should Be Your Next Holiday</h2>
            </div>
            <div className="bali-exp-grid">
              {experiences.map((exp) => (
                <div className="bali-exp-card" key={exp.title}>
                  <span className="bali-exp-icon">{exp.icon}</span>
                  <h3>{exp.title}</h3>
                  <p>{exp.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div id="packages">
        <BaliPackageSection
          headingId="pkgs-heading"
          carouselId={`promo-pkg-${promo.slug}`}
          title={`Trending ${destName} Tour Packages`}
          subtitle={`Handpicked ${destName} packages for couples, families, and adventurers.`}
          filters={packageFilterApi}
          onGetQuote={openQuote}
          hideWhenEmpty={false}
          showEmptyState
          onGetCustomQuote={() => openQuote()}
        />
      </div>

      {whyItems.length > 0 && (
        <section className="bali-section bali-why-us" aria-labelledby="why-us-heading">
          <div className="container">
            <div className="bali-section-hd">
              <h2 id="why-us-heading">Why Choose CITraveller for {destName}?</h2>
            </div>
            <div className="bali-why-grid">
              {whyItems.map((item) => (
                <div className="bali-why-card" key={item.title}>
                  <span className="bali-why-icon">{item.icon}</span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {testimonials.length > 0 && (
        <section className="bali-section bali-testimonials" aria-labelledby="testi-heading">
          <div className="container">
            <div className="bali-section-hd">
              <h2 id="testi-heading">What Our Guests Say</h2>
            </div>
            <div className="bali-testi-grid">
              {testimonials.map((t) => (
                <div className="bali-testi-card" key={t.name}>
                  <div className="bali-testi-stars">{"★".repeat(t.rating || 5)}</div>
                  <p className="bali-testi-text">&ldquo;{t.text}&rdquo;</p>
                  <div className="bali-testi-author">
                    <div className="bali-testi-avatar">{t.name[0]}</div>
                    <div>
                      <strong>{t.name}</strong>
                      <span>
                        {t.city} · {t.trip}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="bali-section bali-faq-section" aria-labelledby="faq-heading">
          <div className="container bali-faq-inner">
            <div className="bali-section-hd">
              <h2 id="faq-heading">{destName} Travel FAQs</h2>
            </div>
            <div className="bali-faq-list">
              {faqs.map((faq) => (
                <FaqItem key={faq.q} q={faq.q} a={faq.a} />
              ))}
            </div>
          </div>
        </section>
      )}

      <StickyMobileCTA
        stickyLabel={promo.sticky_label || `${destName} from`}
        stickyPrice={promo.sticky_price || "—"}
        waHref={waHref}
        onQuote={() => openQuote()}
      />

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
