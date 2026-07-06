import React, { useEffect, useRef } from 'react';

interface StadiumBackgroundProps {
  quality: 'Low' | 'Medium' | 'High';
}

export const StadiumBackground: React.FC<StadiumBackgroundProps> = ({ quality }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Particles and lighting variables based on quality
    const maxParticles = quality === 'High' ? 120 : quality === 'Medium' ? 60 : 25;
    const maxFlashbulbs = quality === 'High' ? 40 : quality === 'Medium' ? 20 : 8;

    const particles: { x: number; y: number; size: number; speedY: number; speedX: number; alpha: number; maxAlpha: number; fadeSpeed: number }[] = [];
    const flashbulbs: { x: number; y: number; alpha: number; scale: number; speed: number }[] = [];
    
    // Floodlights - 4 corners of the stadium
    const floodlights = [
      { x: width * 0.15, y: height * 0.2, angle: 0.8, swingRange: 0.25, swingSpeed: 0.005, beamWidth: 45, maxOpacity: 0.4 },
      { x: width * 0.35, y: height * 0.15, angle: 1.1, swingRange: 0.2, swingSpeed: 0.007, beamWidth: 35, maxOpacity: 0.35 },
      { x: width * 0.65, y: height * 0.15, angle: 2.0, swingRange: 0.2, swingSpeed: 0.006, beamWidth: 35, maxOpacity: 0.35 },
      { x: width * 0.85, y: height * 0.2, angle: 2.3, swingRange: 0.25, swingSpeed: 0.004, beamWidth: 45, maxOpacity: 0.4 }
    ];

    // Initialize particles
    for (let i = 0; i < maxParticles; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2.5 + 0.5,
        speedY: -(Math.random() * 0.5 + 0.1),
        speedX: Math.random() * 0.6 - 0.3,
        maxAlpha: Math.random() * 0.6 + 0.2,
        alpha: Math.random() * 0.5,
        fadeSpeed: Math.random() * 0.005 + 0.002
      });
    }

    // Initialize crowd flashbulbs (twinkling camera flashes in the stadium seats)
    for (let i = 0; i < maxFlashbulbs; i++) {
      flashbulbs.push({
        x: Math.random() * width,
        y: height * (0.45 + Math.random() * 0.35), // Crowd located mid-level
        alpha: Math.random(),
        scale: Math.random() * 1.5 + 0.5,
        speed: 0.02 + Math.random() * 0.06
      });
    }

    // Ball Animation parameters
    let ballAngle = 0;
    let stadiumPulse = 0;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      
      // Relocate floodlights on resize
      floodlights[0].x = width * 0.15; floodlights[0].y = height * 0.2;
      floodlights[1].x = width * 0.35; floodlights[1].y = height * 0.15;
      floodlights[2].x = width * 0.65; floodlights[2].y = height * 0.15;
      floodlights[3].x = width * 0.85; floodlights[3].y = height * 0.2;
    };

    window.addEventListener('resize', handleResize);

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      stadiumPulse += 0.002;
      ballAngle += 0.005;

      // 1. STADIUM BACKGROUND GRADIENT (Deep stadium night blue-indigo)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#060814'); // Abyss deep space
      skyGrad.addColorStop(0.4, '#0D1129'); // Floodlight haze
      skyGrad.addColorStop(0.7, '#141E3D'); // Turf reflection
      skyGrad.addColorStop(1, '#0A0E21');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. DRAW FLOODLIGHT VOLUMETRIC BEAMS (Sweeping light beams)
      if (quality !== 'Low') {
        floodlights.forEach((light, idx) => {
          // Swing back and forth
          const currentAngle = light.angle + Math.sin(Date.now() * light.swingSpeed) * light.swingRange;
          
          ctx.save();
          ctx.translate(light.x, light.y);
          ctx.rotate(currentAngle);

          // Render light cone using custom gradient
          const coneGrad = ctx.createLinearGradient(0, 0, 0, height * 1.2);
          const activeOpacity = light.maxOpacity * (0.8 + Math.sin(Date.now() * 0.003 + idx) * 0.2);
          
          coneGrad.addColorStop(0, `rgba(180, 210, 255, ${activeOpacity})`);
          coneGrad.addColorStop(0.3, `rgba(140, 185, 255, ${activeOpacity * 0.45})`);
          coneGrad.addColorStop(0.7, `rgba(100, 150, 255, ${activeOpacity * 0.15})`);
          coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-light.beamWidth, height * 1.2);
          ctx.lineTo(light.beamWidth, height * 1.2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }

      // 3. DRAW THE STADIUM STANDS (Outline & Crowd shadow layers)
      ctx.fillStyle = 'rgba(5, 7, 18, 0.65)';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.45);
      ctx.quadraticCurveTo(width * 0.5, height * 0.65, width, height * 0.45);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Draw green turf highlights at the bottom
      const turfGrad = ctx.createLinearGradient(0, height * 0.6, 0, height);
      turfGrad.addColorStop(0, 'rgba(11, 83, 39, 0.0)');
      turfGrad.addColorStop(0.5, 'rgba(13, 110, 43, 0.15)');
      turfGrad.addColorStop(1, 'rgba(15, 140, 50, 0.4)');
      ctx.fillStyle = turfGrad;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.65);
      ctx.quadraticCurveTo(width * 0.5, height * 0.78, width, height * 0.65);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // 4. DRAW TWINKLING FLASHBULBS
      flashbulbs.forEach((fb) => {
        fb.alpha += fb.speed;
        if (fb.alpha > 1) {
          fb.alpha = 1;
          fb.speed = -Math.abs(fb.speed);
        } else if (fb.alpha < 0) {
          fb.alpha = 0;
          fb.speed = Math.random() * 0.05 + 0.01;
          // Random relocation to keep crowd dynamic
          fb.x = Math.random() * width;
          fb.y = height * (0.45 + Math.random() * 0.25);
        }

        if (fb.alpha > 0.15) {
          const size = fb.scale * fb.alpha * 4;
          
          // Outer glow
          const radial = ctx.createRadialGradient(fb.x, fb.y, 0, fb.x, fb.y, size * 2);
          radial.addColorStop(0, `rgba(255, 255, 255, ${fb.alpha * 0.9})`);
          radial.addColorStop(0.4, `rgba(224, 242, 254, ${fb.alpha * 0.4})`);
          radial.addColorStop(1, 'rgba(255,255,255,0)');
          
          ctx.fillStyle = radial;
          ctx.beginPath();
          ctx.arc(fb.x, fb.y, size * 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Spark lines (plus shapes)
          ctx.strokeStyle = `rgba(255, 255, 255, ${fb.alpha * 0.85})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(fb.x - size, fb.y);
          ctx.lineTo(fb.x + size, fb.y);
          ctx.moveTo(fb.x, fb.y - size);
          ctx.lineTo(fb.x, fb.y + size);
          ctx.stroke();
        }
      });

      // 5. DRAW STADIUM FLOODLIGHT SPOTS ON MOUNT (Light housings at top)
      floodlights.forEach((light) => {
        // Draw the glowing physical source
        const glow = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, 35);
        glow.addColorStop(0, '#FFFFFF');
        glow.addColorStop(0.3, 'rgba(224, 242, 254, 0.9)');
        glow.addColorStop(0.8, 'rgba(14, 165, 233, 0.2)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(light.x, light.y, 45, 0, Math.PI * 2);
        ctx.fill();

        // Standard scaffold
        ctx.fillStyle = '#111827';
        ctx.fillRect(light.x - 12, light.y - 12, 24, 6);
      });

      // 6. FLOATING DUST PARTICLES
      ctx.fillStyle = 'rgba(14, 165, 233, 0.6)';
      particles.forEach((p) => {
        p.y += p.speedY;
        p.x += p.speedX;
        
        // Flicker / fade animation
        p.alpha += p.fadeSpeed;
        if (p.alpha > p.maxAlpha || p.alpha < 0) {
          p.fadeSpeed = -p.fadeSpeed;
        }

        // Wrap around bounds
        if (p.y < 0) {
          p.y = height;
          p.x = Math.random() * width;
        }
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;

        ctx.fillStyle = `rgba(224, 242, 254, ${Math.max(0, p.alpha)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 7. CINEMATIC FLOAT-Y BALL DECORATION AT MAIN COVERS (Center side)
      if (quality !== 'Low') {
        const bX = width * 0.5;
        const bY = height * 0.35 + Math.sin(Date.now() * 0.0012) * 20;
        const radius = 65;

        ctx.save();
        ctx.translate(bX, bY);
        ctx.rotate(ballAngle);

        // Ball Shadow below it
        const shadowGrad = ctx.createRadialGradient(0, radius + 25, 0, 0, radius + 25, radius * 1.5);
        shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
        shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shadowGrad;
        ctx.save();
        ctx.scale(1, 0.15);
        ctx.beginPath();
        ctx.arc(0, (radius + 25) / 0.15, radius * 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Outer glow aura of the ball
        const aura = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 2.2);
        aura.addColorStop(0, 'rgba(239, 68, 68, 0.05)');
        aura.addColorStop(0.5, 'rgba(239, 68, 68, 0.15)');
        aura.addColorStop(0.8, 'rgba(251, 191, 36, 0.05)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Draw Leather Ball Sphere
        const ballGrad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.1, 0, 0, radius);
        ballGrad.addColorStop(0, '#EF4444'); // Crimson Red highlighted side
        ballGrad.addColorStop(0.5, '#B91C1C'); // Deep Cherry
        ballGrad.addColorStop(0.9, '#7F1D1D'); // Crimson Shadow shadow
        ballGrad.addColorStop(1, '#450A0A'); // Back ambient shadow

        ctx.fillStyle = ballGrad;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();

        // Draw Ball Seam (3D spinning texture simulation)
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, radius * 0.18, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Seam stitching dashes
        ctx.strokeStyle = 'rgba(220, 220, 220, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, radius * 0.18, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]); // Reset

        // High gloss spec reflection spot
        const spec = ctx.createRadialGradient(-radius * 0.4, -radius * 0.4, 0, -radius * 0.4, -radius * 0.4, radius * 0.4);
        spec.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
        spec.addColorStop(0.5, 'rgba(255, 255, 255, 0.15)');
        spec.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = spec;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [quality]);

  return <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full object-cover pointer-events-none z-0" />;
};
