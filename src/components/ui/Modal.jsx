import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { tokens } from '../../styles/tokens';

const MotionDiv = motion.div;

export default function Modal({ isOpen, onClose, children, className = '' }) {
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div 
          className={className}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: tokens.spacing[4],
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            isolation: 'isolate',
          }}
        >
          <MotionDiv
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: tokens.color.bg.overlay,
              backdropFilter: tokens.blur.glass,
            }}
          />
          <MotionDiv
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={tokens.transition.normal}
            style={{
              position: 'relative',
              zIndex: 10,
              width: '100%',
              maxWidth: '500px',
              backgroundColor: tokens.color.bg.surface1,
              border: `1px solid ${tokens.color.border.default}`,
              borderRadius: tokens.radius.xl,
              boxShadow: tokens.shadow.md,
              color: tokens.color.text.primary,
              fontFamily: tokens.font.family,
              maxHeight: 'calc(100dvh - 32px)',
              overflowY: 'auto',
              overflowX: 'hidden',
              overscrollBehavior: 'contain'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </MotionDiv>
        </div>
      )}
    </AnimatePresence>
    ,
    document.body
  );
}
