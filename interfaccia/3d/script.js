// Global variables
let scene, camera, renderer, world;
let vehicle, chassisBody;
let controls = { forward: false, backward: false, left: false, right: false, brake: false };
let interactiveZones = [];
let currentZone = null;

// Initialize
window.addEventListener('load', init);

function init() {
    setupLoadingProgress();

    // Wait for start button
    document.getElementById('start-button').addEventListener('click', startExperience);
    document.getElementById('close-info').addEventListener('click', closeInfoPanel);

    // Keyboard controls
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
}

function setupLoadingProgress() {
    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => {
                document.getElementById('loading-screen').classList.add('hidden');
            }, 500);
        }
        document.getElementById('loading-progress').style.width = progress + '%';
        document.getElementById('loading-percentage').textContent = Math.floor(progress) + '%';
    }, 200);
}

function startExperience() {
    document.getElementById('instructions').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');

    // Initialize 3D scene
    initThreeJS();
    initCannon();
    createWorld();
    createVehicle();
    createInteractiveZones();

    // Start animation loop
    animate();
}

function initThreeJS() {
    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0f);
    scene.fog = new THREE.Fog(0x0a0a0f, 50, 200);

    // Camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 10, 20);

    // Renderer
    const canvas = document.getElementById('webgl-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 50, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    // Point lights for atmosphere
    const pointLight1 = new THREE.PointLight(0x00ffff, 1, 50);
    pointLight1.position.set(-20, 5, -20);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xff00ff, 1, 50);
    pointLight2.position.set(20, 5, 20);
    scene.add(pointLight2);

    // Window resize
    window.addEventListener('resize', onWindowResize);
}

function initCannon() {
    world = new CANNON.World();
    world.gravity.set(0, -20, 0);
    world.broadphase = new CANNON.NaiveBroadphase();
    world.solver.iterations = 10;
    world.defaultContactMaterial.friction = 0.3;
}

function createWorld() {
    // Ground
    const groundShape = new CANNON.Plane();
    const groundBody = new CANNON.Body({ mass: 0 });
    groundBody.addShape(groundShape);
    groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    world.addBody(groundBody);

    // Ground mesh
    const groundGeometry = new THREE.PlaneGeometry(200, 200, 50, 50);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a2e,
        roughness: 0.8,
        metalness: 0.2
    });
    const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Add grid helper
    const gridHelper = new THREE.GridHelper(200, 50, 0x00ffff, 0x444444);
    gridHelper.material.opacity = 0.3;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    // Create walls/obstacles
    createObstacles();

    // Create decorative elements
    createDecorations();
}

