import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Game state
const gameState = {
    score: 0,
    playerSpeed: 0.15,
    collectibles: [],
    collectibleCount: 10,
    bounds: {
        min: new THREE.Vector3(-10, 0, -10),
        max: new THREE.Vector3(10, 0, 10)
    },
    keys: {}
};

// Set up scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

// Set up camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 15, 20);
camera.lookAt(0, 0, 0);

// Set up renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.getElementById('game-container').appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0x404040, 1);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 5);
directionalLight.castShadow = true;
directionalLight.shadow.camera.near = 0.1;
directionalLight.shadow.camera.far = 50;
directionalLight.shadow.camera.left = -20;
directionalLight.shadow.camera.right = 20;
directionalLight.shadow.camera.top = 20;
directionalLight.shadow.camera.bottom = -20;
scene.add(directionalLight);

// Ground
const groundGeometry = new THREE.PlaneGeometry(30, 30);
const groundMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x3a506b,
    roughness: 0.8,
    metalness: 0.2
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Grid helper
const gridHelper = new THREE.GridHelper(30, 30, 0x555555, 0x333333);
scene.add(gridHelper);

// Player
const playerGeometry = new THREE.BoxGeometry(1, 1, 1);
const playerMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x6fffe9,
    roughness: 0.5,
    metalness: 0.7 
});
const player = new THREE.Mesh(playerGeometry, playerMaterial);
player.position.y = 0.5;
player.castShadow = true;
player.receiveShadow = true;
scene.add(player);

// Create collectibles
function createCollectible() {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0xffb703,
        roughness: 0.3,
        metalness: 0.8,
        emissive: 0x885500,
        emissiveIntensity: 0.2
    });
    const collectible = new THREE.Mesh(geometry, material);
    
    // Random position within bounds
    const x = Math.random() * (gameState.bounds.max.x - gameState.bounds.min.x) + gameState.bounds.min.x;
    const z = Math.random() * (gameState.bounds.max.z - gameState.bounds.min.z) + gameState.bounds.min.z;
    collectible.position.set(x, 0.5, z);
    
    collectible.castShadow = true;
    collectible.receiveShadow = true;
    
    // Add some animation properties
    collectible.userData = {
        baseY: 0.5,
        phase: Math.random() * Math.PI * 2
    };
    
    scene.add(collectible);
    gameState.collectibles.push(collectible);
}

// Spawn initial collectibles
for (let i = 0; i < gameState.collectibleCount; i++) {
    createCollectible();
}

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Input handling
window.addEventListener('keydown', (e) => {
    gameState.keys[e.key.toLowerCase()] = true;
});

window.addEventListener('keyup', (e) => {
    gameState.keys[e.key.toLowerCase()] = false;
});

// Check for collectible collisions
function checkCollisions() {
    const playerPosition = player.position.clone();
    const collisionDistance = 1;
    
    for (let i = gameState.collectibles.length - 1; i >= 0; i--) {
        const collectible = gameState.collectibles[i];
        const distance = playerPosition.distanceTo(collectible.position);
        
        if (distance < collisionDistance) {
            // Remove collectible
            scene.remove(collectible);
            gameState.collectibles.splice(i, 1);
            
            // Update score
            gameState.score += 1;
            document.getElementById('score').textContent = gameState.score;
            
            // Create a new collectible
            createCollectible();
            
            // Add particle effect
            createCollectParticles(collectible.position);
        }
    }
}

// Particle effect when collecting items
function createCollectParticles(position) {
    const particleCount = 10;
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    
    for (let i = 0; i < particleCount; i++) {
        const x = position.x;
        const y = position.y;
        const z = position.z;
        vertices.push(x, y, z);
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    
    const material = new THREE.PointsMaterial({
        color: 0xffb703,
        size: 0.2,
        transparent: true
    });
    
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);
    
    // Animate and remove particles
    const directions = [];
    for (let i = 0; i < particleCount; i++) {
        directions.push(new THREE.Vector3(
            (Math.random() - 0.5) * 0.2,
            Math.random() * 0.2,
            (Math.random() - 0.5) * 0.2
        ));
    }
    
    const particleAnimation = {
        time: 0,
        duration: 1,
        update: function(delta) {
            this.time += delta;
            const progress = this.time / this.duration;
            
            if (progress >= 1) {
                scene.remove(particles);
                return true;
            }
            
            const positions = particles.geometry.attributes.position.array;
            
            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                positions[i3] += directions[i].x;
                positions[i3 + 1] += directions[i].y;
                positions[i3 + 2] += directions[i].z;
                
                // Apply gravity
                directions[i].y -= 0.01;
            }
            
            particles.geometry.attributes.position.needsUpdate = true;
            material.opacity = 1 - progress;
            
            return false;
        }
    };
    
    animations.push(particleAnimation);
}

// Animations array
const animations = [];

// Main update function
const clock = new THREE.Clock();

function update() {
    const delta = clock.getDelta();
    
    // Handle player movement
    const moveDistance = gameState.playerSpeed * delta * 60;
    
    if (gameState.keys['w'] || gameState.keys['arrowup']) {
        player.position.z -= moveDistance;
    }
    if (gameState.keys['s'] || gameState.keys['arrowdown']) {
        player.position.z += moveDistance;
    }
    if (gameState.keys['a'] || gameState.keys['arrowleft']) {
        player.position.x -= moveDistance;
    }
    if (gameState.keys['d'] || gameState.keys['arrowright']) {
        player.position.x += moveDistance;
    }
    
    // Constrain player to bounds
    player.position.x = Math.max(gameState.bounds.min.x, Math.min(gameState.bounds.max.x, player.position.x));
    player.position.z = Math.max(gameState.bounds.min.z, Math.min(gameState.bounds.max.z, player.position.z));
    
    // Rotate player in movement direction
    player.rotation.y += delta * 2;
    
    // Animate collectibles
    gameState.collectibles.forEach(collectible => {
        collectible.userData.phase += delta * 2;
        collectible.position.y = collectible.userData.baseY + Math.sin(collectible.userData.phase) * 0.2;
        collectible.rotation.y += delta * 1.5;
    });
    
    // Check collisions
    checkCollisions();
    
    // Update animations
    for (let i = animations.length - 1; i >= 0; i--) {
        if (animations[i].update(delta)) {
            animations.splice(i, 1);
        }
    }
    
    // Render
    renderer.render(scene, camera);
    
    // Continue animation loop
    requestAnimationFrame(update);
}

// Start the game loop
update();

// Handle download button
document.getElementById('download-btn').addEventListener('click', function() {
    document.getElementById('modal').style.display = 'block';
});

// Handle close modal button
document.getElementById('close-modal').addEventListener('click', function() {
    document.getElementById('modal').style.display = 'none';
});

// Close modal when clicking outside
window.addEventListener('click', function(event) {
    if (event.target === document.getElementById('modal')) {
        document.getElementById('modal').style.display = 'none';
    }
});

