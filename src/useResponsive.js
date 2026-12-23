import { useState, useEffect } from "react";

/**
 * Custom hook to detect responsive screen size
 * Returns device type and breakpoint information
 */
export const useResponsive = () => {
  const [screenSize, setScreenSize] = useState(() => {
    if (typeof window === "undefined") return null;
    const width = window.innerWidth;
    return getScreenInfo(width);
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setScreenSize(getScreenInfo(width));
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return screenSize;
};

/**
 * Get screen information based on width
 */
function getScreenInfo(width) {
  return {
    width,
    isMobile: width < 768,
    isTablet: width >= 768 && width < 1024,
    isDesktop: width >= 1024,
    isLargeDesktop: width >= 1440,
    breakpoint: getBreakpoint(width),
    containerWidth: getContainerWidth(width),
    containerMaxWidth: getMaxWidth(width),
    gridColumns: getGridColumns(width),
    fontSize: {
      header: getHeaderFontSize(width),
      title: getTitleFontSize(width),
      body: getBodyFontSize(width),
      small: getSmallFontSize(width),
    },
    spacing: getSpacing(width),
    padding: getPadding(width),
  };
}

function getBreakpoint(width) {
  if (width < 480) return "xs";
  if (width < 768) return "sm";
  if (width < 1024) return "md";
  if (width < 1440) return "lg";
  return "xl";
}

function getContainerWidth(width) {
  if (width < 768) return "100%";
  if (width < 1024) return "90%";
  if (width < 1440) return "95%";
  return "90%";
}

function getMaxWidth(width) {
  if (width < 768) return "100%";
  if (width < 1024) return "900px";
  if (width < 1440) return "1200px";
  return "1400px";
}

function getGridColumns(width) {
  if (width < 480) return 1;
  if (width < 768) return 1;
  if (width < 1024) return 2;
  if (width < 1440) return 3;
  return 4;
}

function getHeaderFontSize(width) {
  if (width < 480) return 24;
  if (width < 768) return 28;
  if (width < 1024) return 36;
  if (width < 1440) return 42;
  return 48;
}

function getTitleFontSize(width) {
  if (width < 480) return 16;
  if (width < 768) return 18;
  if (width < 1024) return 22;
  if (width < 1440) return 26;
  return 28;
}

function getBodyFontSize(width) {
  if (width < 480) return 13;
  if (width < 768) return 14;
  if (width < 1024) return 15;
  if (width < 1440) return 16;
  return 17;
}

function getSmallFontSize(width) {
  if (width < 480) return 11;
  if (width < 768) return 12;
  if (width < 1024) return 13;
  return 14;
}

function getSpacing(width) {
  if (width < 480) return 8;
  if (width < 768) return 12;
  if (width < 1024) return 16;
  if (width < 1440) return 20;
  return 24;
}

function getPadding(width) {
  if (width < 480) return 12;
  if (width < 768) return 16;
  if (width < 1024) return 20;
  if (width < 1440) return 24;
  return 32;
}

/**
 * Custom hook to get responsive padding
 */
export const useResponsivePadding = () => {
  const screen = useResponsive();
  if (!screen) return { padding: "16px" };
  
  return {
    padding: `${screen.padding}px`,
    paddingX: `${screen.padding}px`,
    paddingY: `${screen.padding * 0.75}px`,
  };
};

/**
 * Custom hook to get responsive font sizes
 */
export const useResponsiveFont = () => {
  const screen = useResponsive();
  if (!screen) return screen?.fontSize;
  
  return screen.fontSize;
};

/**
 * Custom hook to get responsive gaps
 */
export const useResponsiveGap = () => {
  const screen = useResponsive();
  if (!screen) return 12;
  
  return screen.spacing;
};

/**
 * Utility function to get responsive styles
 */
export const getResponsiveStyle = (width, baseStyle) => {
  const screen = getScreenInfo(width);
  
  return {
    ...baseStyle,
    fontSize: screen.fontSize.body,
    padding: screen.padding,
  };
};
