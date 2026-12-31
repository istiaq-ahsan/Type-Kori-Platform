import { useEffect, useRef } from "react";
import PropTypes from "prop-types";

export function RaceCanvas({ competitors, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.scale(ratio, ratio);
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#171A26";
    context.fillRect(0, 0, width, height);

    competitors.forEach((competitor, index) => {
      const y = 35 + index * 55;
      context.strokeStyle = "#7A829E";
      context.beginPath();
      context.moveTo(20, y);
      context.lineTo(width - 20, y);
      context.stroke();

      const x = 20 + (width - 60) * competitor.progress;
      context.fillStyle = competitor.color;
      context.fillRect(x, y - 10, 32, 20);
      context.fillStyle = "#E8EAF2";
      context.font = "12px Inter";
      context.fillText(competitor.name, x + 38, y + 4);
    });

    if (!reducedMotion) {
      context.fillStyle = "#2EE6C5";
      context.fillRect(width - 24, 20, 4, height - 40);
    }
  }, [competitors, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Type race track"
      className="h-64 w-full rounded-lg"
    />
  );
}

RaceCanvas.propTypes = {
  competitors: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      progress: PropTypes.number.isRequired,
      color: PropTypes.string.isRequired,
    }),
  ).isRequired,
  reducedMotion: PropTypes.bool.isRequired,
};
