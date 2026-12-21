
const lawn = document.getElementById("lawn");
const garden = document.getElementById("garden");
const zombieLayer = document.getElementById("zombies");
const bulletLayer = document.getElementById("bullets");

const sunDisplay = document.getElementById("sun");
const message = document.getElementById("message");

let sun = 150;
let selectedPlant = "pea";
let plants = [];
let zombies = [];
let bullets = [];

let running = false;
let paused = false;
let gameOver = false;

let spawned = 0;
let defeated = 0;
const totalZombies = 20;

const plantInfo = {
    pea: {
        cost: 100,
        emoji: "🌱",
        health: 100
    },
    sun: {
        cost: 50,
        emoji: "🌻",
        health: 100
    },
    wall: {
        cost: 75,
        emoji: "🥬",
        health: 500
    }
};

// Tạo 45 ô đất
for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 9; col++) {
        const cell = document.createElement("div");

        cell.className = "cell";
        cell.dataset.row = row;
        cell.dataset.col = col;

        cell.addEventListener("click", () => plantAt(row, col));

        lawn.appendChild(cell);
    }
}

// Chọn cây
document.querySelectorAll(".plant-card").forEach(card => {
    card.addEventListener("click", () => {
        selectedPlant = card.dataset.plant;

        document.querySelectorAll(".plant-card")
            .forEach(item => item.classList.remove("selected"));

        card.classList.add("selected");
    });
});

function updateSun() {
    sunDisplay.textContent = sun;
}

// Trồng cây
function plantAt(row, col) {
    if (!running || paused || gameOver) return;

    const exists = plants.some(
        p => p.row === row && p.col === col
    );

    if (exists) {
        showMessage("Ô đất này đã có cây!");
        return;
    }

    const info = plantInfo[selectedPlant];

    if (sun < info.cost) {
        showMessage("Không đủ năng lượng mặt trời!");
        return;
    }

    sun -= info.cost;
    updateSun();

    const cell = lawn.querySelector(
        `[data-row="${row}"][data-col="${col}"]`
    );

    const element = document.createElement("div");
    element.className = "plant";
    element.textContent = info.emoji;

    cell.appendChild(element);

    plants.push({
        row,
        col,
        type: selectedPlant,
        element,
        health: info.health,
        lastShot: 0,
        lastSun: 0
    });
}

// Tạo zombie
function spawnZombie() {
    if (spawned >= totalZombies || !running || paused) return;

    const row = Math.floor(Math.random() * 5);

    const element = document.createElement("div");
    element.className = "zombie";

    element.innerHTML = `
        🧟
        <div class="health">
            <div class="health-fill"></div>
        </div>
    `;

    zombieLayer.appendChild(element);

    zombies.push({
        row,
        x: garden.clientWidth - 48,
        health: 100,
        maxHealth: 100,
        speed: 15 + Math.random() * 8,
        element,
        attackTimer: 0
    });

    spawned++;
    updateProgress();
}

// Tạo đạn
function shoot(plant) {
    const bullet = document.createElement("div");
    bullet.className = "bullet";

    bulletLayer.appendChild(bullet);

    const gardenRect = garden.getBoundingClientRect();
    const cellWidth = (garden.clientWidth - 75) / 9;
    const cellHeight = garden.clientHeight / 5;

    const x = 75 + (plant.col + 1) * cellWidth - 20;
    const y = plant.row * cellHeight + cellHeight / 2;

    bullets.push({
        x,
        y,
        row: plant.row,
        speed: 360,
        damage: 25,
        element: bullet
    });
}

// Tạo mặt trời
function createSun(x, y) {
    const item = document.createElement("div");
    item.className = "sun-item";
    item.textContent = "☀️";

    item.style.left = x + "px";
    item.style.top = y + "px";

    garden.appendChild(item);

    item.addEventListener("click", () => {
        if (item.dataset.collected) return;

        item.dataset.collected = "yes";
        sun += 25;
        updateSun();

        item.remove();
    });

    setTimeout(() => {
        item.remove();
    }, 9000);
}

// Zombie bị tiêu diệt
function removeZombie(zombie) {
    zombie.element.remove();

    zombies = zombies.filter(z => z !== zombie);

    defeated++;
    updateProgress();

    if (defeated >= totalZombies) {
        winGame();
    }
}

// Thanh tiến trình
function updateProgress() {
    document.getElementById("waveText").textContent =
        defeated + " / " + totalZombies;

    document.getElementById("progressFill").style.width =
        (defeated / totalZombies * 100) + "%";
}

// Hiển thị thông báo
function showMessage(text) {
    message.textContent = text;
    message.style.display = "block";

    setTimeout(() => {
        if (!gameOver) {
            message.style.display = "none";
        }
    }, 1200);
}

