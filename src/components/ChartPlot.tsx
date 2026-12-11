import { useLayoutEffect, useRef, useState } from "react";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";
import { formatARS } from "../utils/format.js";
import styles from "./PriceHistoryChart.module.css";

// Este archivo es el único que importa Recharts. PriceHistoryChart lo carga
// con lazy(), así que Recharts no viaja en el JavaScript inicial de la app.

const CHART_HEIGHT = 180;

export interface ChartPoint {
    price: number;
    date: string;
}

// El gráfico en sí. Está separado para poder medir su ancho apenas se monta.
export function ChartPlot({ data }: { data: ChartPoint[] }) {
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