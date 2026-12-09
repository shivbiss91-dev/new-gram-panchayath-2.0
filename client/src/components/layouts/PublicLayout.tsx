import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../navigation/Navbar';
import { Footer } from '../navigation/Footer';
import { DemoModeNotice } from '../common/DemoModeNotice';

export const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-cyber-bg text-cyber-text">
      <Navbar />
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3">
          <DemoModeNotice compact />
        </div>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};
