import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";

/**
 * Enregistrement centralisé des éléments Chart.js utilisés dans l'app
 * (dashboards, statistiques). Importer ce module une fois suffit à activer
 * Bar / Doughnut / Line. Idempotent : Chart.js ignore les ré-enregistrements.
 */
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
);

export const CHART_COLORS = [
  "#e8c97a",
  "#4f7cff",
  "#5ad1e8",
  "#34d399",
  "#f472b6",
  "#a78bfa",
  "#fb923c",
  "#94a3b8",
];

export const chartDefaults = {
  color: "#8b93ad",
  borderColor: "#232a45",
};
