// Register GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// Hero Animation
const heroTimeline = gsap.timeline({ defaults: { ease: "power3.out" } });

heroTimeline
    .from(".content-wrapper", {
        opacity: 0,
        y: 20,
        duration: 1,
        delay: 0.2
    })
    .from(".badge", {
        opacity: 0,
        y: 20,
        duration: 0.8
    }, "-=0.5")
    .from(".hero-title", {
        opacity: 0,
        y: 20,
        duration: 1
    }, "-=0.6");

// Scroll Reveal Animations
gsap.utils.toArray(".reveal-text").forEach((element) => {
    gsap.from(element, {
        scrollTrigger: {
            trigger: element,
            start: "top 85%",
            toggleActions: "play none none reverse"
        },
        opacity: 0,
        y: 30,
        duration: 1,
        ease: "power2.out"
    });
});

// BCI Growth Chart
// BCI Growth Chart
window.addEventListener('load', () => {
    const canvas = document.getElementById('bciChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // Gradient for the line
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.6)');
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0.0)');

    const bciChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['2000', '2010', '2020', '2030 (Est)', '2040 (Est)'],
            datasets: [{
                label: 'Neural Bandwidth (bits/s)',
                data: [10, 100, 500, 10000, 1000000],
                borderColor: '#60a5fa', // Brighter blue
                backgroundColor: gradient,
                borderWidth: 4,
                pointBackgroundColor: '#0a0a0a',
                pointBorderColor: '#fff',
                pointBorderWidth: 3,
                pointRadius: 8,
                pointHoverRadius: 10,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(10, 10, 10, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#94a3b8',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 16,
                    displayColors: false,
                    titleFont: {
                        family: "'Outfit', sans-serif",
                        size: 14
                    },
                    bodyFont: {
                        family: "'Outfit', sans-serif",
                        size: 14
                    },
                    callbacks: {
                        label: function (context) {
                            return context.parsed.y.toLocaleString() + ' bits/s';
                        }
                    }
                }
            },
            scales: {
                y: {
                    type: 'logarithmic',
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#64748b',
                        font: {
                            family: "'Outfit', sans-serif"
                        },
                        callback: function (value, index, values) {
                            return Number(value.toString());
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#64748b',
                        font: {
                            family: "'Outfit', sans-serif"
                        }
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeOutQuart'
            }
        }
    });
});

