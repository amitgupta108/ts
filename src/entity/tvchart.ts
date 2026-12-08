import { createChart, CandlestickSeries, LineSeries } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, SeriesType, UTCTimestamp } from 'lightweight-charts';

import { UIApp } from '../app/ui.js';
import { HTMLContainer } from '../comp/html/container.js';
import { Eventer } from "../services/eventservice.js";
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

        Eventer.addEventListener('quote', (e: any) => {
            this.renderChart(e.detail.symbol!, e.detail);
        });

        Eventer.addEventListener('historyv2', (e: any) => {
            if (this.series.get(e.detail.symbol!) !== undefined)
                this.renderHistory(e.detail.symbol!, e.detail.qA!);
        });

        this.self.timeScale().fitContent();
        this.self.timeScale().scrollToPosition(10, false);
    }

    load(layout: ChartLayout[][]) {
        for (const [paneIndex, pane_layout] of layout.entries()) {
            for (const series_layout of pane_layout) {
                const { symbol, pricescale, ema } = series_layout;
                const s = {
                    ref: this.self.addSeries(CandlestickSeries, { priceScaleId: pricescale }, paneIndex),
                    ema_ref: (ema) ? this.self.addSeries(LineSeries, { priceScaleId: pricescale, color: '#2962FF', lineWidth: 2 }, paneIndex) : undefined,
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

    private getChartConfig(): ChartLayout[][] {
        const stockCode = this.parent.getProfileProperty('stockCode') as string;

        let layout: ChartLayout[][] = [];
        let symbols: string[] = [];

        if (stockCode === 'CRUDEOIL') {
            symbols = [stockCode + this.parent.getProfileProperty('fExpiry')! + 'FUT'];
            layout = [[
                { symbol: symbols[0]!, pricescale: "right", ema: true }
            ]] as ChartLayout[][];
        }
        else if (stockCode === 'NIFTY') {
            const symbols = [stockCode, 'VIX', stockCode + this.parent.getProfileProperty('fExpiry')! + 'FUT'];
            layout = [[
                { symbol: symbols[0]!, pricescale: "right", ema: true },
                { symbol: symbols[1]!, pricescale: "left", ema: false }
            ], [
                { symbol: symbols[2]!, pricescale: "right", ema: true }
            ]] as ChartLayout[][];
        }
        this.parent.requestHistory(symbols);
        this.parent.subscribeSymbols(symbols);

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
        //var qs = qA.filter((e) => !(e.datetime.includes('9:00') || e.datetime.includes('9:05') || e.datetime.includes('9:10')));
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