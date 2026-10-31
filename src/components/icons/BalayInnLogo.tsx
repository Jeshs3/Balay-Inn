import React from 'react';

interface Props {
  size?: number | string;
  className?: string;
  withContainer?: boolean;
  alt?: string;
}

export const BalayInnLogo: React.FC<Props> = ({
  size = 36,
  className = '',
  alt = 'Balay-Inn Logo',
}) => {
  const dimension = typeof size === 'number' ? `${size}px` : size;

  return (
    <img
      src="/assets/aistudio/image_43c4cf15.png"
      alt={alt}
      width={typeof size === 'number' ? size : undefined}
      height={typeof size === 'number' ? size : undefined}
      style={{ width: dimension, height: dimension }}
      className={`shrink-0 select-none object-contain rounded-full shadow-2xs ${className}`}
      loading="eager"
    />
  );
};

export default BalayInnLogo;