function createObstacles() {
    const obstacles = [
        { pos: [0, 2.5, -30], size: [10, 5, 2] },
        { pos: [-25, 2.5, 0], size: [2, 5, 10] },
        { pos: [25, 2.5, 0], size: [2, 5, 10] },
        { pos: [0, 2.5, 30], size: [15, 5, 2] }
    ];

    obstacles.forEach(obs => {
        // Physics
        const shape = new CANNON.Box(new CANNON.Vec3(obs.size[0] / 2, obs.size[1] / 2, obs.size[2] / 2));
        const body = new CANNON.Body({ mass: 0 });
        body.addShape(shape);
        body.position.set(obs.pos[0], obs.pos[1], obs.pos[2]);
        world.addBody(body);

        // Visual
        const geometry = new THREE.BoxGeometry(obs.size[0], obs.size[1], obs.size[2]);
        const material = new THREE.MeshStandardMaterial({
            color: 0x2a2a3e,
            roughness: 0.5,
            metalness: 0.5,
            emissive: 0x00ffff,
            emissiveIntensity: 0.1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(body.position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        // Add edge glow
        const edges = new THREE.EdgesGeometry(geometry);
        const lineMaterial = new THREE.LineBasicMaterial({ color: 0x00ffff });
        const wireframe = new THREE.LineSegments(edges, lineMaterial);
        mesh.add(wireframe);
    });
}

function createDecorations() {
    // Add floating particles
    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = 500;
    const positions = new Float32Array(particlesCount * 3);

    for (let i = 0; i < particlesCount * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 200;
    }

    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particlesMaterial = new THREE.PointsMaterial({
        color: 0x00ffff,
        size: 0.5,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particles);
}

function createVehicle() {
    // Chassis
    const chassisShape = new CANNON.Box(new CANNON.Vec3(2, 0.5, 3));
    chassisBody = new CANNON.Body({ mass: 150 });
    chassisBody.addShape(chassisShape);
    chassisBody.position.set(0, 4, 0);

    // Vehicle
    vehicle = new CANNON.RaycastVehicle({
        chassisBody: chassisBody,
        indexRightAxis: 0,
        indexUpAxis: 1,
        indexForwardAxis: 2
    });

    // Wheel options
    const wheelOptions = {
        radius: 0.8,
        directionLocal: new CANNON.Vec3(0, -1, 0),
        suspensionStiffness: 30,
        suspensionRestLength: 0.3,
        frictionSlip: 1.4,
        dampingRelaxation: 2.3,
        dampingCompression: 4.4,
        maxSuspensionForce: 100000,
        rollInfluence: 0.01,
        axleLocal: new CANNON.Vec3(-1, 0, 0),
        chassisConnectionPointLocal: new CANNON.Vec3(1, 0, 1),
        maxSuspensionTravel: 0.3,
        customSlidingRotationalSpeed: -30,
        useCustomSlidingRotationalSpeed: true
    };

    // Add wheels
    wheelOptions.chassisConnectionPointLocal.set(-1.2, 0, 1.5);
    vehicle.addWheel(wheelOptions);

    wheelOptions.chassisConnectionPointLocal.set(-1.2, 0, -1.5);
    vehicle.addWheel(wheelOptions);

    wheelOptions.chassisConnectionPointLocal.set(1.2, 0, 1.5);
    vehicle.addWheel(wheelOptions);

    wheelOptions.chassisConnectionPointLocal.set(1.2, 0, -1.5);
    vehicle.addWheel(wheelOptions);

    vehicle.addToWorld(world);

    // Visual representation
    const chassisGeometry = new THREE.BoxGeometry(4, 1, 6);
    const chassisMaterial = new THREE.MeshStandardMaterial({
        color: 0xff00ff,
        roughness: 0.3,
        metalness: 0.8,
        emissive: 0xff00ff,
        emissiveIntensity: 0.2
    });
    const chassisMesh = new THREE.Mesh(chassisGeometry, chassisMaterial);
    chassisMesh.castShadow = true;
    scene.add(chassisMesh);

    // Add glow effect
    const glowGeometry = new THREE.BoxGeometry(4.2, 1.2, 6.2);
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xff00ff,
        transparent: true,
        opacity: 0.2,
        side: THREE.BackSide
    });
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    chassisMesh.add(glowMesh);

    // Wheels visual
    const wheelGeometry = new THREE.CylinderGeometry(0.8, 0.8, 0.5, 16);
    const wheelMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        roughness: 0.8,
        metalness: 0.5
    });

    vehicle.wheelMeshes = [];
    for (let i = 0; i < 4; i++) {
        const wheelMesh = new THREE.Mesh(wheelGeometry, wheelMaterial);
        wheelMesh.rotation.z = Math.PI / 2;
        wheelMesh.castShadow = true;
        scene.add(wheelMesh);
        vehicle.wheelMeshes.push(wheelMesh);
    }

    vehicle.chassisMesh = chassisMesh;
}

