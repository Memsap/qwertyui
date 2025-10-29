<!-- src/views/AboutView.vue -->
<template>
  <!-- HERO -->
  <section class="hero">
    <div class="hero-bg" role="img" aria-label="Airport terminal"></div>
    <div class="hero-overlay"></div>
    <div class="hero-content">
      <h1>About QFK Airport</h1>
      <p>
        We keep people and cargo moving—safely, on time, and with care—through modern
        operations, real-time monitoring, and a relentless focus on passenger experience.
      </p>
      <div class="hero-actions">
        <router-link to="/flights" class="btn">View Flights</router-link>
        <router-link to="/" class="btn btn-outline">Back to Dashboard</router-link>
      </div>
    </div>
  </section>

  <!-- BODY -->
  <section class="page">
    <!-- Mission -->
    <article class="card">
      <h2 class="h2">Our Mission</h2>
      <p class="lead">
        To deliver dependable airport operations that connect communities and power economies.
        We combine data-driven planning with on-the-ground excellence to reduce delays,
        streamline turnarounds, and improve every journey.
      </p>
    </article>

    <!-- Values -->
    <section class="grid-3">
      <div class="card">
        <h3 class="h3">Safety First</h3>
        <p>ICAO-aligned procedures, continuous training, and proactive maintenance keep people safe.</p>
      </div>
      <div class="card">
        <h3 class="h3">Service Always</h3>
        <p>Clear signage, responsive support, and accessible design for a smoother passenger flow.</p>
      </div>
      <div class="card">
        <h3 class="h3">Sustainable Growth</h3>
        <p>Efficient taxiing, waste reduction, and energy-smart terminals for a lighter footprint.</p>
      </div>
    </section>

    <!-- Stats -->
    <section class="stats">
      <div class="stat">
        <div class="value">8.2M</div>
        <div class="label">Passengers / year</div>
      </div>
      <div class="stat">
        <div class="value">120+</div>
        <div class="label">Daily flights</div>
      </div>
      <div class="stat">
        <div class="value">16min</div>
        <div class="label">Avg. turnaround</div>
      </div>
      <div class="stat">
        <div class="value">98.7%</div>
        <div class="label">Baggage accuracy</div>
      </div>
    </section>

    <!-- Team -->
    <section class="card">
      <h2 class="h2">Leadership Team</h2>
      <div class="team">
        <div class="member">
          <div class="avatar">MN</div>
          <div>
            <div class="name">Maryam Nuhu</div>
            <div class="role">Chief Operations Officer</div>
          </div>
        </div>
        <div class="member">
          <div class="avatar">DY</div>
          <div>
            <div class="name">Dylan</div>
            <div class="role">Head of Airside & Safety</div>
          </div>
        </div>
        <div class="member">
          <div class="avatar">MI</div>
          <div>
            <div class="name">Mike</div>
            <div class="role">Passenger Experience Director</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Contact -->
    <section class="grid-2">
      <div class="card">
        <h2 class="h2">Contact</h2>
        <ul class="list">
          <li><strong>Operations:</strong> ops@qfk-airport.example</li>
          <li><strong>Media:</strong> media@qfk-airport.example</li>
          <li><strong>Phone:</strong> 0708768499</li>
          <li><strong>Address:</strong> Airport Road, QFK City</li>
        </ul>
      </div>
      <!-- <div class="card">
        <h2 class="h2">Careers</h2>
        <p>We’re always hiring talented people in airside, terminal services, and engineering.</p>
        <router-link class="btn small" to="/about">See openings</router-link>
      </div> -->
    </section>
  </section>
</template>

<script setup>
// purely presentational; no script logic required right now
</script>

<style scoped>
:root{
  --brand:#0b3d60;
  --text:#111827;
  --muted:#6b7280;
  --ring:#e5e7eb;
  --card:#fff;
}

