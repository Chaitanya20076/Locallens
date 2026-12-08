import Hero from "./sections/Hero/Hero";
import Problem from "./sections/Problem/Problem";
import AboutLocalLens from "./sections/AboutLocalLens/AboutLocalLens";
import CategoriesShowcase from "./sections/CategoriesShowcase/CategoriesShowcase";
import Features from "./sections/Features/Features";
import Community from "./sections/Community/Community";
import FinalCTA from "./sections/FinalCTA/FinalCTA";

const Home = () => {
  return (
    <main className="home-page">
      <Hero />
      <Problem />
      <AboutLocalLens />
      <CategoriesShowcase />
      <Features />
      <Community />
      <FinalCTA />
    </main>
  );
};

export default Home;