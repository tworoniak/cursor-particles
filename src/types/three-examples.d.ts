// declare module 'three/examples/jsm/misc/GPUComputationRenderer' {
//   import * as THREE from 'three';

//   export class GPUComputationRenderer {
//     constructor(sizeX: number, sizeY: number, renderer: THREE.WebGLRenderer);

//     createTexture(): THREE.DataTexture;

//     addVariable(
//       variableName: string,
//       computeFragmentShader: string,
//       initialValueTexture: THREE.Texture,
//     ): {
//       material: THREE.ShaderMaterial;
//       dependencies: any[];
//     };

//     setVariableDependencies(variable: any, dependencies: any[]): void;

//     init(): void;

//     compute(): void;

//     getCurrentRenderTarget(variable: any): THREE.WebGLRenderTarget;
//   }
// }
