import React, { createContext, useContext } from "react";

export interface SkeletonContextType {
  showSkeletons: boolean;
}

export const SkeletonContext = createContext<SkeletonContextType>({
  showSkeletons: false,
});

export const useSkeleton = () => useContext(SkeletonContext);
