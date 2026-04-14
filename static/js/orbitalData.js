export const bodies = {
    sun: { name: 'Sol', mass: 1.98e30, radius: 696340, massFactor: 50, color: 0xffcc00, emissive: 0xffaa00, textureMap: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg' }, // El Sol brilla tanto que la textura casi no se ve por el emissive, pero le da ruido visual.
    mercury: { name: 'Mercurio', a: 57.9e6, e: 0.2056, i: 7.0, period: 88, w: 29.1, om: 48.3, massFactor: 2, radius: 2439, color: 0x888888, textureMap: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/moon_1024.jpg' }, // Usamos textura lunar para Mercurio
    venus: { name: 'Venus', a: 108.2e6, e: 0.0068, i: 3.4, period: 224.7, w: 54.8, om: 76.6, massFactor: 4, radius: 6052, color: 0xe6cc98 }, // Venus no suele llevar textura clara por su atmósfera densa
    earth: { name: 'Tierra', a: 149.6e6, e: 0.0167, i: 0.0, period: 365.2, w: 114.2, om: 348.7, massFactor: 5, radius: 6371, color: 0xffffff, textureMap: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg' },
    moon: { name: 'Luna', a: 0.384e6, e: 0.0549, i: 5.1, period: 27.3, w: 318.1, om: 125.0, massFactor: 1, radius: 1737, color: 0xcccccc, parent: 'earth', textureMap: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/moon_1024.jpg' },
    mars: { name: 'Marte', a: 227.9e6, e: 0.0934, i: 1.9, period: 687, w: 286.5, om: 49.5, massFactor: 3, radius: 3390, color: 0xc1440e },
    jupiter: { name: 'Júpiter', a: 778.6e6, e: 0.0489, i: 1.3, period: 4331, w: 273.8, om: 100.4, massFactor: 15, radius: 69911, color: 0xffffff, textureMap: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/jupiter.jpg' },
    saturn: { name: 'Saturno', a: 1433e6, e: 0.0565, i: 2.5, period: 10747, w: 336.0, om: 113.6, massFactor: 12, radius: 58232, color: 0xe0bb87 },
    halley: { name: 'Cometa Halley', a: 2663e6, e: 0.967, i: 162.2, period: 27500, w: 111.3, om: 58.4, massFactor: 1, radius: 11, color: 0xffffff, emissive: 0x00ffff }
};

// Resolución de la Ecuación de Kepler mediante Newton-Raphson
export function solveKepler(M, e) {
    let E = M;
    for (let i = 0; i < 15; i++) {
        E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    }
    return E;
}

export function getPosition(body, t) {
    const n = (2 * Math.PI) / body.period;
    const M = n * t;
    const E = solveKepler(M, body.e);
    
    // Anomalía verdadera
    const nu = 2 * Math.atan2(Math.sqrt(1 + body.e) * Math.sin(E/2), Math.sqrt(1 - body.e) * Math.cos(E/2));
    
    // Distancia al centro (r)
    const r = body.a * (1 - body.e * Math.cos(E));
    
    // Matrices de rotación 3D para inclinación y nodos
    const w = body.w * Math.PI / 180;
    const om = body.om * Math.PI / 180;
    const i = body.i * Math.PI / 180;

    const x_orb = r * Math.cos(nu);
    const y_orb = r * Math.sin(nu);

    const x = (Math.cos(om) * Math.cos(w) - Math.sin(om) * Math.sin(w) * Math.cos(i)) * x_orb + (-Math.cos(om) * Math.sin(w) - Math.sin(om) * Math.cos(w) * Math.cos(i)) * y_orb;
    const y = (Math.sin(i) * Math.sin(w)) * x_orb + (Math.sin(i) * Math.cos(w)) * y_orb;
    const z = (Math.sin(om) * Math.cos(w) + Math.cos(om) * Math.sin(w) * Math.cos(i)) * x_orb + (-Math.sin(om) * Math.sin(w) + Math.cos(om) * Math.cos(w) * Math.cos(i)) * y_orb;

    return { x, y, z };
}