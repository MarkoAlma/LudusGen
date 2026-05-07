import React, { useEffect } from 'react';
import Background from '../Background';
import Navbar from './Navbar';
import Footer from './Footer';
import { useLocation } from 'react-router-dom';

export default function AppLayout({ children, hideNav = false, hideFooter = false }) {
  const location = useLocation();
  const isChat = location.pathname.startsWith('/chat');

  const isHome = location.pathname === '/';
  const isForum = location.pathname.startsWith('/forum');
  const isMarketplace = location.pathname.startsWith('/marketplace');
  const isAccountPage =
    location.pathname.startsWith('/profile') ||
    location.pathname.startsWith('/settings');
  const isAuthUtility =
    location.pathname.startsWith('/reset-password') ||
    location.pathname.startsWith('/verify-email');

  useEffect(() => {
    if (isChat) {
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.height = '100%';
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';
      document.documentElement.style.overflow = 'hidden';
      document.documentElement.style.height = '100%';
      document.documentElement.style.overscrollBehavior = 'none';
    } else {
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      document.documentElement.style.overflow = '';
      document.documentElement.style.height = '';
      document.documentElement.style.overscrollBehavior = '';
    }
    return () => {
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      document.documentElement.style.overflow = '';
      document.documentElement.style.height = '';
      document.documentElement.style.overscrollBehavior = '';
    };
  }, [isChat]);

  return (
    <>
      {!isForum && !isAuthUtility && !isAccountPage && <Background />}
      {!hideNav && <Navbar />}
      <main className={`relative ${
        isChat 
          ? 'ludus-chat-shell flex flex-col h-full overflow-hidden overscroll-none' 
          : `min-h-screen ${isHome || isMarketplace || isAuthUtility ? '' : 'pt-20 md:pt-24'}`
      }`}>
        {isChat ? (
          <div className="flex-1 min-h-0 w-full relative flex flex-col">
            {children}
          </div>
        ) : children}
      </main>
      {!isChat && !hideFooter && !isAuthUtility && <Footer />}
    </>
  );
}
