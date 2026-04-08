import { Canvas } from '@react-three/fiber';
import FluidParticles from './components/FluidParticles';

export default function App() {
  return (
    <>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 75 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          pointerEvents: 'none',
        }}
      >
        {/* <FluidParticles /> */}
        {/* <FluidParticles
          colorStart='#F2B880'
          colorEnd='#ff4400'
          variant='water'
        /> */}
        <FluidParticles
          colorStart='#966B9D'
          colorEnd='#0066ff'
          variant='water'
        />
      </Canvas>

      {/* UI Layer */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '2rem',
          color: 'white',
        }}
      >
        <h1>Fluid Cursor Particles</h1>
        <p>Move your mouse around 👀</p>
      </div>
    </>
  );
}
