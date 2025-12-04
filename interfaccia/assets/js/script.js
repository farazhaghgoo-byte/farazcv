// Force scroll to top on refresh
if (history.scrollRestoration) {
    history.scrollRestoration = 'manual';
} else {
    window.onbeforeunload = function () {
        window.scrollTo(0, 0);
    }
}

document.addEventListener("DOMContentLoaded", (event) => {
    window.scrollTo(0, 0);
    gsap.registerPlugin(ScrollTrigger);

    // ========================================
    // DARK/LIGHT MODE TOGGLE
    // ========================================
    const lampToggle = document.getElementById('lampToggle');
    const body = document.body;

    // Check for saved theme preference or default to 'dark'
    const currentTheme = localStorage.getItem('theme') || 'dark';
    if (currentTheme === 'light') {
        body.classList.add('light-mode');
    }

    // Toggle theme on lamp click
    lampToggle.addEventListener('click', () => {
        body.classList.toggle('light-mode');

        // Save theme preference
        const theme = body.classList.contains('light-mode') ? 'light' : 'dark';
        localStorage.setItem('theme', theme);

        // Animate the string pull
        gsap.to('.lamp-string', {
            scaleY: 1.4,
            duration: 0.1,
            yoyo: true,
            repeat: 1,
            ease: 'power2.inOut',
            transformOrigin: 'top center'
        });

        gsap.to('.lamp-knob', {
            y: 15,
            duration: 0.1,
            yoyo: true,
            repeat: 1,
            ease: 'power2.inOut'
        });

        // Update particles color
        if (particles) {
            particles.updateTheme();
        }
    });

    // ========================================
    // PARTICLES BACKGROUND ANIMATION
    // ========================================
    class Particles {
        constructor(canvasId, options = {}) {
            this.canvas = document.getElementById(canvasId);
            this.ctx = this.canvas.getContext('2d');
            this.quantity = options.quantity || 100;
            this.staticity = options.staticity || 50;
            this.ease = options.ease || 50;
            this.size = options.size || 0.4;
            this.color = options.color || '#ffffff';
            this.vx = options.vx || 0;
            this.vy = options.vy || 0;

            this.circles = [];
            this.mouse = { x: 0, y: 0 };
            this.canvasSize = { w: 0, h: 0 };
            this.dpr = window.devicePixelRatio || 1;
            this.rafID = null;

            this.init();
        }

        hexToRgb(hex) {
            hex = hex.replace('#', '');
            if (hex.length === 3) {
                hex = hex.split('').map(char => char + char).join('');
            }
            const hexInt = parseInt(hex, 16);
            return [
                (hexInt >> 16) & 255,
                (hexInt >> 8) & 255,
                hexInt & 255
            ];
        }

        init() {
            this.resizeCanvas();
            this.animate();

            window.addEventListener('resize', () => this.resizeCanvas());
            document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        }

        onMouseMove(e) {
            const rect = this.canvas.getBoundingClientRect();
            const { w, h } = this.canvasSize;
            const x = e.clientX - rect.left - w / 2;
            const y = e.clientY - rect.top - h / 2;
            const inside = x < w / 2 && x > -w / 2 && y < h / 2 && y > -h / 2;
            if (inside) {
                this.mouse.x = x;
                this.mouse.y = y;
            }
        }

        resizeCanvas() {
            this.canvasSize.w = window.innerWidth;
            this.canvasSize.h = window.innerHeight;

            this.canvas.width = this.canvasSize.w * this.dpr;
            this.canvas.height = this.canvasSize.h * this.dpr;
            this.canvas.style.width = `${this.canvasSize.w}px`;
            this.canvas.style.height = `${this.canvasSize.h}px`;
            this.ctx.scale(this.dpr, this.dpr);

            this.circles = [];
            this.drawParticles();
        }

        circleParams() {
            return {
                x: Math.floor(Math.random() * this.canvasSize.w),
                y: Math.floor(Math.random() * this.canvasSize.h),
                translateX: 0,
                translateY: 0,
                size: Math.floor(Math.random() * 2) + this.size,
                alpha: 0,
                targetAlpha: parseFloat((Math.random() * 0.6 + 0.1).toFixed(1)),
                dx: (Math.random() - 0.5) * 0.1,
                dy: (Math.random() - 0.5) * 0.1,
                magnetism: 0.1 + Math.random() * 4
            };
        }

        drawCircle(circle, update = false) {
            const { x, y, translateX, translateY, size, alpha } = circle;
            this.ctx.translate(translateX, translateY);
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, 2 * Math.PI);
            const rgb = this.hexToRgb(this.color);
            this.ctx.fillStyle = `rgba(${rgb.join(', ')}, ${alpha})`;
            this.ctx.fill();
            this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

            if (!update) {
                this.circles.push(circle);
            }
        }

        clearContext() {
            this.ctx.clearRect(0, 0, this.canvasSize.w, this.canvasSize.h);
        }

        drawParticles() {
            this.clearContext();
            for (let i = 0; i < this.quantity; i++) {
                const circle = this.circleParams();
                this.drawCircle(circle);
            }
        }

        remapValue(value, start1, end1, start2, end2) {
            const remapped = ((value - start1) * (end2 - start2)) / (end1 - start1) + start2;
            return remapped > 0 ? remapped : 0;
        }

        updateTheme() {
            const isLightMode = document.body.classList.contains('light-mode');
            this.color = isLightMode ? '#6366f1' : '#a78bfa';
        }

        animate() {
            this.clearContext();

            this.circles.forEach((circle, i) => {
                // Handle the alpha value
                const edge = [
                    circle.x + circle.translateX - circle.size,
                    this.canvasSize.w - circle.x - circle.translateX - circle.size,
                    circle.y + circle.translateY - circle.size,
                    this.canvasSize.h - circle.y - circle.translateY - circle.size
                ];
                const closestEdge = Math.min(...edge);
                const remapClosestEdge = parseFloat(this.remapValue(closestEdge, 0, 20, 0, 1).toFixed(2));

                if (remapClosestEdge > 1) {
                    circle.alpha += 0.02;
                    if (circle.alpha > circle.targetAlpha) {
                        circle.alpha = circle.targetAlpha;
                    }
                } else {
                    circle.alpha = circle.targetAlpha * remapClosestEdge;
                }

                circle.x += circle.dx + this.vx;
                circle.y += circle.dy + this.vy;
                circle.translateX += (this.mouse.x / (this.staticity / circle.magnetism) - circle.translateX) / this.ease;
                circle.translateY += (this.mouse.y / (this.staticity / circle.magnetism) - circle.translateY) / this.ease;

                this.drawCircle(circle, true);

                // Circle gets out of the canvas
                if (
                    circle.x < -circle.size ||
                    circle.x > this.canvasSize.w + circle.size ||
                    circle.y < -circle.size ||
                    circle.y > this.canvasSize.h + circle.size
                ) {
                    this.circles.splice(i, 1);
                    const newCircle = this.circleParams();
                    this.drawCircle(newCircle);
                }
            });

            this.rafID = requestAnimationFrame(() => this.animate());
        }
    }

    // Initialize particles
    const particles = new Particles('background-paths', {
        quantity: 400,
        staticity: 50,
        ease: 50,
        size: 0.4,
        color: '#a78bfa'
    });

    // ========================================
    // MAGNETIC BUTTONS EFFECT
    // ========================================
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;

            gsap.to(btn, {
                duration: 0.3,
                x: x * 0.3,
                y: y * 0.3,
                ease: "power2.out"
            });
        });

        btn.addEventListener('mouseleave', () => {
            gsap.to(btn, {
                duration: 0.5,
                x: 0,
                y: 0,
                ease: "elastic.out(1, 0.3)"
            });
        });
    });

    // ========================================
    // HERO SECTION ANIMATIONS
    // ========================================
    const heroTl = gsap.timeline();

    heroTl.from(".hero-title", {
        duration: 1.5,
        y: 100,
        ease: "power4.out",
        skewY: 7
    })
        .from(".hero-subtitle", {
            duration: 1,
            y: 50,
            ease: "power3.out"
        }, "-=1")
        .from(".hero-text", {
            duration: 1,
            y: 30,
            ease: "power3.out"
        }, "-=0.8");

    // ========================================
    // SCROLL ANIMATIONS
    // ========================================

    // Parallax Effect for Hero Content
    gsap.to(".hero-section .content-wrapper", {
        scrollTrigger: {
            trigger: ".hero-section",
            start: "top top",
            end: "bottom top",
            scrub: true
        },
        y: 200
    });

    // Section Title Reveals
    gsap.utils.toArray(".section-title").forEach(title => {
        gsap.from(title, {
            scrollTrigger: {
                trigger: title,
                start: "top 85%",
                toggleActions: "play none none reverse"
            },
            y: 50,
            duration: 1,
            ease: "power3.out"
        });
    });

    // Profile Section Reveal
    gsap.from(".about-content p", {
        scrollTrigger: {
            trigger: ".profile-section",
            start: "top 80%",
        },
        y: 30,
        duration: 1,
        ease: "power3.out"
    });

    // Services Cards Stagger
    gsap.utils.toArray(".service-card").forEach((card, i) => {
        gsap.fromTo(card,
            {
                opacity: 0,
                y: 50,
                rotationX: 15
            },
            {
                scrollTrigger: {
                    trigger: ".services-grid",
                    start: "top 85%",
                },
                opacity: 1,
                y: 0,
                rotationX: 0,
                duration: 1,
                delay: i * 0.2,
                ease: "power3.out"
            }
        );
    });

    // Projects Cards Stagger
    gsap.utils.toArray(".project-card").forEach((card, i) => {
        gsap.fromTo(card,
            {
                opacity: 0,
                y: 50,
                scale: 0.9
            },
            {
                scrollTrigger: {
                    trigger: ".projects-grid",
                    start: "top 85%",
                },
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 1,
                delay: i * 0.2,
                ease: "power3.out"
            }
        );
    });

    // Contact Buttons
    gsap.fromTo(".contact-buttons .btn",
        {
            scale: 0.5
        },
        {
            scrollTrigger: {
                trigger: ".contact-section",
                start: "top 90%",
                toggleActions: "play none none reverse"
            },
            scale: 1,
            duration: 0.8,
            stagger: 0.2,
            ease: "elastic.out(1, 0.5)"
        }
    );

    // ========================================
    // TEXT SCRAMBLE EFFECT FOR HERO TITLE
    // ========================================
    const title = document.querySelector('.hero-title');
    const originalText = title.innerText;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890!@#$%^&*()_+";

    let iteration = 0;
    let interval = null;

    setTimeout(() => {
        interval = setInterval(() => {
            title.innerText = originalText
                .split("")
                .map((letter, index) => {
                    if (index < iteration) {
                        return originalText[index];
                    }
                    return chars[Math.floor(Math.random() * chars.length)];
                })
                .join("");

            if (iteration >= originalText.length) {
                clearInterval(interval);
            }

            iteration += 1 / 3;
        }, 30);
    }, 1500);
});
