
import React from 'react';

interface ContentLoaderProps {
  children: React.ReactNode;
}

const ContentLoader: React.FC<ContentLoaderProps> = ({ children }) => {
  return <>{children}</>;
};

export default ContentLoader;
