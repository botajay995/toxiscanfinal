/* ==========================================================================
   ToxiScan AI — Interactive Client & Data Logic
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // API Configuration
    const API_BASE_URL = "http://localhost:8000";

    // DOM Elements
    const smilesForm = document.getElementById("smiles-form");
    const smilesInput = document.getElementById("smiles-input");
    const analyzeBtn = document.getElementById("analyze-btn");
    const btnText = document.getElementById("btn-text");
    const btnLoader = document.getElementById("btn-loader");
    const errorMessage = document.getElementById("error-message");
    const errorText = document.getElementById("error-text");
    
    // Results DOM Elements
    const resultsCard = document.getElementById("results-card");
    const analyzedSmiles = document.getElementById("analyzed-smiles");
    const toxicityScoreText = document.getElementById("toxicity-score");
    const toxicityGauge = document.getElementById("toxicity-gauge");
    const toxicityVerdict = document.getElementById("toxicity-verdict");
    const toxicityBadgeLabel = document.getElementById("toxicity-badge-label");
    
    const mutagenicityScoreText = document.getElementById("mutagenicity-score");
    const mutagenicityGauge = document.getElementById("mutagenicity-gauge");
    const mutagenicityVerdict = document.getElementById("mutagenicity-verdict");
    const mutagenicityBadgeLabel = document.getElementById("mutagenicity-badge-label");

    // Status Indicator
    const apiStatusText = document.getElementById("api-status-text");
    const statusDot = document.querySelector(".status-dot");

    // Canvases
    const bgCanvas = document.getElementById("background-canvas");
    const molCanvas = document.getElementById("molecule-canvas");

    // SVG Circle Radius & Circumference
    const GAUGE_RADIUS = 50;
    const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS; // 314.16

    // Global variables for animations
    let bgParticles = [];
    let molGraph = { nodes: [], edges: [] };
    let molSimInterval = null;

    /* ==========================================================================
       1. Background Particle & Connection Animation (Network Graph)
       ========================================================================== */
    const bgCtx = bgCanvas.getContext("2d");
    let mouse = { x: null, y: null, radius: 150 };

    function resizeBgCanvas() {
        bgCanvas.width = window.innerWidth;
        bgCanvas.height = window.innerHeight;
    }
    window.addEventListener("resize", resizeBgCanvas);
    resizeBgCanvas();

    window.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    window.addEventListener("mouseleave", () => {
        mouse.x = null;
        mouse.y = null;
    });

    class Particle {
        constructor() {
            this.x = Math.random() * bgCanvas.width;
            this.y = Math.random() * bgCanvas.height;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = (Math.random() - 0.5) * 0.4;
            this.radius = Math.random() * 3 + 1.5;
            // Highlight color or passive gray
            this.color = Math.random() > 0.8 ? "rgba(0, 242, 254, 0.4)" : "rgba(148, 163, 184, 0.15)";
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            // Bounce boundaries
            if (this.x < 0 || this.x > bgCanvas.width) this.vx = -this.vx;
            if (this.y < 0 || this.y > bgCanvas.height) this.vy = -this.vy;
        }

        draw() {
            bgCtx.beginPath();
            bgCtx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            bgCtx.fillStyle = this.color;
            bgCtx.fill();
        }
    }

    function initBgParticles() {
        const particleCount = Math.min(Math.floor((bgCanvas.width * bgCanvas.height) / 10000), 100);
        bgParticles = [];
        for (let i = 0; i < particleCount; i++) {
            bgParticles.push(new Particle());
        }
    }
    initBgParticles();
    window.addEventListener("resize", initBgParticles);

    function animateBg() {
        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        
        // Draw background gradient grid overlay
        bgCtx.fillStyle = "rgba(4, 9, 20, 0.1)";
        bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

        // Draw connections
        for (let i = 0; i < bgParticles.length; i++) {
            for (let j = i + 1; j < bgParticles.length; j++) {
                const dx = bgParticles[i].x - bgParticles[j].x;
                const dy = bgParticles[i].y - bgParticles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 130) {
                    const alpha = (1 - dist / 130) * 0.12;
                    bgCtx.beginPath();
                    bgCtx.moveTo(bgParticles[i].x, bgParticles[i].y);
                    bgCtx.lineTo(bgParticles[j].x, bgParticles[j].y);
                    bgCtx.strokeStyle = `rgba(0, 242, 254, ${alpha})`;
                    bgCtx.lineWidth = 1;
                    bgCtx.stroke();
                }
            }
        }

        // Interact with Mouse
        if (mouse.x !== null) {
            for (let i = 0; i < bgParticles.length; i++) {
                const dx = bgParticles[i].x - mouse.x;
                const dy = bgParticles[i].y - mouse.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < mouse.radius) {
                    const alpha = (1 - dist / mouse.radius) * 0.25;
                    bgCtx.beginPath();
                    bgCtx.moveTo(bgParticles[i].x, bgParticles[i].y);
                    bgCtx.lineTo(mouse.x, mouse.y);
                    bgCtx.strokeStyle = `rgba(6, 182, 212, ${alpha})`;
                    bgCtx.lineWidth = 0.8;
                    bgCtx.stroke();
                }
            }
        }

        // Update and draw particles
        for (let particle of bgParticles) {
            particle.update();
            particle.draw();
        }

        requestAnimationFrame(animateBg);
    }
    animateBg();


    /* ==========================================================================
       2. Backend Connectivity Check
       ========================================================================== */
    async function checkBackendStatus() {
        try {
            const response = await fetch(`${API_BASE_URL}/`);
            if (response.ok) {
                apiStatusText.innerText = "Online";
                statusDot.className = "status-dot status-online";
            } else {
                throw new Error("HTTP Status Error");
            }
        } catch (error) {
            apiStatusText.innerText = "Offline";
            statusDot.className = "status-dot status-offline";
        }
    }
    checkBackendStatus();
    // Re-check periodically
    setInterval(checkBackendStatus, 15000);


    /* ==========================================================================
       3. SMILES String Parser
       ========================================================================== */
    function parseSmiles(smiles) {
        const nodes = [];
        const edges = [];
        
        let activeNodes = []; // Branching stack
        let rings = {}; // Open rings catalog
        
        let i = 0;
        let prevNodeIndex = null;
        
        // Match valid SMILES organic atoms & aromatics
        const atomRegex = /^(Cl|Br|C|N|O|S|P|F|I|c|n|o|s)/;
        
        while (i < smiles.length) {
            const char = smiles[i];
            
            if (char === '(') {
                activeNodes.push(prevNodeIndex);
                i++;
            } else if (char === ')') {
                prevNodeIndex = activeNodes.pop();
                i++;
            } else if (char === '=' || char === '#') {
                // Skip bond representations, keep topology direct
                i++;
            } else if (char >= '0' && char <= '9') {
                const ringNum = char;
                if (rings[ringNum] !== undefined) {
                    const targetIdx = rings[ringNum];
                    if (prevNodeIndex !== null && targetIdx !== prevNodeIndex) {
                        edges.push({ source: prevNodeIndex, target: targetIdx, type: "ring" });
                    }
                    delete rings[ringNum];
                } else {
                    rings[ringNum] = prevNodeIndex;
                }
                i++;
            } else if (char === '[') {
                let closeBracket = smiles.indexOf(']', i);
                if (closeBracket === -1) closeBracket = smiles.length;
                const content = smiles.substring(i + 1, closeBracket);
                
                const atomMatch = content.match(/[A-Z][a-z]?/);
                const label = atomMatch ? atomMatch[0] : "X";
                
                const nodeIdx = nodes.length;
                nodes.push({ id: nodeIdx, label: label, valency: 4 });
                
                if (prevNodeIndex !== null) {
                    edges.push({ source: prevNodeIndex, target: nodeIdx, type: "single" });
                }
                prevNodeIndex = nodeIdx;
                i = closeBracket + 1;
            } else {
                const slice = smiles.substring(i);
                const match = slice.match(atomRegex);
                if (match) {
                    const label = match[1];
                    const nodeIdx = nodes.length;
                    nodes.push({ id: nodeIdx, label: label });
                    
                    if (prevNodeIndex !== null) {
                        edges.push({ source: prevNodeIndex, target: nodeIdx, type: "single" });
                    }
                    prevNodeIndex = nodeIdx;
                    i += label.length;
                } else {
                    i++; // Skip non-structural atoms
                }
            }
        }
        
        // Return structured node graph
        if (nodes.length === 0) {
            nodes.push({ id: 0, label: "?" });
        }
        
        return { nodes, edges };
    }


    /* ==========================================================================
       4. Force-Directed 2D Molecule Graph Simulator
       ========================================================================== */
    const molCtx = molCanvas.getContext("2d");
    
    function initMolecularGraph(smiles) {
        molGraph = parseSmiles(smiles);
        
        const width = molCanvas.width;
        const height = molCanvas.height;
        
        // Initialize positions circularly
        molGraph.nodes.forEach((node, idx) => {
            const angle = (idx / molGraph.nodes.length) * Math.PI * 2;
            node.x = width / 2 + Math.cos(angle) * (50 + Math.random() * 20);
            node.y = height / 2 + Math.sin(angle) * (50 + Math.random() * 20);
            node.vx = 0;
            node.vy = 0;
            
            // Assign atom coloring
            switch (node.label.toUpperCase()) {
                case "C": node.color = "#94a3b8"; break; // Slate gray
                case "O": node.color = "#ef4444"; break; // Red
                case "N": node.color = "#3b82f6"; break; // Blue
                case "S": node.color = "#fbbf24"; break; // Yellow
                case "P": node.color = "#a855f7"; break; // Purple
                case "F":
                case "CL":
                case "BR":
                case "I": node.color = "#10b981"; break; // Halogen Green
                default: node.color = "#00f2fe"; // Neon Teal
            }
        });
        
        if (molSimInterval) clearInterval(molSimInterval);
        
        // GNN forward pass pulse timing
        let pulseTime = 0;

        // Force-directed calculation ticks
        molSimInterval = setInterval(() => {
            const nodes = molGraph.nodes;
            const edges = molGraph.edges;
            
            const k = 15; // Spring length
            const rep = 800; // Repulsion constant
            const friction = 0.85;
            
            // 1. Repulsion between all node pairs
            for (let i = 0; i < nodes.length; i++) {
                for (let j = 0; j < nodes.length; j++) {
                    if (i === j) continue;
                    const dx = nodes[i].x - nodes[j].x;
                    const dy = nodes[i].y - nodes[j].y;
                    const distSq = dx * dx + dy * dy + 0.1;
                    const dist = Math.sqrt(distSq);
                    
                    if (dist < 150) {
                        const force = rep / distSq;
                        nodes[i].vx += (dx / dist) * force;
                        nodes[i].vy += (dy / dist) * force;
                    }
                }
            }
            
            // 2. Attraction along chemical bonds (edges)
            edges.forEach(edge => {
                const s = nodes[edge.source];
                const t = nodes[edge.target];
                if (!s || !t) return;
                const dx = t.x - s.x;
                const dy = t.y - s.y;
                const dist = Math.sqrt(dx * dx + dy * dy) || 0.1;
                
                const force = 0.08 * (dist - k);
                s.vx += (dx / dist) * force;
                s.vy += (dy / dist) * force;
                t.vx -= (dx / dist) * force;
                t.vy -= (dy / dist) * force;
            });
            
            // 3. Gravity center attraction & Update position
            const cx = molCanvas.width / 2;
            const cy = molCanvas.height / 2;
            
            nodes.forEach(node => {
                const dx = cx - node.x;
                const dy = cy - node.y;
                node.vx += dx * 0.015;
                node.vy += dy * 0.015;
                
                node.x += node.vx;
                node.y += node.vy;
                
                node.vx *= friction;
                node.vy *= friction;
            });
            
            pulseTime += 0.05;
            drawMolecularGraph(pulseTime);
            
        }, 1000 / 60); // 60 FPS
    }

    function drawMolecularGraph(pulseTime) {
        molCtx.clearRect(0, 0, molCanvas.width, molCanvas.height);
        
        const nodes = molGraph.nodes;
        const edges = molGraph.edges;

        // 1. Draw chemical bonds (edges)
        edges.forEach(edge => {
            const s = nodes[edge.source];
            const t = nodes[edge.target];
            if (!s || !t) return;

            molCtx.beginPath();
            molCtx.moveTo(s.x, s.y);
            molCtx.lineTo(t.x, t.y);
            molCtx.strokeStyle = "rgba(255, 255, 255, 0.15)";
            molCtx.lineWidth = edge.type === "ring" ? 3 : 2;
            molCtx.stroke();

            // Simulate GNN Message Passing / Pulse animation along edges
            const ratio = (Math.sin(pulseTime + (edge.source * 0.5)) + 1) / 2; // 0 to 1
            const px = s.x + (t.x - s.x) * ratio;
            const py = s.y + (t.y - s.y) * ratio;
            
            molCtx.beginPath();
            molCtx.arc(px, py, 3, 0, Math.PI * 2);
            molCtx.fillStyle = "rgba(0, 242, 254, 0.8)";
            molCtx.fill();
        });

        // 2. Draw atoms (nodes)
        nodes.forEach(node => {
            // Shadow glowing effect
            molCtx.shadowColor = node.color;
            molCtx.shadowBlur = 8;

            molCtx.beginPath();
            molCtx.arc(node.x, node.y, 11, 0, Math.PI * 2);
            molCtx.fillStyle = node.color;
            molCtx.fill();
            
            // Ring outline
            molCtx.shadowBlur = 0; // reset shadow for outline
            molCtx.strokeStyle = "rgba(255, 255, 255, 0.7)";
            molCtx.lineWidth = 1.5;
            molCtx.stroke();

            // Draw Atom symbol letter
            molCtx.fillStyle = "#030712";
            molCtx.font = "bold 11px sans-serif";
            molCtx.textAlign = "center";
            molCtx.textBaseline = "middle";
            molCtx.fillText(node.label, node.x, node.y + 0.5);
        });
    }


    /* ==========================================================================
       5. Radial Gauge & Verdict Control
       ========================================================================== */
    function animateRadialGauge(circleElement, valueTextElement, targetValue) {
        // Clear previous animations if any
        circleElement.style.strokeDashoffset = GAUGE_CIRCUMFERENCE;
        
        let startValue = 0;
        const duration = 1200; // ms
        const startTime = performance.now();
        
        function updateGauge(time) {
            const elapsed = time - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Cubic easing out
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue = Math.round(easedProgress * targetValue * 100);
            
            valueTextElement.innerText = `${currentValue}%`;
            
            // Circumference offset calculations
            const offset = GAUGE_CIRCUMFERENCE - (easedProgress * targetValue * GAUGE_CIRCUMFERENCE);
            circleElement.style.strokeDashoffset = offset;
            
            if (progress < 1) {
                requestAnimationFrame(updateGauge);
            }
        }
        
        requestAnimationFrame(updateGauge);
    }

    function setGaugeStyleAndColor(circleElement, verdictBadge, score) {
        if (score >= 0.5) {
            circleElement.setAttribute("stroke", "var(--color-toxic)");
            verdictBadge.innerText = "Toxic";
            verdictBadge.className = "verdict-badge toxic-badge";
        } else {
            circleElement.setAttribute("stroke", "var(--color-safe)");
            verdictBadge.innerText = "Safe";
            verdictBadge.className = "verdict-badge safe-badge";
        }
    }


    /* ==========================================================================
       6. Form Submission & API Fetch Actions
       ========================================================================== */
    async function handlePredict(smiles) {
        // Reset states
        errorMessage.classList.add("hidden");
        resultsCard.classList.add("hidden");
        
        // Show button loader
        analyzeBtn.disabled = true;
        btnText.classList.add("hidden");
        btnLoader.classList.remove("hidden");

        try {
            const response = await fetch(`${API_BASE_URL}/predict`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ smiles })
            });

            const data = await response.json();

            if (!response.ok) {
                // Display error message sent back from validation server
                throw new Error(data.detail || "Prediction request rejected by GNN validator.");
            }

            // Successfully received response
            analyzedSmiles.innerText = smiles;
            
            // Set text label classes and content
            toxicityBadgeLabel.innerText = data.toxicity_label;
            if (data.toxicity_label === "Toxic") {
                toxicityBadgeLabel.className = "verdict-pill toxic-pill";
            } else {
                toxicityBadgeLabel.className = "verdict-pill safe-pill";
            }

            mutagenicityBadgeLabel.innerText = data.mutagenicity_label;
            if (data.mutagenicity_label === "Mutagenic") {
                mutagenicityBadgeLabel.className = "verdict-pill toxic-pill";
            } else {
                mutagenicityBadgeLabel.className = "verdict-pill safe-pill";
            }

            // Gauge calculations & setup colors
            setGaugeStyleAndColor(toxicityGauge, toxicityVerdict, data.toxicity_score);
            setGaugeStyleAndColor(mutagenicityGauge, mutagenicityVerdict, data.mutagenicity_score);

            // Trigger animations
            resultsCard.classList.remove("hidden");
            
            animateRadialGauge(toxicityGauge, toxicityScoreText, data.toxicity_score);
            animateRadialGauge(mutagenicityGauge, mutagenicityScoreText, data.mutagenicity_score);
            
            // Render molecular representation
            initMolecularGraph(smiles);
            
            // Smooth scroll results into view
            setTimeout(() => {
                resultsCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }, 100);

        } catch (error) {
            errorMessage.classList.remove("hidden");
            errorText.innerText = error.message;
        } finally {
            // Restore button state
            analyzeBtn.disabled = false;
            btnText.classList.remove("hidden");
            btnLoader.classList.add("hidden");
        }
    }

    smilesForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const smilesValue = smilesInput.value.trim();
        if (smilesValue) {
            handlePredict(smilesValue);
        }
    });

    // Example Quick Trigger Click events
    document.querySelectorAll(".btn-example").forEach(btn => {
        btn.addEventListener("click", () => {
            const smilesExample = btn.getAttribute("data-smiles");
            smilesInput.value = smilesExample;
            handlePredict(smilesExample);
        });
    });

});
