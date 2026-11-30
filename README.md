# Aviate — Flight Operations Analytics Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.3-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![Recharts](https://img.shields.io/badge/Recharts-3.10-22B5BF?style=flat-square)](https://recharts.org/)
[![DuckDB](https://img.shields.io/badge/DuckDB-1.0+-FFF000?style=flat-square&logo=duckdb&logoColor=black)](https://duckdb.org/)
[![dbt Core](https://img.shields.io/badge/dbt_Core-1.12-FF694B?style=flat-square&logo=dbt)](https://www.getdbt.com/)
[![Apache Airflow](https://img.shields.io/badge/Apache_Airflow-2.9.1-017CEE?style=flat-square&logo=apacheairflow)](https://airflow.apache.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Cloud_DW-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)

**Aviate** is an end-to-end data pipeline and interactive aviation analytics platform built on US commercial flight records from the Bureau of Transportation Statistics (BTS). It ingests and cleans **3.0M flight records** across **18 carriers** and **380 airports** using DuckDB and dbt, orchestrates workflows with Airflow, and serves a high-craft Next.js analytics dashboard backed by Supabase.

---

## Key UX & Visualization Highlights

* **Editorial Light & "Flight Deck" Dark Mode**: Theme-aware CSS design tokens with instant switching and zero-flash pre-paint persistence.
* **Global `⌘K` / `Ctrl+K` Command Palette**: Jump immediately to any page, airport (`ORD`, `ATL`, `DEN`), carrier, year filter (`2019–2023`), or theme preference.
* **Interactive US Hub & Corridor Maps (`d3-geo` + `us-atlas`)**:
  * **Hub Delay Map**: Proportional traffic bubbles colored by net delay (`dep + arr`), **All US / Northeast / Midwest / South / West** region zoom, and live cross-highlighting across Airport charts.
  * **Corridor Arc Map**: Curved flight arcs with directional animated flight pulses and **Worst Delay Corridors / Busiest Corridors** toggles.
* **Slide-Over Inspector Drawers**: Click any carrier, airport hub, or route corridor to inspect metrics, monthly trend sparklines, and deep-filtered drill-down links.
* **Upgraded Chart Suite**:
  * **Overview**: KPI strip with inline monthly SVG sparklines, interactive **Flight status breakdown** donut with live center readout, and an **Operational highlights** bento grid.
  * **Airlines**: Leader-highlighted reliability rankings, **Flight Count vs. % Share** grouped bars, and a **Head-to-head carrier comparison** multi-line chart (up to 4 carriers).
  * **Trends**: GitHub-style **Daily disruption calendar heatmap**, **14-day rolling average** overlay with interactive `<Brush>` zoom scrubber, and **Delay Minutes vs. % Share** stacked cause breakdown.
  * **Pipeline Architecture**: Interactive ETL stage explorer with animated SVG data-flow connectors and expandable SQL/dbt snippets.
* **Power-User Table & Nav UX**: Rank badges, inline micro-bars, one-click **Export CSV**, compact/comfortable density toggle, shimmer loading skeletons, responsive mobile navigation, and graceful offline/empty-state banners.

---

## Dashboard Showcase

### 1. Operations Overview
System-wide KPIs with monthly sparklines, interactive flight status donut, monthly delay trend with disruption markers, and clickable **Operational highlights** bento cards.

![Flight Operations Overview](dashboard/pics/Overview.png)

---

### 2. Airline Performance & Head-to-Head Comparison
Carrier reliability scores, delayed vs. cancelled volume/rate toggle, up-to-4 carrier trajectory comparison, and searchable table with rank badges, micro-bars, CSV export, and slide-over inspector drawers.

![Airline Performance](dashboard/pics/Airlines.png)

---

### 3. Airport Operations & US Hub Map
Interactive Albers USA hub delay map with regional zoom and linked cross-highlighting into the departure vs. arrival delay quadrant matrix and busiest hubs chart:

![US Hub Delay Map](dashboard/pics/Airport1.png)
![Airport Delay Scatter Matrix & Busiest Hubs](dashboard/pics/Airport2.png)

---

### 4. Route Performance & Corridor Reliability
Curved US flight corridor map with directional flight pulses, corridor delay rankings, origin/carrier filtering, and clickable corridor inspection:

![Route Performance](dashboard/pics/Routes.png)

---

### 5. Historical Trends, Calendar Heatmap & Delay Causes
Year-by-year daily disruption calendar heatmap, 14-day smoothed daily trends with `<Brush>` zoom, and interactive stacked delay cause attribution (`Late aircraft`, `Carrier`, `NAS`, `Weather`, `Security`):

![Daily Disruption Calendar & Trends](dashboard/pics/trends1.png)
![Delay Cause Breakdown & Daily Table](dashboard/pics/trends2.png)

---

### 6. Interactive Pipeline Architecture
Animated ETL flow inspector covering BTS raw CSVs, Airflow orchestration, DuckDB vectorized cleaning, PostgreSQL staging, dbt mart tests, and Supabase serving:

![Pipeline Architecture](dashboard/pics/Pipeline.png)

---

## Architecture & Data Pipeline

![Aviate Architecture](archi.png)

<details>
<summary>Click to view ASCII Pipeline Diagram</summary>

```
┌─────────────────────────┐
│ Bureau of Transportation│
│    Statistics (BTS)     │
│   (3.0M Flight CSVs)    │
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│     Apache Airflow      │  ◄── DAG Orchestration & Scheduling
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│         DuckDB          │  ◄── In-Process Analytical Processing, Vectorized
│   (High-Perf Engine)    │      Cleaning, Schema Enforcement & Type Casting
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│    PostgreSQL (DW)      │  ◄── High-Throughput Bulk Staging Warehouse
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│        dbt Core         │  ◄── 5 Dimensional Analytical Marts +
│   (Postgres Adapter)    │      8 Data Quality Tests
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│  publish_marts (Sync)   │  ◄── Batched Cloud Synchronization (page_size=5000)
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│   Supabase Cloud DB     │  ◄── Secure Managed Cloud Warehouse
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│     Next.js 16 App      │  ◄── Server Components, Recharts 3, d3-geo Maps,
│       (Dashboard)       │      Flight Deck Theme & Tabular Numerals
└─────────────────────────┘
```
</details>

---

## Analytical Data Marts (dbt)

The transformation layer produces 5 curated data marts modeled for low-latency querying:

| Mart Name | Granularity | Key Metrics | dbt Tests |
| :--- | :--- | :--- | :--- |
| **`mart_airline_performance`** | `carrier`, `flight_month` | Total flights, delayed flights, cancelled flights, avg delay min, reliability score | `unique`, `not_null` |
| **`mart_airport_performance`** | `airport_code`, `flight_month` | Departures, arrivals, avg departure delay, avg arrival delay, cancellations | `unique`, `not_null` |
| **`mart_route_reliability`** | `origin`, `dest`, `carrier`, `flight_month` | Corridor flight count, delay rate, cancellation rate, avg corridor delay | `not_null` |
| **`mart_delay_trends`** | `flight_date` | Daily total flights, delayed flights, cancelled flights, avg daily delay | `unique`, `not_null` |
| **`mart_delay_causes`** | `carrier`, `flight_month` | Carrier delay, weather delay, NAS delay, security delay, late aircraft delay | `not_null` |

---

## Technology Stack

| Layer | Technologies | Description |
| :--- | :--- | :--- |
| **Analytical Ingestion** | `DuckDB 1.0+` | Vectorized SQL cleaning, schema validation, and null resolution across 3.0M rows |
| **Orchestration** | `Apache Airflow 2.9+` | Containerized DAG scheduling (`historical_backfill`, `monthly_flight_refresh`) |
| **Data Transformation** | `dbt Core 1.12+` | SQL modeling, incremental aggregation, and automated testing assertions |
| **Local Staging Storage** | `PostgreSQL 15` | Staging data warehouse containerized via Docker |
| **Cloud Serving Warehouse** | `Supabase` | Managed Cloud PostgreSQL layer serving the dashboard |
| **Web Dashboard** | `Next.js 16`, `React 19`, `TypeScript` | Server Components, `⌘K` command palette, inspector drawers, and light/dark design tokens |
| **Data Visualization** | `Recharts 3`, `d3-geo`, `topojson-client`, `us-atlas` | Albers USA hub/corridor maps, calendar heatmaps, scatter matrices, and area/bar/line charts |
| **Containerization** | `Docker`, `Docker Compose` | Multi-container environment (Airflow Init/Web/Scheduler, PostgreSQL) |

---

## Quickstart

```bash
# 1. Clone repo & setup env
git clone https://github.com/ayushcodes27/aviate.git && cd aviate
cp .env.example .env

# 2. Launch infrastructure (Postgres, Airflow)
docker compose up -d

# 3. Run DuckDB ingestion & dbt transformations
docker exec -e POSTGRES_HOST=postgres aviate_airflow_scheduler python3 /opt/airflow/processing/duckdb_flights.py --file flights_sample_3m.csv --period 2023-Q1
docker exec -e POSTGRES_HOST=postgres aviate_airflow_scheduler bash -c "cd /opt/airflow/transform && dbt build --profiles-dir ."

# 4. Sync marts to Supabase & launch dashboard
python sync/publish_marts.py
cd dashboard && npm install && npm run dev
```

> **Services**: Dashboard (`http://localhost:3000`) • Airflow (`http://localhost:8085` admin/admin) • Postgres (`localhost:5434`)

---

## Repository Structure

```
├── dashboard/       # Next.js 16 analytics dashboard, d3-geo maps & Recharts 3 suite
├── ingestion/       # BTS flight data extraction & registration scripts
├── orchestration/   # Apache Airflow DAGs (backfill & monthly refresh)
├── processing/      # DuckDB batch cleaning & transformation scripts
├── sync/            # Cloud data mart synchronization (publish_marts.py)
├── transform/       # dbt models, data marts & schema tests
└── docker-compose.yml
```

---

## Data Quality & Testing

Data integrity is enforced at every layer of the pipeline:
1. **DuckDB Schema Validation**: Drops orphan flight records, enforces typed column conversions, casts categorical carrier codes, and treats null delay offsets.
2. **dbt Assertions**:
   - `unique` constraints on carrier-month and airport-month combinations.
   - `not_null` assertions across all primary delay metrics.
   - Referential integrity checks between staging views and marts.
3. **Continuous Monitoring**: Pipeline stages, sample SQL, and mart test status are tracked via the interactive [Pipeline Architecture](dashboard/src/app/pipeline/page.tsx) monitor.

---

## License
This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
