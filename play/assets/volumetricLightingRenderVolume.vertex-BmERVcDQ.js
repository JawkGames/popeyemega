import{G as e,J as t,K as n,en as r,q as i}from"./index-B6LRs4Zg.js";var a=`volumetricLightingRenderVolumeVertexShader`,o=`#include<__decl__sceneVertex>
#include<__decl__meshVertex>
attribute vec3 position;varying vec4 vWorldPos;void main(void) {vec4 worldPos=world*vec4(position,1.0);vWorldPos=worldPos;gl_Position=viewProjection*worldPos;}
`;r.ShadersStore[a]||(r.ShadersStore[a]=o);var s=[t,n,i,e];for(let e of s)r.IncludesShadersStore[e.name]||(r.IncludesShadersStore[e.name]=e.shader);var c={name:a,shader:o};export{c as volumetricLightingRenderVolumeVertexShader};