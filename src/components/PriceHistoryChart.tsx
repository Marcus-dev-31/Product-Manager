import { Suspense, lazy, useEffect, useState } from "react";
import {
  getProductHistory,
  type PriceHistoryEntry,
} from "../services/productService.js";
import { relativeDate } from "../utils/date.js";
import styles from "./PriceHistoryChart.module.css";

// El gráfico (con Recharts, que es pesado) se descarga aparte, solo cuando hace falta.
const loadChartPlot = () => import("./ChartPlot.js");
const ChartPlot = lazy(() =>
  loadChartPlot().then((m) => ({ default: m.ChartPlot })),
);

interface Props {
  productId: string;
  currentPrice: number;
  currentDate: string;
  historyCount: number;
}

const EmptyHistory = () => (
  <div className={styles.empty}>
    <p>Todavía no hay historial de precios.</p>
    <p>Aparecerá acá cuando edites el precio por primera vez.</p>
  </div>
);

export function PriceHistoryChart({
  productId,
  currentPrice,
  currentDate,
  historyCount,
}: Props) {
  const [history, setHistory] = useState<PriceHistoryEntry[]>([]);
  const [loading, setLoading] = useState(historyCount > 0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (historyCount === 0) {
      setHistory([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setFailed(false);

    // Empieza a descargar el gráfico mientras se pide el historial:
    // las dos descargas van en paralelo y no una después de la otra.
    loadChartPlot();

    const load = async () => {
      try {
        const data = await getProductHistory(productId);
        if (!cancelled) setHistory(data);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();

    return () => {
      cancelled = true;
    };
  }, [productId, historyCount]);

  // Sin historial: no hay nada que pedir ni que esperar
  if (historyCount === 0) return <EmptyHistory />;

  // Cargando o error: misma estructura que el gráfico, así ocupa el mismo alto
  if (loading || failed) {
    return (
      <div className={styles.chart}>
        <p className={styles.title}>Historial de precios</p>
        <div className={styles.skeleton}>
          {failed ? "El historial se ve solo con internet" : "Cargando..."}
        </div>
      </div>
    );
  }

  const chartData = [
    ...history.map((h) => ({
      price: h.price,
      date: relativeDate(h.createdAt),
    })),
    {
      price: currentPrice,
      date: relativeDate(currentDate),
    },
  ];

  if (chartData.length < 2) return <EmptyHistory />;

  return (
    <div className={styles.chart}>
      <p className={styles.title}>Historial de precios</p>
      <Suspense fallback={<div className={styles.skeleton}>Cargando...</div>}>
        <ChartPlot data={chartData} />
      </Suspense>
    </div>
  );
}