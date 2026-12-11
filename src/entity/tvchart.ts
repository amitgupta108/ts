import { createChart, CandlestickSeries, LineSeries } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, SeriesType, UTCTimestamp } from 'lightweight-charts';

import { UIApp } from '../app/ui.js';
import { HTMLContainer } from '../comp/html/container.js';
import { EventService } from "../services/eventservice.js";
import { AppEvent } from '../utils/event.js';
import type { ChartLayout } from "../utils/types.js"
import type { UIComponent } from '../utils/interfaces.js';

const nTVtime = (time: number) => time + 330 * 60;
const sTVtime = (time: string) => new Date(time).getTime() / 1000 + 330 * 60;

const ema_alpha = 2 / 21;
const ema_beta = 1 - ema_alpha;
const ema = (previous: number, current: number) => {
    return ema_alpha * current + ema_beta * previous;
};

const chartOptions = {
    autoSize: true,
    leftPriceScale: {
        visible: true,
    },
    layout: {
        textColor: '#f4f4f4b1',
        background: { color: '#1d16160e' },
        attributionLogo: false,
    },
    grid: {
        vertLines: { color: '#171717ff' },
        horzLines: { color: '#17171742' },
    },
    timeScale: {
        timeVisible: true
    }
};

type SeriesWrapper = {
    ref: ISeriesApi<SeriesType>,
    ema_ref: ISeriesApi<SeriesType>,
    ema_val: number
}

export class TVChart implements UIComponent {
    self: IChartApi;
    series: Map<string, SeriesWrapper> = new Map();
    container: HTMLContainer;
    parent: UIApp;

    constructor(containerid: string, parent: UIApp) {
        this.container = HTMLContainer.getInstance(containerid);
        this.self = createChart(this.container.self! as HTMLDivElement, chartOptions) as IChartApi;
        this.parent = parent;
    }

    init() {
        this.container.addEventListener('tgpanel', (event: Event) => {
            this.handleContainerEvents(event as AppEvent);
        });

        this.parent.eventer?.addEventListener('quote', (e: any) => {
            this.renderChart(e.detail.symbol!, e.detail);
        });

        this.parent.eventer?.addEventListener('historyv2', (e: any) => {
            if (this.series.get(e.detail.symbol!) !== undefined)
                this.renderHistory(e.detail.symbol!, e.detail.qA!);
        });

        this.self.timeScale().fitContent();
        this.self.timeScale().scrollToPosition(10, false);
    }

    load(layout: { pane0: ChartLayout[], pane1: ChartLayout[] }) {
        for (const [paneIndex, pane_layout] of Object.entries(layout)) {
            for (const series_layout of pane_layout) {
                const { symbol, pricescale, ema } = series_layout;
                const s = {
                    ref: this.self.addSeries(CandlestickSeries, { priceScaleId: pricescale }, parseInt(paneIndex.slice(4))),
                    ema_ref: (ema) ? this.self.addSeries(LineSeries, { priceScaleId: pricescale, color: '#2962FF', lineWidth: 2 }, parseInt(paneIndex.slice(4))) : undefined,
                    ema_val: 0
                } as SeriesWrapper;
                this.series.set(symbol, s);
            }
        }
    }

    handleContainerEvents(event: AppEvent): void {
        if (event.containerid !== this.container.self.id)
            return;

        if (event.targetid === 'run-btn') {
            this.series.forEach((s, k) => {
                this.self.removeSeries(s.ref);
                if (s.ema_ref)
                    this.self.removeSeries(s.ema_ref);

                this.series.delete(k);
            });
            const layout = this.getChartConfig();
            this.load(layout);
        }
    }

    private getChartConfig(): { pane0: ChartLayout[], pane1: ChartLayout[] } {
        let layout: { pane0: ChartLayout[], pane1: ChartLayout[] } = { pane0: [], pane1: [] };
        let symbols = this.parent.getSymbolsByNames(['IDX', 'FUT']);

        for (const s of symbols) {
            if (s.endsWith('FUT'))
                layout.pane0.push({ symbol: s, pricescale: "right", ema: true });
            else
                layout.pane1.push({ symbol: s, pricescale: "right", ema: true })
        }
        if (symbols.length > 0) {
            if (!symbols.at(0)?.includes('CRUDEOIL')) {
                this.parent.requestHistory(symbols);
                layout.pane0.push({ symbol: 'VIX', pricescale: "left", ema: false });
            }
            this.parent.subscribeSymbols(symbols);
        }
        return layout;
    }

    private renderHistory(symbol: string, qA: string[][]) {
        const s = this.series.get(symbol)!;
        var qs = this.historyData(qA) as any[];
        s.ref.setData(qs);
        if (s.ema_ref != undefined)
            s.ema_ref.setData(qs);
    }

    private historyData(qA: string[][]) {
        if (qA === undefined || qA === null || qA.length === 0)
            return;
        const qs: any[] = Array(qA.length);
        for (var i = 0; i < qA.length; i++) {
            qs[i] = {
                time: sTVtime(qA[i]![0]!) as UTCTimestamp,
                open: parseFloat(qA[i]![1]!) as number,
                high: parseFloat(qA[i]![2]!) as number,
                low: parseFloat(qA[i]![3]!) as number,
                close: parseFloat(qA[i]![4]!) as number,
                value: i === 0 ? parseFloat(qA[i]![4]!) as number : ema(qs[i - 1].value, parseFloat(qA[i]![4]!) as number)
            }
        }
        return qs;
    }

    private renderChart(symbol: string, q: any) {
        if (this.series.get(symbol) === undefined)
            return;

        const s = this.series.get(symbol)!;

        var curCandle = s.ref.data().at(-1) as any;
        const newCan = curCandle === undefined || nTVtime(q.ltt) - curCandle.time > 299;
        let c;
        if (newCan)
            c = this.newCandle(q, curCandle);
        else
            c = this.updateCandle(q, curCandle);

        s.ref.update(c);
        if (s.ema_ref !== undefined) {
            if (newCan)
                s.ema_val = s.ema_ref.data().at(-1) === undefined ? q.ltp : (s.ema_ref.data().at(-1) as any).value;
            s.ema_ref.update({ time: c.time, value: ema(s.ema_val, q.ltp) });
        }
    }

    private newCandle(q: any, curCandle: any) {
        return {
            time: nTVtime(q.ltt) - (nTVtime(q.ltt) % 300),
            open: (curCandle) ? curCandle.close : q.open ?? q.ltp,
            high: q.ltp,
            low: q.ltp,
            close: q.ltp
        };
    }

    private updateCandle(q: any, curCandle: any) {
        curCandle.high = Math.max(q.ltp, curCandle.high);
        curCandle.low = Math.min(q.ltp, curCandle.low);
        curCandle.close = q.ltp;

        return curCandle;
    }
}