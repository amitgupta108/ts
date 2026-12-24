import { createChart, CandlestickSeries, LineSeries } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, SeriesType, UTCTimestamp } from 'lightweight-charts';

import { UIApp } from '../app/ui.js';
import { HTMLContainer } from '../comp/html/container.js';
import type { ChartLayout, EventMessage, Quote } from "../utils/types.js"
import type { UIComponent } from '../utils/interfaces.js';
import { tg_1_id, tg_1_tabs } from '../utils/constants.js';

const nTVtime = (time: number) => time + 330 * 60;
const sTVtime = (time: string) => new Date(time).getTime() / 1000 + 330 * 60;

const ema_beta = 2 / 21;
const ema_alpha = 1 - ema_beta;
const ema = (previous: number, current: number) => {
    return ema_alpha * previous + ema_beta * current;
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
        vertLines: { color: '#1b1a1a6d' },
        horzLines: { color: '#1b1a1a4f' },
    },
    timeScale: {
        timeVisible: true
    }
};

type SeriesWrapper = {
    ref: ISeriesApi<SeriesType>,
    ema_ref: ISeriesApi<SeriesType>,
    lastQ?: any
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
        this.parent.eventer?.addEventListener(`${tg_1_id}_tgpanel`, (event: CustomEventInit<EventMessage>) => {
            if (this.container.self.id.includes(tg_1_tabs[0]!))
                this.handleContainerEvent(event.detail!);
        });

        this.parent.eventer?.addEventListener('quote', (e: any) => {
            this.onQuote(e.detail.symbol!, e.detail);
        });

        this.parent.eventer?.addEventListener('history', (e: any) => {
            if (this.series.get(e.detail.symbol!) !== undefined) {
                var qs = this.historyData(e.detail.qA, 'icici') as any[];
                this.renderHistory(e.detail.symbol!, qs);
            }
        });

        this.parent.eventer?.addEventListener('historyv2', (e: any) => {
            if (this.series.get(e.detail.symbol!) !== undefined) {
                var qs = this.historyData(e.detail.qA, 'kotak') as any[];
                this.renderHistory(e.detail.symbol!, qs);
            }
        });

        this.parent.eventer?.addEventListener('options-chart', (e: CustomEventInit<EventMessage>) => {
            if (this.container.self.id.includes(tg_1_tabs[1]!))
                this.handleAppEvents(e.detail!);
        });

        this.self.timeScale().fitContent();
        this.self.timeScale().scrollToPosition(10, false);
    }

    load(layout: { pane0: ChartLayout[], pane1: ChartLayout[] }) {
        this.series.forEach((s, k) => {
            this.self.removeSeries(s.ref);
            if (s.ema_ref)
                this.self.removeSeries(s.ema_ref);
            this.series.delete(k);
        });

        for (const [paneIndex, pane_layout] of Object.entries(layout)) {
            for (const series_layout of pane_layout) {
                const { symbol, pricescale, ema, label } = series_layout;
                const s = {
                    ref: this.self.addSeries(CandlestickSeries, { title: label!, priceScaleId: pricescale }, parseInt(paneIndex.slice(4))),
                    ema_ref: (ema) ? this.self.addSeries(LineSeries, { priceScaleId: pricescale, color: '#2962FF', lineWidth: 2 }, parseInt(paneIndex.slice(4))) : undefined
                } as SeriesWrapper;
                this.series.set(symbol, s);
            }
        }
    }

    handleContainerEvent(message: EventMessage): void {
        if (message.recipient !== this.container.self.id)
            return;

        if (message.key === 'load-btn') {
            const symbols = this.parent.getSymbolsByNames(['FUT', 'IDX']);
            const layout = this.getChartConfig('FUT', symbols);
            this.load(layout);
        }
    }

    private handleAppEvents(message: EventMessage): void {
        if (message.key === 'row_chart_btn') {
            const layout = this.getChartConfig('OPT', message.value as string[]);
            this.load(layout);

            this.parent.eventer?.dispatchEvent(new CustomEvent(`${tg_1_id}-change-tab`, {
                detail: { recipient: tg_1_id, key: tg_1_tabs[1] } as EventMessage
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

    private renderHistory(symbol: string, qs: any[]) {
        const s = this.series.get(symbol)!;
        s.ref.setData(qs);
        s.lastQ = { ltp: qs[qs.length - 1]?.close ?? 0, ltt: qs[qs.length - 1]?.time ?? 0 };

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

    private historyData(qA: string[][], provider: string) {
        const qs: any[] = new Array(qA.length);
        for (var i = 0; i < qA.length; i++) {
            if (provider === 'kotak')
                qs[i] = {
                    open: parseFloat(qA[i]![1]!) as number,
                    high: parseFloat(qA[i]![2]!) as number,
                    low: parseFloat(qA[i]![3]!) as number,
                    close: parseFloat(qA[i]![4]!) as number,
                };
            else
                qs[i] = { ...(qA[i] as any) };

            qs[i].time = sTVtime(provider === 'kotak' ? qA[i]![0] : (qA[i] as any).datetime!) as UTCTimestamp;
            qs[i].value = i === 0 ? parseFloat(qs[i]!.close!) : ema(qs[i - 1].value, parseFloat(qs[i]!.close!));
        }
        return qs;
    }

    private onQuote(symbol: string, q: any) {
        const s = this.series.get(symbol)!;
        if (s !== undefined) {
            s['lastQ'] = q;
            this.renderChart(s);
            const st = this.series.get('ST');
            if (st) {
                const ltp = Array.from(this.series.entries()).reduce((acc: number, [key, val]: [string, SeriesWrapper]) => {
                    return acc + (key === 'ST' ? 0 : (Number(val.lastQ?.ltp ?? 0) !== 0 ? Number(val.lastQ?.ltp) : -1 * acc));
                }, 0);
                if (ltp !== 0) {
                    st.lastQ = { ltp: ltp, ltt: q.ltt };
                    this.renderChart(st);
                }
            }
        }
    }

    private renderChart(s: SeriesWrapper) {
        const q = s.lastQ!;
        var curCandle = s.ref.data().at(-1) as any;
        const newCan = curCandle === undefined || nTVtime(q.ltt) - curCandle.time > 299;
        let c;
        if (newCan)
            c = this.newCandle(q, curCandle);
        else
            c = this.updateCandle(q, curCandle);

        s.ref.update(c);
        if (s.ema_ref !== undefined && (s.ema_ref.data()?.length ?? 0) >= 20) {
            s.ema_ref.update({ time: c.time, value: ema((s.ema_ref.data()!.at(-2) as any).value, q.ltp) });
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