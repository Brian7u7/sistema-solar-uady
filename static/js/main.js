import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import GUI from 'lil-gui';
import { bodies, getPosition } from './orbitalData.js';

// --- CONFIGURACIÓN BASE ---
const AU = 149.6e6; 
const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x010103);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 10000);
camera.position.set(0, 200, 400);

// --- RENDERERS ---
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
labelRenderer.domElement.style.pointerEvents = 'none';
container.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxDistance = 3000;

// --- EFECTOS DE POST-PROCESAMIENTO ---
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.threshold = 0.1;
bloomPass.strength = 1.5; 
bloomPass.radius = 0.5;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// --- FONDO ESTELAR (Alta Calidad) ---
const starsGeo = new THREE.BufferGeometry();
const starsCount = 10000;
const posArray = new Float32Array(starsCount * 3);
for(let i = 0; i < starsCount * 3; i++) {
    // Distribuir estrellas en una gran esfera de 8000 unidades
    posArray[i] = (Math.random() - 0.5) * 8000; 
}
starsGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const starsMat = new THREE.PointsMaterial({
    size: 1.5,
    color: 0xffffff,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true
});
const starMesh = new THREE.Points(starsGeo, starsMat);
scene.add(starMesh);

// --- LA TELA DEL ESPACIO-TIEMPO (Malla Masiva) ---
// Extendida a 4000x4000 y 250 segmentos para curvas ultra suaves
const gridSegments = 250; 
const spacetimeGeo = new THREE.PlaneGeometry(4000, 4000, gridSegments, gridSegments);
spacetimeGeo.rotateX(-Math.PI / 2);

const spacetimeMat = new THREE.MeshBasicMaterial({
    color: 0x00f2ff, 
    wireframe: true,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending
});
const spacetimeMesh = new THREE.Mesh(spacetimeGeo, spacetimeMat);
scene.add(spacetimeMesh);

// --- CONTROLES Y ESCALAS ---
const settings = { 
    timeScale: 2,        
    warpDepth: 40,       
    orbitScale: 0.5,     
    planetSizeBase: 1.5, 
    focus: 'Sol',        
    showLabels: true,
    showOrbits: true,
    bloomStrength: 1.5,
    showGrid: true,
    paused: false 
};

// --- CREACIÓN DE PLANETAS, ÓRBITAS Y ETIQUETAS ---
const planets = [];
const orbitLines = [];
let earthReference = null;
const textureLoader = new THREE.TextureLoader();

Object.keys(bodies).forEach(key => {
    const data = bodies[key];
    const isSun = key === 'sun';
    const isComet = key === 'halley';
    
    // Geometría de ALTA RESOLUCIÓN
    const geo = new THREE.SphereGeometry(1, 64, 64); 
    
    const matConfig = { 
        color: data.color, 
        emissive: data.emissive || 0x000000,
        emissiveIntensity: isSun ? 3 : (isComet ? 2 : 0.1), 
        roughness: isSun ? 0 : 0.6,
        metalness: 0.1
    };

    // Aplicar texturas si existen en orbitalData.js
    if (data.textureMap) {
        matConfig.map = textureLoader.load(data.textureMap);
        matConfig.color = 0xffffff; // Resetear color para que la textura brille correctamente
    }

    const mat = new THREE.MeshStandardMaterial(matConfig);
    const mesh = new THREE.Mesh(geo, mat);
    
    // Inclinación de la Tierra
    if (key === 'earth') mesh.rotation.z = 23.5 * Math.PI / 180;

    scene.add(mesh);

    // Líneas Orbitales (Resolución aumentada para órbitas excéntricas)
    if (!isSun && key !== 'moon') { 
        const points = [];
        const resolution = isComet ? 600 : 250; // El cometa necesita más puntos por su excentricidad
        for (let j = 0; j <= resolution; j++) {
            const p = getPosition(data, (j / resolution) * data.period);
            points.push(new THREE.Vector3(p.x / AU * 100, 0, p.z / AU * 100));
        }
        const orbitLine = new THREE.LineLoop(
            new THREE.BufferGeometry().setFromPoints(points), 
            new THREE.LineBasicMaterial({ color: data.color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })
        );
        scene.add(orbitLine);
        orbitLines.push(orbitLine);
    }

    const div = document.createElement('div');
    div.className = 'planet-label';
    div.innerHTML = `
        <h4>${data.name}</h4>
        ${data.e ? `<p>Exc: ${data.e}</p>` : ''}
    `;
    const label = new CSS2DObject(div);
    mesh.add(label);

    const planetObj = { key, mesh, data, labelDiv: div };
    planets.push(planetObj);
    
    if (key === 'earth') earthReference = planetObj;
});

const sunLight = new THREE.PointLight(0xffffee, 10000, 3000);
scene.add(sunLight);
scene.add(new THREE.AmbientLight(0x111122)); 

// --- VARIABLES DE SEGUIMIENTO FÍSICO DE CÁMARA ---
let time = 0;
const positionAttribute = spacetimeMesh.geometry.attributes.position;
let previousTargetPos = new THREE.Vector3();

