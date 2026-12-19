import React from 'react';
import { useTilt } from '@/hooks/useTilt';

/**
 * 3D interactive glassmorphism card with cursor/touch tilt (~10-12 deg max)
 * and a dynamic moving glare highlight.
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 9,
  popZ = 10,
  disabled = false,
  style = {},
  ...props
}) {
  const tiltProps = useTilt({ maxTilt, popZ, scale: 1.015 });

  return (
    <div
      {...(disabled ? {} : tiltProps)}
      className={`glass-3d ${className}`}
      style={{
        ...(disabled ? {} : tiltProps.style),
        ...style,
      }}
      {...props}
    >
      <div className="tilt-glare" aria-hidden="true" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
