import './welcome-section.css';

type WelcomeSectionProps = {
  heading: string;
  description: string;
  buttonText: string;
  buttonLink: string;
};

export default function WelcomeSection({
  heading,
  description,
  buttonText,
  buttonLink,
}: WelcomeSectionProps) {
  return (
    <section className="welcome-section">
      <div className="welcome-section__container">
        <h2 className="welcome-section__heading">
          {heading}
        </h2>

        <p className="welcome-section__description">
          {description}
        </p>

        <a
          href={buttonLink}
          className="welcome-section__button"
        >
          {buttonText}
        </a>
      </div>
    </section>
  );
}