// --- BUCLE DE SIMULACIÓN Y RENDERIZADO ---
function animate() {
    requestAnimationFrame(animate);
    if (!settings.paused) time += settings.timeScale;

    // 1. ACTUALIZAR FÍSICA Y POSICIONES
    planets.forEach(p => {
        // Rotación estelar y planetaria sobre su propio eje
        p.mesh.rotation.y += 0.005 * settings.timeScale;

        if (p.key === 'sun') {
            p.mesh.scale.setScalar(settings.planetSizeBase * 8);
            p.mesh.children[0].position.set(0, (settings.planetSizeBase * 8) + 3, 0);
            return;
        }

        let posReal;
        if (p.key === 'moon' && earthReference) {
            const earthPos = getPosition(earthReference.data, time);
            const moonRelPos = getPosition(p.data, time);
            posReal = {
                x: earthPos.x + (moonRelPos.x * 25), 
                y: earthPos.y + moonRelPos.y,
                z: earthPos.z + (moonRelPos.z * 25)
            };
        } else {
            posReal = getPosition(p.data, time);
        }
        
        const visualX = (posReal.x / AU) * 100 * settings.orbitScale;
        const visualZ = (posReal.z / AU) * 100 * settings.orbitScale;
        p.mesh.position.set(visualX, 0, visualZ);
        
        let visualSize = (p.data.radius / 6371) * settings.planetSizeBase;
        if (p.key === 'moon') visualSize *= 1.5; 
        if (p.key === 'halley') visualSize = settings.planetSizeBase * 0.8;
        
        p.mesh.scale.setScalar(Math.max(0.6, visualSize)); 
        p.mesh.children[0].position.set(0, visualSize + 2.5, 0);
    });

    orbitLines.forEach(line => {
        line.scale.setScalar(settings.orbitScale);
        line.visible = settings.showOrbits;
    });

    // 2. MOTOR DE DEFORMACIÓN (Espacio-Tiempo a Alta Resolución)
    if (settings.showGrid) {
        spacetimeMesh.visible = true;
        for (let i = 0; i < positionAttribute.count; i++) {
            let vx = positionAttribute.getX(i);
            let vz = positionAttribute.getZ(i);
            let currentY = 0;

            planets.forEach(p => {
                const dx = vx - p.mesh.position.x;
                const dz = vz - p.mesh.position.z;
                const distSq = dx*dx + dz*dz;
                
                const massEffect = p.key === 'sun' ? 80 : (p.data.massFactor || 1);
                currentY -= (massEffect * settings.warpDepth) / (Math.sqrt(distSq) + 12); 
            });

            positionAttribute.setY(i, currentY);

            planets.forEach(p => {
                const dx = Math.abs(p.mesh.position.x - vx);
                const dz = Math.abs(p.mesh.position.z - vz);
                if (dx < 10 && dz < 10) {
                    p.mesh.position.y += (currentY - p.mesh.position.y) * 0.2; 
                }
            });
        }
        positionAttribute.needsUpdate = true;
    } else {
        spacetimeMesh.visible = false;
        planets.forEach(p => p.mesh.position.y = 0); // Regresar todo a Z=0 si no hay malla
    }

    // 3. SEGUIMIENTO MATEMÁTICO DE CÁMARA (Bloqueo Relativo)
    const targetPlanet = planets.find(p => p.data.name === settings.focus);
    if (targetPlanet) {
        const currentPos = targetPlanet.mesh.position;
        
        // Calcular el diferencial de movimiento del planeta en este frame
        const deltaMove = new THREE.Vector3().subVectors(currentPos, previousTargetPos);
        
        // Sumar ese diferencial a la cámara para mantener la órbita del ratón intacta
        camera.position.add(deltaMove);
        controls.target.copy(currentPos);
        
        previousTargetPos.copy(currentPos);
    }

    controls.update();
    composer.render(); 
    labelRenderer.render(scene, camera);
}

// --- PANEL GUI AVANZADO ---
const gui = new GUI({ title: 'Terminal de Simulación' });

const focusFolder = gui.addFolder('🎯 Navegación y Seguimiento');
const planetNames = planets.map(p => p.data.name);
const focusController = focusFolder.add(settings, 'focus', planetNames).name('Anclar a Planeta');

// Lógica para saltar la cámara suavemente al cambiar de planeta sin romper el delta
focusController.onChange((newFocusName) => {
    const newTarget = planets.find(p => p.data.name === newFocusName);
    if (newTarget) {
        previousTargetPos.copy(newTarget.mesh.position);
        // Offset de aproximación
        const offset = new THREE.Vector3(50, 30, 50); 
        camera.position.copy(newTarget.mesh.position).add(offset);
    }
});

const physicsFolder = gui.addFolder('⏱️ Dinámica Orbital');
physicsFolder.add(settings, 'timeScale', 0, 15).name('Velocidad (días/f)');
physicsFolder.add(settings, 'paused').name('Pausar Tiempo');

const visualFolder = gui.addFolder('👁️ Escalas y Configuración Visual');
visualFolder.add(settings, 'orbitScale', 0.1, 3.0).name('Escala de Órbitas');
visualFolder.add(settings, 'planetSizeBase', 0.5, 8.0).name('Tamaño Relativo');
visualFolder.add(settings, 'warpDepth', 0, 100).name('Curvatura de Masa');
visualFolder.add(settings, 'bloomStrength', 0, 3).name('Intensidad Neón').onChange(v => bloomPass.strength = v);
visualFolder.add(settings, 'showGrid').name('Malla Espacio-Tiempo');
visualFolder.add(settings, 'showOrbits').name('Mostrar Órbitas');
visualFolder.add(settings, 'showLabels').name('Mostrar Datos').onChange(v => {
    planets.forEach(p => p.labelDiv.style.display = v ? 'block' : 'none');
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// Inicializar el target previo antes de animar
const initialTarget = planets.find(p => p.data.name === settings.focus);
if (initialTarget) previousTargetPos.copy(initialTarget.mesh.position);

animate();