import { useEffect, useState } from "react";

interface ResponsiveState {
  isMobile: boolean;
  isDesktop: boolean;
}

function useResponsive(): ResponsiveState {
  const [responsiveState, setResponsiveState] = useState<ResponsiveState>({
    isMobile: false,
    isDesktop: true,
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)");
    
    const handleResize = () => {
      setResponsiveState({
        isMobile: mediaQuery.matches,
        isDesktop: !mediaQuery.matches,
      });
    };

    // Initial check
    handleResize();

    // Add event listener for resize
    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, []);

  return responsiveState;
}

export default useResponsive;

