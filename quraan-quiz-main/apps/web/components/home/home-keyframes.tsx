"use client";

export function HomeKeyframes() {
  return (
    <style>{`
      @keyframes hero-fade-up {
        from { opacity: 0; transform: translateY(1.25rem); }
        to   { opacity: 1; transform: translateY(0); }
      }
      .hero-in {
        opacity: 0;
        animation: hero-fade-up 0.75s ease-out forwards;
      }
      .hero-in-1 { animation-delay: 0ms; }
      .hero-in-2 { animation-delay: 120ms; }
      .hero-in-3 { animation-delay: 240ms; }
      .hero-in-4 { animation-delay: 380ms; }

      @keyframes circle-draw {
        from { stroke-dashoffset: 352; }
        to   { stroke-dashoffset: 88; }
      }
      .circle-draw {
        stroke-dashoffset: 352;
        animation: circle-draw 1.8s ease-out 0.6s forwards;
      }
    `}</style>
  );
}