// Thắng
function winGame() {
    gameOver = true;
    running = false;

    message.innerHTML = "🏆 YOU WIN!<br><small>Bạn đã bảo vệ được khu vườn!</small>";
    message.style.display = "block";

    document.getElementById("status").textContent = "VICTORY!";
}

// Thua
function loseGame() {
    gameOver = true;
    running = false;

    message.innerHTML = "💀 GAME OVER!<br><small>Zombie đã xâm nhập ngôi nhà!</small>";
    message.style.display = "block";

    document.getElementById("status").textContent = "DEFEATED!";
}

// Vòng lặp game
let lastTime = 0;
let spawnTimer = 0;

function gameLoop(time) {
    requestAnimationFrame(gameLoop);

    if (!running || paused || gameOver) return;

    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    spawnTimer += delta;

    // Sinh zombie
    if (spawnTimer >= 3 && spawned < totalZombies) {
        spawnZombie();
        spawnTimer = 0;
    }

    const cellHeight = garden.clientHeight / 5;
    const cellWidth = (garden.clientWidth - 75) / 9;

    // Cây hoạt động
    plants.forEach(plant => {
        if (plant.type === "pea") {
            plant.lastShot += delta;

            if (plant.lastShot >= 1.4) {
                const enemyAhead = zombies.some(
                    z => z.row === plant.row &&
                    z.x > 75 + plant.col * cellWidth
                );

                if (enemyAhead) {
                    shoot(plant);
                    plant.lastShot = 0;
                }
            }
        }

        if (plant.type === "sun") {
            plant.lastSun += delta;

            if (plant.lastSun >= 7) {
                const x = 75 + plant.col * cellWidth + 20;
                const y = plant.row * cellHeight + 20;

                createSun(x, y);
                plant.lastSun = 0;
            }
        }
    });

    // Đạn bay
    bullets.forEach(bullet => {
        bullet.x += bullet.speed * delta;

        bullet.element.style.left = bullet.x + "px";
        bullet.element.style.top = bullet.y + "px";

        const target = zombies.find(z =>
            z.row === bullet.row &&
            bullet.x >= z.x &&
            bullet.x <= z.x + 42
        );

        if (target) {
            target.health -= bullet.damage;
            bullet.remove = true;

            const healthFill =
                target.element.querySelector(".health-fill");

            healthFill.style.width =
                Math.max(0, target.health / target.maxHealth * 100) + "%";

            if (target.health <= 0) {
                removeZombie(target);
            }
        }

        if (bullet.x > garden.clientWidth) {
            bullet.remove = true;
        }

        if (bullet.remove) {
            bullet.element.remove();
        }
    });

    bullets = bullets.filter(b => !b.remove);

    // Zombie di chuyển và tấn công
    zombies.forEach(zombie => {
        const blockingPlant = plants.find(p =>
            p.row === zombie.row &&
            zombie.x <= 75 + (p.col + 1) * cellWidth &&
            zombie.x >= 75 + p.col * cellWidth - 10
        );

        if (blockingPlant) {
            zombie.attackTimer += delta;

            if (zombie.attackTimer >= 1) {
                blockingPlant.health -= 20;
                zombie.attackTimer = 0;

                if (blockingPlant.health <= 0) {
                    blockingPlant.element.remove();
                    plants = plants.filter(p => p !== blockingPlant);
                }
            }
        } else {
            zombie.x -= zombie.speed * delta;
        }

        zombie.element.style.left = zombie.x + "px";
        zombie.element.style.top =
            zombie.row * cellHeight + cellHeight / 2 - 30 + "px";

        if (zombie.x <= 0) {
            loseGame();
        }
    });

    // Kiểm tra chiến thắng
    if (defeated >= totalZombies) {
        winGame();
    }
}

// Bắt đầu
document.getElementById("startBtn").addEventListener("click", () => {
    if (gameOver) return;

    running = true;
    paused = false;
    lastTime = performance.now();

    document.getElementById("status").textContent = "⚔️ FIGHTING!";
    message.style.display = "none";
});

// Tạm dừng
document.getElementById("pauseBtn").addEventListener("click", () => {
    if (!running || gameOver) return;

    paused = !paused;

    document.getElementById("status").textContent =
        paused ? "⏸ PAUSED" : "⚔️ FIGHTING!";

    if (!paused) lastTime = performance.now();
});

// Chơi lại
document.getElementById("restartBtn").addEventListener("click", () => {
    location.reload();
});

// Khởi động vòng lặp
requestAnimationFrame(gameLoop);

// Năng lượng khởi đầu
updateSun();
