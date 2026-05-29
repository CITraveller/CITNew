import { Link } from "react-router-dom";
import styled from "styled-components";
import { uploadUrl } from "../utils/imageUrl";

const InternationalCard = styled(Link)`
  position: relative;
  display: block;
  border-radius: 14px;
  overflow: hidden;
  width: 100%;
  height: 260px;
  text-decoration: none;
  box-shadow: var(--shadow-soft);
  transition: transform 0.3s ease, box-shadow 0.3s ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 18px 36px rgba(0, 0, 0, 0.16);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

const Overlay = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  top: 0;
  padding: 18px;
  background: linear-gradient(
    to top,
    rgba(0, 0, 0, 0.82) 0%,
    rgba(0, 0, 0, 0.28) 48%,
    transparent 72%
  );
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
`;

const Title = styled.h3`
  color: #ffffff;
  font-size: 18px;
  font-weight: 700;
  margin: 0;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  line-height: 1.2;
  text-align: left;
  width: 100%;
`;

function DestinationCard({
  destination,
  compact = false,
  className = "",
  image,
  title,
  subtitle,
}) {
  const destinationId = destination?.id;
  const destinationSlug = destination?.slug || destinationId;
  const destinationTitle = title || destination?.name;
  const destinationSubtitle = subtitle || destination?.country;
  const imageUrl =
    image ||
    destination?.image ||
    uploadUrl(destination?.image_url);

  if (compact) {
    return (
      <Link
        to={`/destinations/${destinationSlug}`}
        className={`tile-card small ${className}`.trim()}
      >
        <img src={imageUrl} alt={destinationTitle} />
        <div className="tile-overlay">
          <h3>{destinationTitle}</h3>
          <p>{destinationSubtitle}</p>
        </div>
      </Link>
    );
  }

  return (
    <InternationalCard
      to={`/destinations/${destinationSlug}`}
      className={className}
    >
      <img src={imageUrl} alt={destinationTitle} />
      <Overlay>
        <Title>{destinationTitle}</Title>
      </Overlay>
    </InternationalCard>
  );
}

export default DestinationCard;
