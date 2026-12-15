import { createChart, CandlestickSeries, LineSeries } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, SeriesType, UTCTimestamp } from 'lightweight-charts';

import { UIApp } from '../app/ui.js';
import { HTMLContainer } from '../comp/html/container.js';
import type { ChartLayout, EventMessage } from "../utils/types.js"
import type { UIComponent } from '../utils/interfaces.js';
import { tg_1_id, tg_1_tabs } from '../utils/constants.js';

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
        this.parent.eventer?.addEventListener(`${this.container.self.id}_tgpanel`, (event: CustomEventInit<EventMessage>) => {
            this.handleContainerEvent(event.detail!);
        });

        this.parent.eventer?.addEventListener('quote', (e: any) => {
            this.renderChart(e.detail.symbol!, e.detail);
        });

        this.parent.eventer?.addEventListener('historyv2', (e: any) => {
            if (this.series.get(e.detail.symbol!) !== undefined)
                this.renderHistory(e.detail.symbol!, e.detail.qA!);
        });

        this.parent.eventer?.addEventListener('options-chart', (e: CustomEventInit<EventMessage>) => {
            this.handleAppEvents(e.detail!);
        });

        this.self.timeScale().fitContent();
        this.self.timeScale().scrollToPosition(10, false);
    }

    load(layout: { pane0: ChartLayout[], pane1: ChartLayout[] }) {
        for (const [paneIndex, pane_layout] of Object.entries(layout)) {
            for (const series_layout of pane_layout) {
                const { symbol, pricescale, ema, label } = series_layout;
                const s = {
                    ref: this.self.addSeries(CandlestickSeries, { title: label!, priceScaleId: pricescale }, parseInt(paneIndex.slice(4))),
                    ema_ref: (ema) ? this.self.addSeries(LineSeries, { priceScaleId: pricescale, color: '#2962FF', lineWidth: 2 }, parseInt(paneIndex.slice(4))) : undefined,
                    ema_val: 0
                } as SeriesWrapper;
                this.series.set(symbol, s);
            }
        }
    }

    handleContainerEvent(message: EventMessage): void {
        if (message.recipient !== this.container.self.id)
            return;

        if (message.key === 'run-btn') {
            this.series.forEach((s, k) => {
                this.self.removeSeries(s.ref);
                if (s.ema_ref)
                    this.self.removeSeries(s.ema_ref);

                this.series.delete(k);
            });
            const symbols = this.parent.getSymbolsByNames(['FUT', 'IDX']);
            const layout = this.getChartConfig('FUT', symbols);
            this.load(layout);
        }
    }

    private handleAppEvents(message: EventMessage): void {
        if (message.recipient !== this.container.self.id)
            return;

        if (message.key === 'row_chart_btn') {
            this.series.forEach((s, k) => {
                this.self.removeSeries(s.ref);
                if (s.ema_ref)
                    this.self.removeSeries(s.ema_ref);

                this.series.delete(k);
            });
            const layout = this.getChartConfig('OPT', message.value as string[]);
            this.load(layout);

            this.parent.eventer?.dispatchEvent(new CustomEvent("tg-tab-change", {
                detail: {
                    recipient: tg_1_id,
                    key: tg_1_tabs[1]
                }
            }));
        }
    }

    private getChartConfig(name: string, symbols: string[]): { pane0: ChartLayout[], pane1: ChartLayout[] } {
        let layout: { pane0: ChartLayout[], pane1: ChartLayout[] } = { pane0: [], pane1: [] };
        if (name === 'FUT') {
            for (const s of symbols) {
                if (s.endsWith('FUT'))
                    layout.pane0.push({ symbol: s, pricescale: "right", ema: true, label: '' });
                else
                    layout.pane1.push({ symbol: s, pricescale: "right", ema: true, label: '' })
            }
            if (symbols.length > 0) {
                if (!symbols.at(0)?.includes('CRUDEOIL')) {
                    symbols.push('VIX');
                    layout.pane0.push({ symbol: 'VIX', pricescale: "left", ema: false, label: '' });
                    this.parent.requestHistory(symbols);
                }
                this.parent.subscribeSymbols(symbols);
            }
        } else if (name === 'OPT') {
            const st = symbols.at(-1) === 'ST';
            for (const s of symbols) {
                const p = s.endsWith('PE') ? 'left' : 'right';
                layout.pane0.push({ symbol: s, pricescale: p, ema: false, label: s.slice(-7) });
            }
            this.parent.requestHistory(st ? symbols.slice(0, -1) : symbols);
            this.parent.subscribeSymbols(st ? symbols.slice(0, -1) : symbols);
        }
        return layout;
    }

    private renderHistory(symbol: string, qA: string[][]) {
        if (qA === undefined || qA === null || qA.length === 0)
            return;

        const s = this.series.get(symbol)!;
        var qs = this.historyData(qA) as any[];
        s.ref.setData(qs);
        if (s.ema_ref != undefined)
            s.ema_ref.setData(qs);

        if (this.series.has('ST'))
            this.buildStrategyHistory();
    }

    private buildStrategyHistory() {
        const stdata: any[] = [];
        const opt_series = Array.from(this.series.values());
        for (var i = 0; i < opt_series.length - 1; i++) {
            const d = opt_series[i]!.ref.data() as any[];
            if (!d || d.length === 0)
                return;

            stdata.push(d);
        }

        if (stdata.length === 2 && stdata[0].at(-1)?.time === stdata[1].at(-1)?.time && stdata[0].length == stdata[1].length) {
            const st_series_data = [];
            for (var i = 0; i < stdata[0].length; i++) {
                const newCandle: any = { time: stdata[0][i].time };
                newCandle.open = stdata[0][i].open + stdata[1][i].open;
                newCandle.close = stdata[0][i].close + stdata[1][i].close;
                const val1 = stdata[0][i].high + stdata[1][i].low;
                const val2 = stdata[0][i].low + stdata[1][i].high;
                newCandle.high = Math.max(val1, val2);
                newCandle.low = Math.min(val1, val2);
                st_series_data.push(newCandle);
            }
            this.series.get('ST')!.ref.setData(st_series_data);
        }
    }

    private historyData(qA: string[][]) {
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