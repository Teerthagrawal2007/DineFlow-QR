/**
 * Waiting-Time Entertainment Games & Coupon Reward Engine
 */
(function (global) {
  const WHEEL_SEGMENTS = [
    { label: '10% OFF', color: '#f97316', percent: 10, flat: 0, prefix: 'SPIN10' },
    { label: '₹50 OFF', color: '#eab308', percent: 0, flat: 50, prefix: 'SAVE50' },
    { label: '15% OFF', color: '#16a34a', percent: 15, flat: 0, prefix: 'CHEF15' },
    { label: 'Try Again', color: '#64748b', percent: 0, flat: 0, prefix: null },
    { label: '20% OFF', color: '#dc2626', percent: 20, flat: 0, prefix: 'VIP20' },
    { label: '₹150 OFF', color: '#0284c7', percent: 0, flat: 150, prefix: 'TREAT150' }
  ];

  const TRIVIA_QUESTIONS = [
    {
      q: 'Which spice gives authentic Hyderabadi Dum Biryani its royal golden hue and floral aroma?',
      options: ['Turmeric', 'Saffron (Kesar)', 'Star Anise'],
      answer: 1
    },
    {
      q: 'What is the traditional charcoal-fired clay oven used to bake Naan and roast kebabs called?',
      options: ['Tandoor', 'Tawa', 'Kadai'],
      answer: 0
    },
    {
      q: 'Which city is famous for inventing creamy Butter Chicken (Murgh Makhani) in the 1950s?',
      options: ['Mumbai', 'Delhi', 'Jaipur'],
      answer: 1
    }
  ];

  let wheelRotation = 0;
  let spinning = false;

  function drawWheel() {
    const canvas = document.getElementById('wheelCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r = cx - 4;
    const arc = (2 * Math.PI) / WHEEL_SEGMENTS.length;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    WHEEL_SEGMENTS.forEach((seg, i) => {
      const start = i * arc - Math.PI / 2;
      const end = start + arc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + arc / 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(seg.label, r - 14, 4);
      ctx.restore();
    });
  }

  function spinWheel(onWinCoupon) {
    if (spinning) return;
    const wheelCanvas = document.getElementById('wheelCanvas');
    const wheelResult = document.getElementById('wheelResult');
    if (!wheelCanvas || !wheelResult) return;

    spinning = true;
    wheelResult.textContent = 'Spinning... Good luck!';
    const idx = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const segAngle = 360 / WHEEL_SEGMENTS.length;
    const targetAngle = 360 - (idx * segAngle + segAngle / 2);
    wheelRotation += 360 * 5 + targetAngle - (wheelRotation % 360);
    wheelCanvas.style.transform = `rotate(${wheelRotation}deg)`;

    setTimeout(async () => {
      spinning = false;
      const won = WHEEL_SEGMENTS[idx];
      if (!won.prefix) {
        wheelResult.textContent = 'Almost! Spin again for a reward.';
        return;
      }
      const coupon = await onWinCoupon({
        game: 'Flavor Wheel',
        prefix: won.prefix,
        discountPercent: won.percent,
        flatDiscount: won.flat,
        label: `${won.label} (Flavor Wheel)`
      });
      if (coupon) {
        wheelResult.textContent = `🎉 You won ${won.label}! Code: ${coupon.code}`;
      } else {
        wheelResult.textContent = 'Could not claim reward. Try again!';
      }
    }, 3900);
  }

  function initMemoryGame(onWinCoupon) {
    const grid = document.getElementById('memoryGrid');
    const statusEl = document.getElementById('memoryStatus');
    if (!grid || !statusEl) return;

    const EMOJIS = ['🍛', '🫓', '🍢', '🥭', '🫖', '🍮'];
    const memCards = [...EMOJIS, ...EMOJIS].sort(() => Math.random() - 0.5);
    let flipped = [];
    let matchedCount = 0;
    let moves = 0;
    let locked = false;

    statusEl.textContent = 'Match all 6 pairs to win ₹120 OFF! (Moves: 0)';
    grid.innerHTML = '';

    memCards.forEach((emoji, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mem-card';
      btn.textContent = '❓';
      btn.addEventListener('click', async () => {
        if (locked || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
        btn.classList.add('flipped');
        btn.textContent = emoji;
        flipped.push({ idx, emoji, btn });

        if (flipped.length === 2) {
          moves++;
          statusEl.textContent = `Match all 6 pairs to win ₹120 OFF! (Moves: ${moves})`;
          const [a, b] = flipped;
          if (a.emoji === b.emoji) {
            a.btn.classList.add('matched');
            b.btn.classList.add('matched');
            flipped = [];
            matchedCount += 2;
            if (matchedCount === memCards.length) {
              const coupon = await onWinCoupon({
                game: 'Memory Match',
                prefix: 'MEM120',
                discountPercent: 0,
                flatDiscount: 120,
                label: '₹120 OFF (Memory Match Winner)'
              });
              if (coupon) {
                statusEl.textContent = `🏆 Cleared in ${moves} moves! Won ₹120 OFF (${coupon.code})`;
              }
            }
          } else {
            locked = true;
            setTimeout(() => {
              a.btn.classList.remove('flipped');
              b.btn.classList.remove('flipped');
              a.btn.textContent = '❓';
              b.btn.textContent = '❓';
              flipped = [];
              locked = false;
            }, 650);
          }
        }
      });
      grid.appendChild(btn);
    });
  }

  function initTrivia(onWinCoupon) {
    const container = document.getElementById('triviaBox');
    if (!container) return;

    let triviaStep = 0;
    let triviaScore = 0;

    function renderTrivia() {
      if (triviaStep >= TRIVIA_QUESTIONS.length) {
        const won = triviaScore >= 2;
        container.innerHTML = `
          <div style="text-align:center;padding:12px 0;">
            <div style="font-size:1.8rem;">${won ? '🏆' : '👏'}</div>
            <p style="font-weight:700;margin:6px 0;">You scored ${triviaScore} / ${TRIVIA_QUESTIONS.length}</p>
            <p id="triviaRewardMsg" style="font-size:0.84rem;color:var(--text-muted);margin-bottom:10px;"></p>
            <button class="chip" id="btnRetryTrivia">↻ Play Again</button>
          </div>
        `;
        if (won) {
          onWinCoupon({
            game: 'Foodie Trivia',
            prefix: 'QUIZ15',
            discountPercent: 15,
            flatDiscount: 0,
            label: '15% OFF (Trivia Master)'
          }).then((coupon) => {
            const msg = document.getElementById('triviaRewardMsg');
            if (msg && coupon) msg.textContent = `Unlocked 15% OFF! Code: ${coupon.code}`;
          });
        } else {
          const msg = document.getElementById('triviaRewardMsg');
          if (msg) msg.textContent = 'Score at least 2/3 to unlock the 15% OFF coupon!';
        }
        document.getElementById('btnRetryTrivia').addEventListener('click', () => {
          triviaStep = 0;
          triviaScore = 0;
          renderTrivia();
        });
        return;
      }

      const item = TRIVIA_QUESTIONS[triviaStep];
      container.innerHTML = `
        <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Question ${triviaStep + 1} of ${TRIVIA_QUESTIONS.length}</div>
        <div style="font-weight:700;font-size:0.92rem;margin-bottom:10px;">${item.q}</div>
        <div style="display:flex;flex-direction:column;gap:8px;" id="triviaOpts"></div>
      `;
      const optsDiv = document.getElementById('triviaOpts');
      item.options.forEach((opt, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'option-pill';
        b.style.textAlign = 'left';
        b.textContent = opt;
        b.addEventListener('click', () => {
          if (i === item.answer) triviaScore++;
          triviaStep++;
          renderTrivia();
        });
        optsDiv.appendChild(b);
      });
    }

    renderTrivia();
  }

  global.DineGames = {
    drawWheel,
    spinWheel,
    initMemoryGame,
    initTrivia
  };
})(window);
