
import AboutHero from "./sections/AboutHero/AboutHero";
import WhyWeBuilt from "./sections/WhyWeBuilt/WhyWeBuilt";
import OurStory from "./sections/OurStory/OurStory";
import OurSolution from "./sections/OurSolution/OurSolution";
import VisionMission from "./sections/VisionMission/VisionMission";
import MeetTheTeam from "./sections/MeetTheTeam/MeetTheTeam";
import OurCommunity from "./sections/OurCommunity/OurCommunity";
import FinalCTA from "./sections/FinalCTA/FinalCTA";

const About = () => {
  return (
    <main className="about-page">
      <AboutHero />
      <WhyWeBuilt />
      <OurStory />
      <OurSolution />
      <VisionMission />
      <MeetTheTeam />
      <OurCommunity />
      <FinalCTA />
    </main>
  );
};

export default About;