function createInteractiveZones() {
    const zones = [
        {
            position: { x: -15, z: -15 },
            title: "About Me",
            content: `
                <h2>👋 About Me</h2>
                <p>I'm a creative developer passionate about building immersive web experiences that push the boundaries of what's possible in the browser.</p>
                <p>With expertise in Three.js, WebGL, and modern web technologies, I create interactive 3D experiences that engage and inspire.</p>
                <ul>
                    <li>3D Web Development</li>
                    <li>Interactive Design</li>
                    <li>Creative Coding</li>
                    <li>Performance Optimization</li>
                </ul>
            `
        },
        {
            position: { x: 15, z: -15 },
            title: "Skills",
            content: `
                <h2>💻 Technical Skills</h2>
                <p>Specialized in creating cutting-edge web experiences:</p>
                <ul>
                    <li>Three.js & WebGL</li>
                    <li>React & Next.js</li>
                    <li>GSAP Animations</li>
                    <li>Cannon.js Physics</li>
                    <li>Shader Programming</li>
                    <li>Performance Optimization</li>
                    <li>Responsive Design</li>
                    <li>Creative Problem Solving</li>
                </ul>
            `
        },
        {
            position: { x: -15, z: 15 },
            title: "Projects",
            content: `
                <h2>🚀 Featured Projects</h2>
                <p>Some of my favorite work:</p>
                <ul>
                    <li><strong>Interactive Portfolio:</strong> This immersive 3D experience you're exploring right now!</li>
                    <li><strong>WebGL Experiments:</strong> Shader-based visual effects and generative art</li>
                    <li><strong>3D Product Configurators:</strong> Real-time customization tools</li>
                    <li><strong>Physics Simulations:</strong> Interactive educational experiences</li>
                </ul>
            `
        },
        {
            position: { x: 15, z: 15 },
            title: "Contact",
            content: `
                <h2>📬 Get In Touch</h2>
                <p>Interested in working together? Let's create something amazing!</p>
                <ul>
                    <li>Email: hello@example.com</li>
                    <li>GitHub: @yourhandle</li>
                    <li>Twitter: @yourhandle</li>
                    <li>LinkedIn: /in/yourprofile</li>
                </ul>
                <p style="margin-top: 20px; color: #00ffff;">I'm always open to discussing new projects and creative ideas!</p>
            `
        }
    ];

    zones.forEach(zone => {
        // Physics trigger zone
        const triggerShape = new CANNON.Cylinder(3, 3, 0.5, 16);
        const triggerBody = new CANNON.Body({
            mass: 0,
            isTrigger: true
        });
        triggerBody.addShape(triggerShape);
        triggerBody.position.set(zone.position.x, 0.25, zone.position.z);
        triggerBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
        world.addBody(triggerBody);

        // Visual representation
        const geometry = new THREE.CylinderGeometry(3, 3, 0.5, 32);
        const material = new THREE.MeshStandardMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.3,
            emissive: 0xffff00,
            emissiveIntensity: 0.5
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(zone.position.x, 0.25, zone.position.z);
        scene.add(mesh);

        // Add pulsing animation
        mesh.userData.originalScale = mesh.scale.clone();
        mesh.userData.time = Math.random() * Math.PI * 2;

        // Text label
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 512;
        canvas.height = 128;
        context.fillStyle = '#ffff00';
        context.font = 'bold 48px Outfit';
        context.textAlign = 'center';
        context.fillText(zone.title, 256, 80);

        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(zone.position.x, 3, zone.position.z);
        sprite.scale.set(8, 2, 1);
        scene.add(sprite);

        interactiveZones.push({
            body: triggerBody,
            mesh: mesh,
            sprite: sprite,
            data: zone
        });
    });
}

function checkZoneCollisions() {
    const chassisPos = chassisBody.position;

    interactiveZones.forEach(zone => {
        const zonePos = zone.body.position;
        const distance = Math.sqrt(
            Math.pow(chassisPos.x - zonePos.x, 2) +
            Math.pow(chassisPos.z - zonePos.z, 2)
        );

        if (distance < 4) {
            if (currentZone !== zone) {
                currentZone = zone;
                showInfoPanel(zone.data);
                document.getElementById('hud-hint').textContent = `📍 ${zone.data.title}`;
            }
        } else if (currentZone === zone && distance > 5) {
            currentZone = null;
            closeInfoPanel();
            document.getElementById('hud-hint').textContent = 'Drive around to explore!';
        }
    });
}

function showInfoPanel(data) {
    const panel = document.getElementById('info-panel');
    const content = document.getElementById('info-content');
    content.innerHTML = data.content;
    panel.classList.remove('hidden');
}

function closeInfoPanel() {
    document.getElementById('info-panel').classList.add('hidden');
}

function onKeyDown(event) {
    switch (event.key.toLowerCase()) {
        case 'w':
        case 'arrowup':
            controls.forward = true;
            break;
        case 's':
        case 'arrowdown':
            controls.backward = true;
            break;
        case 'a':
        case 'arrowleft':
            controls.left = true;
            break;
        case 'd':
        case 'arrowright':
            controls.right = true;
            break;
        case ' ':
            controls.brake = true;
            break;
        case 'r':
            resetVehicle();
            break;
    }
}

