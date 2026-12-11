import React from 'react';
import Hero from '../components/landing/Hero';
import PopularCourses from '../components/landing/PopularCourses';
import AITutorShowcase from '../components/landing/AITutorShowcase';
import CTA from '../components/landing/CTA';

const LandingPage = () => {
  return (
    <div className="overflow-hidden">
      <Hero />
      <PopularCourses />
      <AITutorShowcase />
      <CTA />
    </div>
  );
};

export default LandingPage;
