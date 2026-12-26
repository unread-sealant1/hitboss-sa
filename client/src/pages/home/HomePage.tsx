import { RefreshCw } from "lucide-react";
import { PageLoader } from "../../components/Feedback";
import { Seo } from "../../components/Seo";
import { useAsync } from "../../hooks/useAsync";
import { getHome } from "../../services/public";
import { ArtistIntro } from "./ArtistIntro";
import { BalconyMixSection } from "./BalconyMixSection";
import { BookingCta } from "./BookingCta";
import { CollaboratorsSection } from "./CollaboratorsSection";
import { FeaturedRelease } from "./FeaturedRelease";
import { Hero } from "./Hero";
import { LatestReleases } from "./LatestReleases";
import { PressSection } from "./PressSection";
import { SelectedProductions } from "./SelectedProductions";
import { SocialSection } from "./SocialSection";
import { UpcomingAppearances } from "./UpcomingAppearances";
import { VideoShowcase } from "./VideoShowcase";

/** Home page: twelve immersive, individually composed sections driven by /api/home. */
export function HomePage() {
  const { data, loading, error, reload } = useAsync((signal) => getHome(signal), []);

  if (loading && !data) return <PageLoader label="Loading the movement" />;

  if (error && !data) {
    return (
      <div className="page-fallback">
        <Seo noIndex />
        <p className="eyebrow">
          <span className="eyebrow__mark" aria-hidden="true" />
          Connection interrupted
        </p>
        <h1 className="display-md">The site could not load right now.</h1>
        <p className="lead">{error}</p>
        <button type="button" className="btn btn--primary" onClick={reload}>
          <RefreshCw size={16} aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <>
      <Seo path="/" />
      <Hero site={data.settings.site} />
      <FeaturedRelease release={data.heroRelease} />
      <ArtistIntro />
      <LatestReleases releases={data.latestReleases} excludeId={data.heroRelease?.id ?? null} />
      <SelectedProductions productions={data.featuredProductions} />
      <VideoShowcase videos={data.videos} />
      <BalconyMixSection config={data.settings.balconyMix} />
      <UpcomingAppearances upcoming={data.upcomingEvents} recent={data.recentEvents} site={data.settings.site} />
      <CollaboratorsSection collaborators={data.collaborators} />
      <PressSection press={data.press} />
      <SocialSection socials={data.socials} />
      <BookingCta site={data.settings.site} />
    </>
  );
}
