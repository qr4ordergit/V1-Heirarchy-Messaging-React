const supportsRefraction = typeof window !== "undefined" && "chrome" in window;

function LiquidGlassTop() {
  return (
    <>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter
          id="liquidGlass"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.008 0.012"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2" result="softNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="softNoise"
            scale="40"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>

      <div
        className={`chattingSectionTopBlur ${supportsRefraction ? "liquid" : ""}`}
        aria-hidden="true"
      />
    </>
  );
}

export default LiquidGlassTop;