function onKeyUp(event) {
    switch (event.key.toLowerCase()) {
        case 'w':
        case 'arrowup':
            controls.forward = false;
            break;
        case 's':
        case 'arrowdown':
            controls.backward = false;
            break;
        case 'a':
        case 'arrowleft':
            controls.left = false;
            break;
        case 'd':
        case 'arrowright':
            controls.right = false;
            break;
        case ' ':
            controls.brake = false;
            break;
    }
}

function resetVehicle() {
    chassisBody.position.set(0, 4, 0);
    chassisBody.velocity.set(0, 0, 0);
    chassisBody.angularVelocity.set(0, 0, 0);
    chassisBody.quaternion.set(0, 0, 0, 1);
}

function updateVehicle() {
    const maxSteerVal = 0.5;
    const maxForce = 1000;
    const brakeForce = 10;

    // Steering
    if (controls.left) {
        vehicle.setSteeringValue(maxSteerVal, 0);
        vehicle.setSteeringValue(maxSteerVal, 1);
    } else if (controls.right) {
        vehicle.setSteeringValue(-maxSteerVal, 0);
        vehicle.setSteeringValue(-maxSteerVal, 1);
    } else {
        vehicle.setSteeringValue(0, 0);
        vehicle.setSteeringValue(0, 1);
    }

    // Acceleration
    if (controls.forward) {
        vehicle.applyEngineForce(-maxForce, 2);
        vehicle.applyEngineForce(-maxForce, 3);
    } else if (controls.backward) {
        vehicle.applyEngineForce(maxForce, 2);
        vehicle.applyEngineForce(maxForce, 3);
    } else {
        vehicle.applyEngineForce(0, 2);
        vehicle.applyEngineForce(0, 3);
    }

    // Brake
    if (controls.brake) {
        vehicle.setBrake(brakeForce, 0);
        vehicle.setBrake(brakeForce, 1);
        vehicle.setBrake(brakeForce, 2);
        vehicle.setBrake(brakeForce, 3);
    } else {
        vehicle.setBrake(0, 0);
        vehicle.setBrake(0, 1);
        vehicle.setBrake(0, 2);
        vehicle.setBrake(0, 3);
    }

    // Update visual
    vehicle.chassisMesh.position.copy(chassisBody.position);
    vehicle.chassisMesh.quaternion.copy(chassisBody.quaternion);

    // Update wheels
    for (let i = 0; i < vehicle.wheelInfos.length; i++) {
        vehicle.updateWheelTransform(i);
        const t = vehicle.wheelInfos[i].worldTransform;
        vehicle.wheelMeshes[i].position.copy(t.position);
        vehicle.wheelMeshes[i].quaternion.copy(t.quaternion);
    }

    // Update speed display
    const velocity = chassisBody.velocity;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z) * 3.6;
    document.getElementById('speed-value').textContent = Math.floor(speed);
}

function updateCamera() {
    const chassisPos = chassisBody.position;
    const chassisQuat = chassisBody.quaternion;

    // Camera follows vehicle
    const offset = new CANNON.Vec3(0, 8, 15);
    const worldOffset = chassisQuat.vmult(offset);

    camera.position.x += (chassisPos.x + worldOffset.x - camera.position.x) * 0.1;
    camera.position.y += (chassisPos.y + worldOffset.y - camera.position.y) * 0.1;
    camera.position.z += (chassisPos.z + worldOffset.z - camera.position.z) * 0.1;

    camera.lookAt(chassisPos.x, chassisPos.y + 2, chassisPos.z);
}

function animate() {
    requestAnimationFrame(animate);

    // Update physics
    world.step(1 / 60);

    // Update vehicle
    updateVehicle();
    updateCamera();
    checkZoneCollisions();

    // Animate interactive zones
    interactiveZones.forEach(zone => {
        zone.mesh.userData.time += 0.02;
        const scale = 1 + Math.sin(zone.mesh.userData.time) * 0.1;
        zone.mesh.scale.set(scale, 1, scale);
        zone.mesh.rotation.y += 0.01;
        zone.sprite.rotation.y += 0.005;
    });

    // Render
    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