/* HERO */
.hero{
  position: relative;
  min-height: 340px;
  border-radius: 16px;
  overflow: hidden;
  margin: 12px 0 18px;
}
.hero-bg{
  position:absolute; inset:0;
  background: url('/images/Jumbo.jpg') center/cover no-repeat;
  transform: scale(1.02);
}
.hero-overlay{
  position:absolute; inset:0;
  background: linear-gradient(180deg, rgba(0,0,0,.25), rgba(0,0,0,.55));
}
.hero-content{
  position:relative; z-index:1;
  display:flex; flex-direction:column; justify-content:center;
  height:100%; padding: 26px 18px; color:#fff;
  text-shadow: 0 1px 2px rgba(0,0,0,.35);
}
.hero h1{
  font-size: clamp(26px, 3.2vw, 40px);
  font-weight: 900; margin: 2px 0 8px;
}
.hero p{
  max-width: 820px; font-size: clamp(14px, 1.4vw, 18px); opacity:.95;
}
.hero-actions{ display:flex; gap:10px; flex-wrap:wrap; margin-top:14px }
.btn{
  display:inline-block; text-decoration:none; cursor:pointer;
  background: var(--brand); color:#fff; border:0; padding:10px 14px;
  border-radius: 10px; font-weight: 700;
  box-shadow: 0 6px 14px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.12);
  transition: transform .12s ease, box-shadow .12s ease, background .12s ease;
}
.btn:hover{ transform: translateY(-2px); box-shadow:0 10px 20px rgba(0,0,0,.3) }
.btn:active{ transform: translateY(0); box-shadow:0 6px 12px rgba(0,0,0,.25) }
.btn.btn-outline{ background:transparent; border:2px solid #fff }
.btn.btn-outline:hover{ background:rgba(255,255,255,.12) }
.btn.small{ padding:8px 12px; border-radius:8px }

/* PAGE WRAPPER */
.page{ display:flex; flex-direction:column; gap:14px; padding-bottom: 24px; }

/* CARDS & TYPOGRAPHY */
.card{
  background: var(--card);
  border: 1px solid var(--ring);
  border-radius: 12px;
  padding: 14px;
  box-shadow: 0 4px 10px rgba(0,0,0,.06);
}
.h2{ font-size: 20px; font-weight: 800; margin: 4px 0 8px }
.h3{ font-size: 16px; font-weight: 800; margin-bottom: 6px }
.lead{ color: var(--text); font-size: 15.5px }
.list{ margin: 8px 0 0 0; padding:0; list-style: none }
.list li{ padding: 6px 0; border-bottom: 1px dashed #eee }
.list li:last-child{ border-bottom: 0 }

/* GRIDS */
.grid-3{
  display:grid; gap:12px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.grid-2{
  display:grid; gap:12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

/* STATS */
.stats{
  display:grid; gap:12px; margin: 2px 0 4px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.stat{
  background:#0b3d60; color:#fff; border-radius:12px; padding:14px;
  text-align:center; box-shadow: 0 6px 14px rgba(0,0,0,.18);
}
.stat .value{ font-size: 22px; font-weight: 900 }
.stat .label{ opacity:.9; margin-top: 4px }

/* TEAM */
.team{ display:grid; gap:12px; grid-template-columns: repeat(3, minmax(0, 1fr)) }
.member{
  display:flex; gap:10px; align-items:center; padding:8px 0; border-bottom:1px dashed #eee
}
.member:last-child{ border-bottom:0 }
.avatar{
  width:40px; height:40px; border-radius:50%;
  display:grid; place-items:center; font-weight:900; color:#0b3d60; background:#e6f1ff;
  border:1px solid #cfe4ff;
}
.name{ font-weight:800 }
.role{ color:#6b7280; font-size: 13px }

/* RESPONSIVE */
@media (max-width: 1024px){
  .grid-3{ grid-template-columns: 1fr 1fr }
  .stats{ grid-template-columns: 1fr 1fr }
  .team{ grid-template-columns: 1fr 1fr }
}
@media (max-width: 640px){
  .grid-3, .grid-2{ grid-template-columns: 1fr }
  .stats{ grid-template-columns: 1fr 1fr }
  .team{ grid-template-columns: 1fr }
}
</style>
