// =====================================================================
//  BABYLON PARÇALARI — oyunun kullandığı Babylon.js sınıfları buradan alınır.
//  '@babylonjs/core' tamamı (~7 MB) yerine sadece gereken dosyalar paketlenir.
//  Yeni bir Babylon sınıfı lazım olursa buraya kendi dosya yolundan ekle.
// =====================================================================
export { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
export { Vector3, Vector4, Matrix, Quaternion } from '@babylonjs/core/Maths/math.vector.js';
export { Plane } from '@babylonjs/core/Maths/math.plane.js';
export { Constants } from '@babylonjs/core/Engines/constants.js';
export { Engine } from '@babylonjs/core/Engines/engine.js';
export { Scene } from '@babylonjs/core/scene.js';
export { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
export { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
export { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
export { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
export { Texture } from '@babylonjs/core/Materials/Textures/texture.js';
export { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
export { FresnelParameters } from '@babylonjs/core/Materials/fresnelParameters.js';
export { Mesh } from '@babylonjs/core/Meshes/mesh.js';
export { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder.js';
export { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
export { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
export { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js';
export { ParticleSystem } from '@babylonjs/core/Particles/particleSystem.js';
// Yan etkiler: thinInstance* yöntemleri Mesh'e buradan eklenir.
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
