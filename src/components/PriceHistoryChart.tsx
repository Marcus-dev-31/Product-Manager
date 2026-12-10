import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  getProductHistory,
  type PriceHistoryEntry,
} from "../services/productService.js";
import { formatARS } from "../utils/format.js";
import { relativeDate } from "../utils/date.js";
import styles from "./PriceHistoryChart.module.css";

interface Props {
  productId: string;
  currentPrice: number;
  currentDate: string;
  historyCount: number;
}

const CHART_HEIGHT = 180;

interface ChartPoint {
  price: number;
  date: string;
}

// El gráfico en sí. Está separado para poder medir su ancho apenas se monta.
function ChartPlot({ data }: { data: ChartPoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // useLayoutEffect corre ANTES de que el navegador pinte la pantalla.
  // ResponsiveContainer mide recién después del primer pintado, y por eso
  // se veía un cuadro en blanco antes de que apareciera el gráfico.
  useLayoutEffect(() => {
    if (ref.current) setWidth(ref.current.getBoundingClientRect().width);
  }, []);

  return (
    <div ref={ref} className={styles.plot}>
      {width > 0 && (
        <ResponsiveContainer
          width="100%"
          height={CHART_HEIGHT}
          initialDimension={{ width, height: CHART_HEIGHT }}
        >
          <LineChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              width={40}
            />
            <Tooltip
              formatter={(value) => [formatARS(Number(value)), "Precio"]}
              labelStyle={{ fontSize: 11 }}
              contentStyle={{
                borderRadius: 8,
                border: "1px solid rgba(0,0,0,0.08)",
                fontSize: 12,
              }}
            />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#E8590C"
              strokeWidth={2}
              dot={{ fill: "#E8590C", r: 4 }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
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
      <ChartPlot data={chartData} />
    </div>
  );
}